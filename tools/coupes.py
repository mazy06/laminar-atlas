"""Index des champs réellement ouvrables dans l'écran des coupes.

Le visualiseur demande, pour chaque champ, sa densité, ses cellules et ses
transcrits. Les deux premiers sont embarqués pour les 163 champs ; les
transcrits, non — 1,24 Go à la source. Un champ sans eux renvoie 404 à
l'ouverture. Cet index dit lesquels sont complets, pour que le sélecteur
grise les autres au lieu de les proposer.
"""
import json, os

RACINE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DONNEES = f'{RACINE}/docs/coupes/data'


def main():
    fin = len('.cells.gz')
    cles = sorted(f[:-fin] for f in os.listdir(DONNEES)
                  if f.endswith('.cells.gz'))
    ouvrables = [k for k in cles
                 if os.path.exists(f'{DONNEES}/{k}.tx.gz')
                 and os.path.exists(f'{DONNEES}/{k}.dens.gz')]
    chemin = f'{DONNEES}/ouvrables.json'
    json.dump(ouvrables, open(chemin, 'w'), separators=(',', ':'))
    print(f'  {len(ouvrables)} champs ouvrables sur {len(cles)}')
    if not ouvrables:
        print('  aucun transcrit embarqué : tous les champs seront grisés')


if __name__ == '__main__':
    main()
