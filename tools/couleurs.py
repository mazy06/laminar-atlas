"""Embarque les couleurs Laminar déjà calculées pour les champs CosMx.

Le visualiseur Codex les servait depuis `cosmx80/out/<champ>.csv`, une ligne
par cellule : identifiant, transcrits, R, G, B. Elles sont recopiées ici en
un fichier par champ, que la page lit au chargement d'un groupe.
"""
import csv, json, os, glob

RACINE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SORTIE = os.path.join(RACINE, 'docs', 'coupes', 'data')
SOURCE = os.path.expanduser('~/Documents/Codex/2026-12-21/j-ai/work/cosmx80/out')


def main():
    fiches = sorted(glob.glob(f'{SOURCE}/*.csv'))
    if not fiches:
        raise SystemExit('  aucune couleur à la source')
    total = octets = 0
    colores = []
    for f in fiches:
        cle = os.path.basename(f)[:-4]
        repere = f'{SOURCE}/{cle}.json'
        if not os.path.exists(repere):
            print(f'  {cle} : sans fiche, ignoré')
            continue
        tete = json.load(open(repere))
        lignes = list(csv.DictReader(open(f)))
        if tete['key'] != cle or len(lignes) != tete['colored']:
            raise SystemExit(f"  {cle} : {len(lignes)} lignes pour "
                             f"{tete['colored']} annoncées")
        # Le format que le visualiseur des coupes attend de sa route /rgb :
        # identifiant, trois composantes, nombre de transcrits — ce dernier
        # lui servant à vérifier qu'il parle bien de la même cellule.
        couleurs = [[int(r['id']), int(r['R']), int(r['G']), int(r['B']),
                     int(r['tx'])] for r in lignes]
        chemin = f'{SORTIE}/{cle}.rgb.json'
        with open(chemin, 'w') as g:
            json.dump(couleurs, g, separators=(',', ':'))
        octets += os.path.getsize(chemin)
        total += len(couleurs)
        colores.append(cle)
    # La page ne peut pas deviner quels champs sont encodés : on le lui dit.
    json.dump(sorted(colores), open(f'{SORTIE}/rgb-index.json', 'w'),
              separators=(',', ':'))
    print(f'  {len(fiches)} champs · {total:,} cellules colorées · '
          f'{round(octets/1e6, 1)} Mo'.replace(',', ' '))


if __name__ == '__main__':
    main()
