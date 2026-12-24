"""Regroupe les champs CosMx d'une même lame quand ils sont contigus.

Les champs d'une lame sont posés en damier, mais pas bord à bord : la platine
laisse un jeu entre eux. Sur les lames 1 à 5 ce jeu est de quelques µm, sur la
lame 6 il atteint 41 µm. Deux champs sont donc tenus pour contigus quand le
jeu qui les sépare, en x comme en y, ne dépasse pas JEU. Un coin commun suffit,
comme le demandait la lame 5b3 où le champ 8 ne touche le 6 que par un angle.

JEU vaut 100 µm, soit un dixième de champ. La mesure des 507 paires d'une même
lame le place dans un creux : 234 paires à 60 µm, 236 à 100, puis 254 à 200.
Au-dessus, des champs nettement séparés commenceraient à être réunis.
"""
import csv, json, os
from collections import defaultdict

RACINE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DOCS = f'{RACINE}/docs'
W, H, JEU = 985.0, 657.0, 100.0


def champs():
    with open(f'{DOCS}/coupes/fields.csv', encoding='utf-8-sig') as f:
        for r in csv.DictReader(f, delimiter=';'):
            yield (r['slide'], int(r['fov']), r['key'],
                   float(r['x_um']), float(r['y_um']))


def contigus(a, b):
    return (abs(a[3] - b[3]) - W <= JEU) and (abs(a[4] - b[4]) - H <= JEU)


def amas(liste):
    """Composantes connexes, par union-find sur la contiguïté."""
    parent = list(range(len(liste)))

    def trouve(i):
        while parent[i] != i:
            parent[i] = parent[parent[i]]
            i = parent[i]
        return i

    for i in range(len(liste)):
        for j in range(i + 1, len(liste)):
            if contigus(liste[i], liste[j]):
                a, b = trouve(i), trouve(j)
                if a != b:
                    parent[a] = b
    paquets = defaultdict(list)
    for i in range(len(liste)):
        paquets[trouve(i)].append(liste[i])
    return [sorted(v, key=lambda c: c[1]) for v in paquets.values()]


def main():
    lames = defaultdict(list)
    for c in champs():
        lames[c[0]].append(c)
    groupes = []
    for lame in sorted(lames, key=lambda s: (len(s), s)):
        for paquet in sorted(amas(lames[lame]), key=lambda p: p[0][1]):
            groupes.append({
                'slide': lame,
                'fovs': [c[1] for c in paquet],
                'cells': 0,
                'fields': [{'k': c[2], 'f': c[1], 'x': c[3], 'y': c[4]}
                           for c in paquet],
            })
    # Le nombre de cellules vient des fiches de champ déjà embarquées.
    for g in groupes:
        total = 0
        for f in g['fields']:
            fiche = f'{DOCS}/coupes/data/{f["k"]}.json'
            total += json.load(open(fiche))['cells'] if os.path.exists(fiche) else 0
        g['cells'] = total
    sortie = f'{DOCS}/cosmx-groupes.json'
    json.dump({'w': W, 'h': H, 'groups': groupes}, open(sortie, 'w'),
              separators=(',', ':'))
    seuls = sum(1 for g in groupes if len(g['fovs']) == 1)
    print(f'  {len(groupes)} groupes sur {sum(len(g["fovs"]) for g in groupes)} '
          f'champs · {seuls} champs isolés · {os.path.getsize(sortie)} o')
    for g in groupes:
        if g['slide'] == '6':
            print(f"   lame 6 · champs {'/'.join(map(str, g['fovs']))}")


if __name__ == '__main__':
    main()
