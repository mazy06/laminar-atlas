"""Construit l'arbre publiable et, sur demande, le met en ligne.

Le risque nommé en tête de SECURITY.md est de publier ce qui ne devrait pas
l'être. Ce qui protégeait jusqu'ici était une liste d'exclusions tenue de
mémoire : tout document interne ajouté après coup partait en ligne sans que
rien ne l'arrête. Ici la règle est inverse et explicite.

RACINE_PUBLIEE énumère ce qui est servi. RACINE_RETENUE énumère ce qui ne l'est
jamais. Une entrée à la racine qui ne figure ni dans l'une ni dans l'autre
arrête la publication : c'est un document nouveau, et sa place se décide, elle
ne se devine pas.

    python3 tools/publier.py                      # ce qui changerait en ligne
    python3 tools/publier.py --pousser -m "..."   # publie, sur demande explicite

Le message du commit public s'écrit à la main. Les messages du dépôt privé
nomment des documents retenus — REDACTION.md, depot/, le plan de l'article — et
les recopier les publierait par la bande.
"""

import subprocess
import sys
import tempfile
from pathlib import Path

RACINE = Path(__file__).resolve().parent.parent

# Ce que le site public sert.
RACINE_PUBLIEE = {
    '.gitattributes', '.gitignore',
    'CITATION.cff', 'LICENSE', 'LICENSES.md',
    'METHODS.md', 'README.md',
    'assets', 'docs', 'results', 'tools',
}

# Ce qui reste au dépôt privé. La raison tient en une ligne pour chacun.
RACINE_RETENUE = {
    'CLAUDE.md': "instructions de travail",
    'DESIGN.md': "règles de forme internes",
    'PRODUCT.md': "ce que l'étude affirme, en interne",
    'SECURITY.md': "modèle de menace",
    'REDACTION.md': "normes de rédaction de l'article",
    'manuscrit': "plan de l'article, non rédigé",
    # Paquet scellé destiné à un dépôt horodaté, pas au site : décidé le
    # 26 décembre 2026. Un dépôt horodaté tire sa valeur de la date que
    # tient un tiers, qu'une copie servie par le site ne donne pas.
    'depot': "paquet de dépôt du protocole, hors ligne par décision",
    '.claude': "configuration de l'outillage",
}

DISTANT = 'public'
BRANCHE = 'main'


def git(*args, index=None):
    env = None
    if index:
        import os
        env = dict(os.environ, GIT_INDEX_FILE=str(index))
    r = subprocess.run(['git', *args], cwd=RACINE, env=env,
                       capture_output=True, text=True)
    if r.returncode:
        raise SystemExit('git ' + ' '.join(args) + ' :\n' + (r.stderr or r.stdout))
    return r.stdout.strip()


def entrees_racine():
    return [l.split('\t')[-1] for l in git('ls-tree', '--name-only', 'HEAD').splitlines()]


MESSAGE_PAR_DEFAUT = 'Mettre à jour le site publié'


def controles():
    """Les contrôles du dépôt, avant toute mise en ligne.

    Ils lisent l'arbre de travail et non l'arbre construit : les deux ne
    coïncident que si rien n'est modifié en attente, ce que main() exige.
    """
    for nom in ('check_site', 'check', 'check_microscopy'):
        r = subprocess.run([sys.executable, str(RACINE / 'tools' / (nom + '.py'))],
                           cwd=RACINE, capture_output=True, text=True)
        if r.returncode:
            print('   ', nom, ': ÉCHEC')
            print((r.stdout or r.stderr)[-800:])
            return nom
        print('    ok', nom)
    return None


def main():
    args = sys.argv[1:]
    pousser = '--pousser' in args
    message = MESSAGE_PAR_DEFAUT
    for drapeau in ('-m', '--message'):
        if drapeau in args:
            i = args.index(drapeau)
            if i + 1 >= len(args):
                raise SystemExit(drapeau + ' attend un message.')
            message = args[i + 1]

    inconnues = [n for n in entrees_racine()
                 if n not in RACINE_PUBLIEE and n not in RACINE_RETENUE]
    if inconnues:
        print("Arrêt : ces entrées à la racine ne sont ni publiées ni retenues.")
        for n in inconnues:
            print('   ', n)
        print("\nAjouter chacune à RACINE_PUBLIEE ou à RACINE_RETENUE dans ce"
              " fichier, puis relancer. Rien n'a été publié.")
        return 1

    retenues = [n for n in entrees_racine() if n in RACINE_RETENUE]

    with tempfile.TemporaryDirectory() as tmp:
        index = Path(tmp) / 'index'
        git('read-tree', 'HEAD', index=index)
        if retenues:
            git('rm', '--cached', '-q', '-r', *retenues, index=index)
        arbre = git('write-tree', index=index)

    sur_place = git('ls-tree', '-r', '--name-only', arbre).splitlines()
    fautives = [n for n in sur_place if n.split('/')[0] in RACINE_RETENUE]
    if fautives:
        raise SystemExit('Arrêt : ' + fautives[0] + " est dans l'arbre construit.")

    print('retenu, donc hors ligne :')
    for n in retenues:
        print('   ', n, '·', RACINE_RETENUE[n])

    git('fetch', DISTANT, '--quiet')
    tete = git('rev-parse', DISTANT + '/' + BRANCHE)
    diff = git('diff', '--stat', tete, arbre)
    print('\nce qui changerait en ligne :')
    print('    (rien)' if not diff else '\n'.join('    ' + l for l in diff.splitlines()))

    print('\nmessage du commit public :')
    print('   ', message)

    if not pousser:
        print('\nEssai seulement. Ajouter --pousser pour publier,'
              ' et -m pour donner le message.')
        return 0
    if not diff:
        print('\nRien à publier.')
        return 0

    # Publier un arbre qu'aucun contrôle n'a lu reviendrait à mettre en ligne
    # sans relecture. Les contrôles lisent l'arbre de travail, donc il doit
    # être propre : sinon ce qui est vérifié n'est pas ce qui part.
    sale = [l for l in git('status', '--porcelain').splitlines()
            if not l.startswith('??')]
    if sale:
        print('\nArrêt : des fichiers suivis sont modifiés en attente.')
        for l in sale:
            print('   ', l)
        print("Commiter ou ranger avant de publier. Rien n'a été publié.")
        return 1

    print('\ncontrôles avant mise en ligne :')
    if controles():
        print("\nArrêt : un contrôle échoue. Rien n'a été publié.")
        return 1

    commit = subprocess.run(['git', 'commit-tree', arbre, '-p', tete],
                            cwd=RACINE, input=message, capture_output=True, text=True)
    if commit.returncode:
        raise SystemExit(commit.stderr)
    neuf = commit.stdout.strip()
    git('push', DISTANT, neuf + ':refs/heads/' + BRANCHE)
    print('\npublié :', neuf[:7])
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
