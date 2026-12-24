"""Vignettes d'amas en couleurs Laminar, pour l'écran des coupes.

Les fenêtres Xenium y sont servies en PNG déjà rendus. Les amas CosMx ne
pouvaient pas l'être : leurs cellules pèsent cinq mégaoctets par amas, et la
galerie en affiche trente et un. Ce script fait le même travail hors ligne.

Pour chaque amas dont les champs portent leurs couleurs Laminar — une couleur
par cellule, dans `data/<champ>.rgb.json` — il décode la géométrie des
cellules (`data/<champ>.cells.gz`, format CL02), place chaque champ dans le
cadre de l'amas, et remplit chaque contour de sa couleur.

L'ordonnée se compte depuis le haut du groupe, c'est-à-dire depuis le champ de
plus grand y, comme le fait le visualiseur. La compter depuis le bas
retournerait l'arrangement des champs.
"""
import gzip, json, os, struct, sys

RACINE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
COUPES = os.path.join(RACINE, 'docs', 'coupes')
DONNEES = os.path.join(COUPES, 'data')
SORTIE = os.path.join(COUPES, 'amas')

CHAMP_L, CHAMP_H = 984.96, 656.64     # µm, un champ CosMx
LARGEUR = 512                          # px, deux fois la carte affichée
SUR = 2                                # rendu au double, puis réduit
FOND = (12, 17, 26)


def cellules(cle):
    """Contours des cellules d'un champ, en µm dans le repère du champ."""
    with open(os.path.join(DONNEES, cle + '.cells.gz'), 'rb') as f:
        b = gzip.decompress(f.read())
    if b[:4] != b'CL02':
        raise SystemExit(f'  {cle} : en-tête inattendu')
    n = struct.unpack_from('<I', b, 4)[0]
    tete = json.loads(b[8:8 + n].decode('utf-8'))
    o = 8 + ((n + 3) & ~3)
    ids = tete['columns']['id']
    m = len(ids)
    off = struct.unpack_from(f'<{m + 1}I', b, o)
    p = o + 4 * (m + 1)
    xy = struct.unpack_from(f'<{2 * off[m]}f', b, p)
    return ids, off, xy


def couleurs(cle, ids):
    """Couleur Laminar par cellule, indexée comme la géométrie."""
    chemin = os.path.join(DONNEES, cle + '.rgb.json')
    if not os.path.exists(chemin):
        return {}
    rang = {v: i for i, v in enumerate(ids)}
    sortie = {}
    with open(chemin, encoding='utf-8') as f:
        for ligne in json.load(f):
            i = rang.get(ligne[0])
            if i is not None:
                sortie[i] = (ligne[1], ligne[2], ligne[3])
    return sortie


def vignette(groupe, dessin):
    champs = groupe['fields']
    x0 = min(f['x'] for f in champs)
    y1 = max(f['y'] for f in champs)
    large = max(f['x'] for f in champs) - x0 + CHAMP_L
    haut = y1 - min(f['y'] for f in champs) + CHAMP_H
    e = LARGEUR * SUR / large
    img = dessin.new('RGB', (LARGEUR * SUR, max(1, round(haut * e))), FOND)
    pinceau = dessin.Draw(img)
    peintes = 0
    for f in champs:
        if not os.path.exists(os.path.join(DONNEES, f['k'] + '.cells.gz')):
            continue
        ids, off, xy = cellules(f['k'])
        couls = couleurs(f['k'], ids)
        if not couls:
            continue
        ox, oy = (f['x'] - x0) * e, (y1 - f['y']) * e
        for j in range(len(ids)):
            c = couls.get(j)
            if c is None or off[j + 1] - off[j] < 3:
                continue
            pts = [(ox + xy[2 * k] * e, oy + xy[2 * k + 1] * e)
                   for k in range(off[j], off[j + 1])]
            pinceau.polygon(pts, fill=c, outline=c, width=3)
            peintes += 1
    return rogner(reduire(img, dessin)), peintes


def reduire(img, dessin):
    if SUR == 1:
        return img
    return img.resize((img.size[0] // SUR, max(1, img.size[1] // SUR)),
                      dessin.LANCZOS)


def rogner(img):
    """Retire les marges vides.

    Un amas occupe rarement le rectangle qui l'englobe : la lame 6 en laisse
    les trois quarts. Ces bords n'apprennent rien et mangent la vignette.
    Les vides intérieurs, eux, sont conservés : ils disent la forme du tissu.
    """
    from PIL import Image, ImageChops
    fond = Image.new('RGB', img.size, FOND)
    boite = ImageChops.difference(img, fond).convert('L').point(
        lambda v: 255 if v > 8 else 0).getbbox()
    return img.crop(boite) if boite else img


def main():
    try:
        from PIL import Image, ImageDraw
    except ImportError:
        raise SystemExit('  Pillow est nécessaire : pip install Pillow')

    class D:
        new = staticmethod(Image.new)
        Draw = staticmethod(ImageDraw.Draw)
        LANCZOS = Image.LANCZOS

    with open(os.path.join(COUPES, '..', 'cosmx-groupes.json'), encoding='utf-8') as f:
        groupes = json.load(f)['groups']
    with open(os.path.join(DONNEES, 'rgb-index.json'), encoding='utf-8') as f:
        avec = set(json.load(f))

    os.makedirs(SORTIE, exist_ok=True)
    faits = []
    for i, g in enumerate(groupes):
        cles = [f['k'] for f in g['fields']]
        if not all(k in avec for k in cles):
            continue        # un amas partiellement coloré donnerait des trous
        img, n = vignette(g, D)
        if not n:
            continue
        chemin = os.path.join(SORTIE, f'{i}.webp')
        img.save(chemin, quality=86, method=6)
        faits.append(i)
        print(f'  amas {i:2d} · lame {g["slide"]:3s} · {len(cles):2d} champs · '
              f'{n:6d} cellules · {img.size[0]}x{img.size[1]} · '
              f'{os.path.getsize(chemin) // 1024} Ko')

    with open(os.path.join(SORTIE, 'index.json'), 'w', encoding='utf-8') as f:
        json.dump(faits, f)
    print(f'  {len(faits)} vignettes écrites dans docs/coupes/amas/')


if __name__ == '__main__':
    main()
