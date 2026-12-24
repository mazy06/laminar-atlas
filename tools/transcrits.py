"""Convertit les transcrits CosMx (TX02) en tuiles d'ARN du format de
l'ancienne version, celles que la coque des coupes sait déjà charger.

Une tuile couvre 128 µm, soit 16 × 16 cases natives de 8 µm, et porte :

    uint32  magie 0x31304e52
    uint32  numéro de tuile
    uint32  nombre de points
    uint16  [256] points par case
    uint32  [256] couleur du champ par case
    uint16  [n]   bits 0-9 gène, 10-14 famille, 15 détection hors Laminar
    uint8   [n]   x bas          (x sur 12 bits, au 1/512 de µm dans la case)
    uint8   [n]   x haut | y bas
    uint8   [n]   y haut

La grille fait 16 tuiles de large, soit 2048 µm : seuls les groupes qui y
entrent sont convertis, sans rien changer au code de la coque.
"""
import gzip, json, os, struct, sys, base64
import numpy as np

RACINE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DOCS = os.path.join(RACINE, 'docs')
SOURCE = os.path.expanduser(
    '~/Documents/Codex/2026-12-21/j-ai/work/dataset_viewer/data')
SORTIE = os.path.join(DOCS, 'rna-cosmx')
W, H = 985, 657
# La grille compte seize tuiles de large et dix-huit de haut, chacune de
# seize seaux. Sa taille suit donc la trame : 2048 × 2304 µm à 8 µm, le double
# à 16. Un groupe réuni qui dépasse la première prend la seconde.
def trame(g):
    xs = [f['x'] for f in g['fields']]
    ys = [f['y'] for f in g['fields']]
    return 8 if (max(xs) - min(xs) + W <= 2048
                 and max(ys) - min(ys) + H <= 2304) else 16
BUDGET = int(os.environ.get('BUDGET_MO', '300')) * 10**6


def lire(cle, ext, magie):
    with gzip.open(f'{SOURCE}/{cle}.{ext}.gz', 'rb') as f:
        a = f.read()
    if a[:4] != magie:
        raise SystemExit(f'  {cle}.{ext} : magie {a[:4]!r}')
    n = struct.unpack_from('<I', a, 4)[0]
    tete = json.loads(a[8:8 + n].decode())
    return a, tete, 8 + ((n + 3) & ~3)


def couleurs(cle):
    """Couleur Laminar de chaque cellule, indexée par son identifiant CosMx,
    ou -1 là où l'encodage n'a pas produit de couleur."""
    chemin = f'{DOCS}/coupes/data/{cle}.rgb.json'
    table = np.full(65536, -1, dtype=np.int64)
    # Même fichier que le visualiseur des coupes : [identifiant, R, V, B, n].
    if os.path.exists(chemin):
        for ligne in json.load(open(chemin)):
            ident, r, v, b = ligne[0], ligne[1], ligne[2], ligne[3]
            table[int(ident)] = (int(r) << 16) | (int(v) << 8) | int(b)
    return table


def familles(cle):
    """Famille (0-3) de chaque cellule, indexée par son identifiant CosMx."""
    a, tete, o = lire(cle, 'cells', b'CL02')
    c = tete['columns']
    table = np.full(65536, -1, dtype=np.int16)
    table[np.asarray(c['id'], dtype=np.int64)] = np.asarray(c['main'], np.int16)
    return table


def transcrits(cle):
    a, tete, o = lire(cle, 'tx', b'TX02')
    n = tete['n']
    dx = np.frombuffer(a, '<i4', n, o)
    dy = np.frombuffer(a, '<i4', n, o + 4 * n)
    ident = np.frombuffer(a, '<u2', n, o + 8 * n)
    gene = np.frombuffer(a, '<u2', n, o + 10 * n)
    x = np.cumsum(dx, dtype=np.int64) * 0.00018
    y = np.cumsum(dy, dtype=np.int64) * 0.00018
    return x, y, ident, gene, tete['genes']


def groupe(g, cle_groupe):
    """Toutes les tuiles d'un groupe, et ce qu'il faut pour son atlas."""
    pas = trame(g)
    xs = [f['x'] for f in g['fields']]
    ys = [f['y'] for f in g['fields']]
    x0, y1 = min(xs), max(ys)
    X, Y, META, RGB = [], [], [], []
    genes_ref = None
    for f in g['fields']:
        x, y, ident, gene, genes = transcrits(f['k'])
        if genes_ref is None:
            genes_ref = genes
        elif genes != genes_ref:
            raise SystemExit(f"  {f['k']} : liste de gènes différente")
        fam = familles(f['k'])
        lab = fam[ident.astype(np.int64)]
        brut = (ident == 0) | (lab < 0)
        lab = np.where(brut, 0, lab).astype(np.uint16)
        meta = (gene.astype(np.uint16) & 1023) | (lab << 10)
        meta = meta | (brut.astype(np.uint16) << 15)
        X.append(x + (f['x'] - x0))
        Y.append((H - y) + (y1 - f['y']))
        META.append(meta)
        RGB.append(couleurs(f['k'])[ident.astype(np.int64)])
    X = np.concatenate(X); Y = np.concatenate(Y)
    META = np.concatenate(META); RGB = np.concatenate(RGB)

    dedans = (X >= 0) & (X < 256 * pas) & (Y >= 0) & (Y < 288 * pas)
    X, Y, META, RGB = X[dedans], Y[dedans], META[dedans], RGB[dedans]

    tui = pas * 16                      # côté d'une tuile
    f = 4096 / pas                      # douze bits pour la largeur d'un seau
    col = np.minimum((X / tui).astype(np.int32), 15)
    row = np.minimum((Y / tui).astype(np.int32), 17)
    tuile = row * 16 + col
    bx = np.minimum(((X - col * tui) / pas).astype(np.int32), 15)
    by = np.minimum(((Y - row * tui) / pas).astype(np.int32), 15)
    case = by * 16 + bx
    u = np.clip(((X - col * tui - bx * pas) * f).astype(np.int32), 0, 4095)
    v = np.clip(((Y - row * tui - by * pas) * f).astype(np.int32), 0, 4095)
    a8 = (u & 255).astype(np.uint8)
    b8 = (((u >> 8) & 15) | ((v & 15) << 4)).astype(np.uint8)
    c8 = (v >> 4).astype(np.uint8)

    ordre = np.lexsort((case, tuile))
    tuile, case = tuile[ordre], case[ordre]
    META, a8, b8, c8, RGB = META[ordre], a8[ordre], b8[ordre], c8[ordre], RGB[ordre]

    # Les mailles du champ, reconstruites par tools/champ.py sur la même
    # trame que les seaux : une case de tuile vaut exactement une maille.
    chemin = f'{DOCS}/champs/{cle_groupe}.json'
    if not os.path.exists(chemin):
        raise SystemExit(f'  {cle_groupe} : champ absent, lancer tools/champ.py')
    champ = json.load(open(chemin))
    if champ.get('pas', 8) != pas:
        raise SystemExit(f'  {cle_groupe} : champ à {champ.get("pas", 8)} µm '
                         f'pour une grille à {pas} µm')
    champ8 = np.frombuffer(base64.b64decode(champ[str(pas)][0]), np.uint8)

    tailles = np.bincount(tuile, minlength=288).astype(np.int64)
    fichiers, debut = {}, 0
    for t in np.flatnonzero(tailles):
        n = int(tailles[t]); fin = debut + n
        longueurs = np.bincount(case[debut:fin], minlength=256).astype('<u2')
        # Couleur de la case : celle que Laminar donne à la maille de 8 µm,
        # la même que lit le champ d'embeddings. Aucune moyenne de RGB.
        cases = np.arange(256)
        gx = (int(t) % 16) * 16 + cases % 16
        gy = (int(t) // 16) * 16 + cases // 16
        i = (gy * 257 + gx) * 3
        bon = (i >= 0) & (i + 2 < len(champ8))
        teinte = np.zeros(256, '<u4')
        if bon.any():
            r = champ8[i[bon]].astype(np.uint32)
            g = champ8[i[bon] + 1].astype(np.uint32)
            b_ = champ8[i[bon] + 2].astype(np.uint32)
            vide = (r == 0) & (g == 0) & (b_ == 0)
            teinte[bon] = np.where(vide, 0,
                                   (255 << 24) | (r << 16) | (g << 8) | b_)
        corps = (struct.pack('<III', 0x31304e52, int(t), n)
                 + longueurs.tobytes()
                 + teinte.tobytes()
                 + META[debut:fin].astype('<u2').tobytes()
                 + a8[debut:fin].tobytes() + b8[debut:fin].tobytes()
                 + c8[debut:fin].tobytes())
        assert len(corps) == 1548 + n * 5
        paye = base64.b64encode(gzip.compress(corps, 6)).decode()
        fichiers[int(t)] = f'window.rnaV1("{cle_groupe}",{int(t)},"{paye}")\n'
        debut = fin

    lab = (META >> 10) & 31
    brut = META >= 32768
    comptes = [int(((lab == k)).sum()) for k in range(4)]
    gardes = [int(((lab == k) & ~brut).sum()) for k in range(4)]
    return fichiers, tailles.tolist(), comptes, gardes, genes_ref, int(len(META))


def choisir(groupes):
    """Les lames dont *tous* les groupes peuvent être rendus complets.

    Un groupe n'est complet que s'il tient dans la grille de tuiles et si
    chacun de ses champs porte ses couleurs Laminar. Une lame qui compte un
    seul groupe hors d'atteinte est écartée en entier : mieux vaut peu de
    lames entières que beaucoup de lames à trous.
    """
    import glob
    encodes = {os.path.basename(f)[:-4] for f in
               glob.glob(os.path.expanduser(
                   '~/Documents/Codex/2026-12-21/j-ai/work/cosmx80/out/*.csv'))}
    lames = {}
    for i, g in enumerate(groupes):
        xs = [f['x'] for f in g['fields']]; ys = [f['y'] for f in g['fields']]
        tient = (max(xs) - min(xs) + W <= 256 * trame(g)
                 and max(ys) - min(ys) + H <= 288 * trame(g))
        colore = all(f['k'] in encodes for f in g['fields'])
        poids = sum(os.path.getsize(f"{SOURCE}/{f['k']}.tx.gz")
                    for f in g['fields'])
        d = lames.setdefault(g['slide'], {'tout': [], 'poids': 0, 'entiere': True})
        d['tout'].append((i, g))
        d['poids'] += poids
        if not (tient and colore):
            d['entiere'] = False
    entieres = [(d['poids'], lame, d) for lame, d in lames.items() if d['entiere']]
    entieres.sort()
    choix, total = [], 0
    for poids, lame, d in entieres:
        if total + poids > BUDGET:
            print(f'  lame {lame} écartée : {round(poids/1e6)} Mo de plus '
                  f'que le budget')
            continue
        choix += d['tout']; total += poids
        print(f"  lame {lame} retenue en entier : {len(d['tout'])} groupes · "
              f'{round(poids/1e6)} Mo')
    if not choix:
        raise SystemExit('  aucune lame complète ne tient dans le budget')
    return sorted(choix), total


def main():
    groupes = json.load(open(f'{DOCS}/cosmx-groupes.json'))['groups']
    choix, source = choisir(groupes)
    print(f'  {len(choix)} groupes retenus · {round(source/1e6)} Mo à la source')
    if os.path.isdir(SORTIE):
        import shutil; shutil.rmtree(SORTIE)
    os.makedirs(SORTIE, exist_ok=True)
    index, octets = {}, 0
    for n, (i, g) in enumerate(choix, 1):
        cle = 'g' + str(i)
        fichiers, tailles, comptes, gardes, genes, total = groupe(g, cle)
        dossier = f'{SORTIE}/{cle}'
        os.makedirs(dossier, exist_ok=True)
        poids = 0
        for t, texte in fichiers.items():
            with open(f'{dossier}/{t}.js', 'w') as f:
                f.write(texte)
            poids += len(texte)
        octets += poids
        index[cle] = {'groupe': i, 'sizes': tailles, 'counts': comptes,
                      'retained': gardes, 'genes': genes, 'total': total,
                      'bytes': poids}
        print(f"  [{n}/{len(choix)}] lame {g['slide']} · champs "
              f"{'/'.join(map(str, g['fovs']))} · {total:,} transcrits · "
              f'{round(poids/1e6,1)} Mo'.replace(',', ' '))
    json.dump(index, open(f'{SORTIE}/index.json', 'w'), separators=(',', ':'))
    print(f'  total écrit : {round(octets/1e6)} Mo')


if __name__ == '__main__':
    main()
