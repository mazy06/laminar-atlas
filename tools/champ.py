"""Champ d'embeddings des coupes CosMx, par la méthode de l'atlas Xenium.

La coque l'annonce dans son propre code : « les vues d'ensemble et compartiment
utilisent une somme glissante des états à 1 024 dimensions ; le rendu ne moyenne
jamais les valeurs RGB par cellule », et le message de l'étude précise « les
fenêtres de 32 puis 16 µm se déplacent par pas de 8 µm ».

Les états existent déjà : chaque champ encodé a son fichier .npz, dont le
tableau `bins` contient la somme des vecteurs unitaires par maille de 8 µm.
Ces sommes s'additionnent quand on réunit des régions, exactement ce dont la
fenêtre glissante a besoin. La couleur est ensuite celle de Laminar :
état normalisé, projection affine distribuée avec les poids.
"""
import base64
import sys, gzip, json, os, struct, sys
import numpy as np

RACINE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DOCS = f'{RACINE}/docs'
CODEX = os.path.expanduser('~/Documents/Codex/2026-12-21/j-ai/work')
SOURCE = f'{CODEX}/dataset_viewer/data'
ETATS = f'{CODEX}/cosmx80/out'
CARTE = os.path.expanduser('~/.cache/laminar/Elihei--laminar-b/color_basis.npz')
W, H, PAS = 985, 657, 8          # PAS : la trame de Laminar, toujours 8 µm
# La grille de la coque compte 256 cases de large, et sa grille de tuiles
# seize colonnes sur dix-huit rangées. À 8 µm elle couvre donc 2048 × 2304 µm,
# l'emprise d'une fenêtre Xenium ; à 16 µm, 4096 × 4608 µm. Un groupe réuni
# qui dépasse la première prend la seconde.
LARGE, HAUT = 2048, 2304


def trame(g):
    """Le pas de la trame d'un groupe : 8 µm s'il y tient, sinon 16."""
    xs = [f['x'] for f in g['fields']]
    ys = [f['y'] for f in g['fields']]
    large = max(xs) - min(xs) + W
    haut = max(ys) - min(ys) + H
    return 8 if large <= LARGE and haut <= HAUT else 16


def teintes(etats):
    """RGB de Laminar : état normalisé, puis la carte affine des poids.

    Reproduit laminar.pl.colors(..., basis='shared', model_basis=model.color_map).
    Vérifié au bit près contre les couleurs par cellule déjà publiées.
    """
    m = np.load(CARTE)
    n = np.linalg.norm(etats, axis=1, keepdims=True)
    phi = np.divide(etats, n, out=np.zeros_like(etats), where=n > 0)
    p = (phi @ m['basis'].astype(np.float64) - m['center']) / m['scale']
    return (np.clip(.5 + .5 * p, 0, 1) * 255).round().astype(np.uint8)


def positions(cle):
    """Positions des transcrits du champ, en µm, depuis le fichier TX02."""
    brut = gzip.open(f'{SOURCE}/{cle}.tx.gz', 'rb').read()
    assert brut[:4] == b'TX02', cle
    o = 8 + int.from_bytes(brut[4:8], 'little')
    o += (-o) % 4
    n = json.loads(brut[8:8 + int.from_bytes(brut[4:8], 'little')])['n']
    dx = np.frombuffer(brut, '<i4', n, o)
    dy = np.frombuffer(brut, '<i4', n, o + 4 * n)
    return (np.cumsum(dx, dtype=np.int64) * 0.00018,
            np.cumsum(dy, dtype=np.int64) * 0.00018)


def mailles(cle):
    """Mailles de 8 µm du champ : indices, états, nombre de transcrits.

    L'ordre des lignes de `bins` est celui que Laminar fixe dans Field.__init__ :
    unique((ix << 32) + (iy - iy0)), donc trié. On le reconstruit à l'identique
    depuis les positions, puisque le .npz ne garde pas les coordonnées.
    """
    etats = np.load(f'{ETATS}/{cle}.npz')['bins'].astype(np.float64)
    x, y = positions(cle)
    ix = np.floor(x / PAS).astype(np.int64)
    iy = np.floor(y / PAS).astype(np.int64)
    iy0 = int(iy.min())
    codes, retour = np.unique((ix << 32) + (iy - iy0), return_inverse=True)
    if len(codes) != len(etats):
        raise SystemExit(f'  {cle} : {len(codes)} mailles pour {len(etats)} états')
    return (codes >> 32, (codes & 0xFFFFFFFF) + iy0, etats,
            np.bincount(retour, minlength=len(codes)))


def grille(g, haut, trame):
    """Réunit les champs du groupe sur une grille commune de 8 µm.

    Chaque champ garde son repère ; on reporte le centre de chaque maille dans
    le repère du groupe, avec le même retournement vertical que les cellules.
    Les origines des champs ne sont pas multiples de 8 µm, donc une maille est
    attribuée à celle du groupe qui contient son centre : le décalage est au
    plus d'une demi-maille, soit 4 µm.
    """
    x1 = min(f['x'] for f in g['fields'])
    # L'ordonnée se compte depuis le haut du groupe, c'est-à-dire depuis le
    # champ de plus grand y, comme le fait le visualiseur pour les cellules et
    # pour les transcrits. La compter depuis le bas retournerait l'arrangement
    # des champs d'un amas — sans effet sur un champ isolé, dont l'étendue est
    # nulle, ce qui rend la faute invisible tant qu'on ne réunit rien.
    y1 = max(f['y'] for f in g['fields'])
    cx, cy = 257, haut + 1
    etats = np.zeros((cx * cy, 1024))
    nombre = np.zeros(cx * cy, np.int64)
    for f in g['fields']:
        if not os.path.exists(f'{ETATS}/{f["k"]}.npz'):
            raise SystemExit(f'  {f["k"]} : pas encodé')
        ix, iy, S, n = mailles(f['k'])
        ox, oy = f['x'] - x1, (y1 - f['y'])
        gx = np.floor((ox + (ix + .5) * PAS) / trame).astype(np.int64)
        gy = np.floor((oy + H - (iy + .5) * PAS) / trame).astype(np.int64)
        bon = (gx >= 0) & (gx < cx) & (gy >= 0) & (gy < cy)
        plat = gy[bon] * cx + gx[bon]
        np.add.at(etats, plat, S[bon])
        np.add.at(nombre, plat, n[bon])
    return etats.reshape(cy, cx, 1024), nombre.reshape(cy, cx)


def fenetre(etats, nombre, n, trame):
    """Somme glissante : fenêtre de n µm, au pas de la trame, sur la maille."""
    k = n // trame
    cy, cx, d = etats.shape
    cum = np.zeros((cy + 1, cx + 1, d))
    np.cumsum(np.cumsum(etats, 0), 1, out=cum[1:, 1:])
    cn = np.zeros((cy + 1, cx + 1), np.int64)
    np.cumsum(np.cumsum(nombre, 0), 1, out=cn[1:, 1:])

    y1, x1 = np.arange(cy), np.arange(cx)
    y2 = np.minimum(y1 + k, cy)
    x2 = np.minimum(x1 + k, cx)

    def bloc(c):
        return (c[np.ix_(y2, x2)] - c[np.ix_(y2, x1)]
                - c[np.ix_(y1, x2)] + c[np.ix_(y1, x1)])

    return bloc(cum), bloc(cn)


def couche(etats, nombre, n, trame):
    S, N = fenetre(etats, nombre, n, trame)
    cy, cx, _ = etats.shape
    rgb = np.zeros((cy * cx, 3), np.uint8)
    plein = N.ravel() > 0
    if plein.any():
        rgb[plein] = teintes(S.reshape(-1, 1024)[plein])
    cnt = np.minimum(N.ravel(), 65535).astype('<u2')
    return [base64.b64encode(rgb.tobytes()).decode(),
            base64.b64encode(cnt.tobytes()).decode()]


def main():
    groupes = json.load(open(f'{DOCS}/cosmx-groupes.json'))['groups']
    # Par défaut, les groupes dont les transcrits sont embarqués. Au premier
    # tour, ceux-ci n'existent pas encore — les tuiles ayant besoin du champ
    # pour colorer leurs cases — et les groupes sont alors donnés en argument.
    if len(sys.argv) > 1:
        vise = sorted(int(a) for a in sys.argv[1:])
    else:
        index = json.load(open(f'{DOCS}/rna-cosmx/index.json'))
        vise = sorted({v['groupe'] for v in index.values()})
    sortie = f'{DOCS}/champs'
    os.makedirs(sortie, exist_ok=True)
    total = 0
    for i in vise:
        g = groupes[i]
        ys = [f['y'] for f in g['fields']]
        pas = trame(g)
        haut = int((max(ys) - min(ys) + H + pas - 1) // pas) + 1
        etats, nombre = grille(g, haut, pas)
        # 16 et 32 alimentent les couches denses de la coque ; les autres
        # donnent la couleur des mailles sans chevauchement de chaque échelle.
        # Une fenêtre plus fine que la trame n'aurait rien à sommer : les
        # échelles commencent donc au pas du groupe.
        paquet = {str(n): couche(etats, nombre, n, pas)
                  for n in (8, 16, 32, 64, 128) if n >= pas}
        paquet['pas'] = pas
        # Support : les sites de 8 µm où le tissu a des transcrits. La coque y
        # découpe le champ dense, et en dérive les mailles de chaque échelle.
        # Le prendre sur les centres de cellules laisserait des trous entre
        # elles, alors que le champ, lui, est défini partout où il y a des ARN.
        occ = (nombre[:haut, :256] > 0).astype(np.uint8)
        paquet['support'] = base64.b64encode(occ.tobytes()).decode()
        chemin = f'{sortie}/g{i}.json'
        json.dump(paquet, open(chemin, 'w'), separators=(',', ':'))
        o = os.path.getsize(chemin)
        total += o
        print(f'  g{i} · lame {g["slide"]} · champs {"/".join(map(str, g["fovs"]))}'
              f' · trame {pas} µm · {int(nombre.sum()):,} transcrits'
              f' · {round(o/1e6, 1)} Mo'
              .replace(',', ' '), flush=True)
    print(f'  {len(vise)} groupes · {round(total/1e6, 1)} Mo')


if __name__ == '__main__':
    main()
