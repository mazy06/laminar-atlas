"""Extraits de code publiés à côté des formules de l'étude.

Un extrait publié vient d'un fichier source, jamais d'une recopie à la main :
c'est la même règle que pour un chiffre, qui vient de `results/`. Ce script lit
les sources, en découpe les passages déclarés ci-dessous et écrit
`docs/extraits.js`. `tools/check_site.py` refait le découpage et échoue si le
fichier publié ne correspond plus à la source.

    python3 tools/extraits.py              montre ce qui changerait
    python3 tools/extraits.py --ecrire     écrit docs/extraits.js

Un passage se déclare par le nom d'une fonction, ou par le texte exact de sa
première et de sa dernière ligne. Les numéros de ligne ne sont jamais écrits à
la main : ils sont retrouvés, donc ils suivent la source.
"""
import argparse
import ast
import hashlib
import json
import sys
from pathlib import Path

RACINE = Path(__file__).resolve().parents[1]
SORTIE = RACINE / 'docs/extraits.js'

PROTOCOLE = 'depot/protocole-ido1/prediction_ido1'

# Le langage décide de la coloration. Ce qui n'est pas reconnu reste en noir,
# ce qui est le bon défaut : aucune couleur ne porte d'information.
LANGAGES = {'.py': 'python'}

# Chaque entrée répond à une formule de la section « Formules de comparaison ».
# `note` dit en une phrase ce que le lecteur doit voir, dans les deux langues.
EXTRAITS = [
    dict(id='brier-deviance', fichier=f'{PROTOCOLE}/modeles.py', fonction='loss',
         note=dict(fr="Les deux pertes, dans la même fonction : l'écart quadratique moyen pour la détection, la déviance de Poisson pour la quantité.",
                   en='Both losses in one function: mean squared error for detection, Poisson deviance for quantity.')),
    dict(id='deviance-garde', fichier=f'{PROTOCOLE}/bilan.py',
         de="    if task=='detection':", a="        metrics={'deviance':lambda y,p:loss(y,p,task)}",
         note=dict(fr="La garde qui impose une moyenne strictement positive avant toute déviance, et une probabilité entre 0 et 1 avant tout Brier.",
                   en='The guard requiring a strictly positive mean before any deviance, and a probability in [0, 1] before any Brier score.')),
    dict(id='gain-sens', fichier=f'{PROTOCOLE}/bilan.py',
         de='    for name,fn in metrics.items():', a='        gain=(added-ref) if rank else (ref-added)',
         note=dict(fr="Le sens du gain, écrit une seule fois : un classement monte, une perte baisse. Une métrique indéfinie vaut None et ne devient pas zéro.",
                   en='The direction of the gain, written once: a ranking rises, a loss falls. An undefined metric is None and never becomes zero.')),
    dict(id='ponderation', fichier=f'{PROTOCOLE}/bilan.py',
         de="    for kind,w in [('patient',np.ones_like(n)),('cell',n)]:", a='        value=float(np.average(delta,weights=w))',
         note=dict(fr='Les deux pondérations sont calculées côte à côte, sur les mêmes gains : poids égal par patient, puis poids égal par cellule.',
                   en='Both weightings are computed side by side on the same gains: equal weight per patient, then equal weight per cell.')),
    dict(id='bootstrap', fichier=f'{PROTOCOLE}/bilan.py',
         de='    # A patient carries every cell and both paired predictions into each draw.',
         a='            lo,hi=np.quantile(vals,[.025,.975]).tolist()',
         note=dict(fr='Le tirage porte sur les patients, pas sur les cellules : `draws` indexe des patients, et les deux pondérations sont rééchantillonnées ensemble.',
                   en='The draw is over patients, not cells: `draws` indexes patients, and both weightings are resampled together.')),
    dict(id='penalite-equivalente', fichier=f'{PROTOCOLE}/penalite_bloc.py', fonction='effective',
         note=dict(fr="La pénalité vue par chaque bloc. Mettre le bloc Laminar à l'échelle s revient à diviser sa pénalité par s².",
                   en='The penalty each block sees. Scaling the Laminar block by s is the same as dividing its penalty by s².')),
    # Deux scripts, un par langue : leur prose s'adresse au lecteur, elle se
    # traduit donc, à la différence du code de l'étude. Le suffixe de langue
    # suffit au site pour choisir ; les chiffres annoncés sont contrôlés des deux
    # côtés contre la même table.
    dict(id='auc-regionale', fichier='tools/reproduire/auc_regionale.py', entier=True,
         note=dict(fr="Le script tourne tel quel : il lit la table publiée et recalcule les deux AUC citées. Il n'a besoin que de pandas.",
                   en='The script runs as it stands: it reads the published table and recomputes the two AUCs quoted. It needs only pandas.')),
    dict(id='auc-regionale-en', fichier='tools/reproduire/regional_auc.py', entier=True,
         note=dict(fr="Le script tourne tel quel : il lit la table publiée et recalcule les deux AUC citées. Il n'a besoin que de pandas.",
                   en='The script runs as it stands: it reads the published table and recomputes the two AUCs quoted. It needs only pandas.')),
]


def lire(chemin):
    texte = (RACINE / chemin).read_text(encoding='utf-8')
    return texte, hashlib.sha256(texte.encode('utf-8')).hexdigest()


def par_fonction(texte, nom, chemin):
    """Les lignes d'une fonction, docstring comprise, telles qu'elles sont écrites."""
    arbre = ast.parse(texte)
    for noeud in ast.walk(arbre):
        if isinstance(noeud, (ast.FunctionDef, ast.AsyncFunctionDef)) and noeud.name == nom:
            return noeud.lineno, noeud.end_lineno
    raise SystemExit(f'{chemin} : fonction {nom}() introuvable')


def par_bornes(texte, debut, fin, chemin):
    """Les lignes entre deux textes exacts. Chacun doit apparaître une seule fois."""
    lignes = texte.split('\n')
    bornes = []
    for cible in (debut, fin):
        trouves = [i for i, ligne in enumerate(lignes, 1) if ligne == cible]
        if len(trouves) != 1:
            raise SystemExit(f'{chemin} : « {cible} » attendu une seule fois, trouvé {len(trouves)} fois')
        bornes.append(trouves[0])
    if bornes[0] > bornes[1]:
        raise SystemExit(f'{chemin} : bornes inversées pour « {debut} »')
    return bornes[0], bornes[1]


def decouper(entree):
    """Un extrait : son texte, sa provenance, et l'empreinte de la source entière."""
    chemin = entree['fichier']
    texte, empreinte = lire(chemin)
    lignes = texte.split('\n')
    if entree.get('entier'):
        premiere, derniere = 1, len(lignes) - (1 if lignes[-1] == '' else 0)
    elif 'fonction' in entree:
        premiere, derniere = par_fonction(texte, entree['fonction'], chemin)
    else:
        premiere, derniere = par_bornes(texte, entree['de'], entree['a'], chemin)
    code = '\n'.join(lignes[premiere - 1:derniere]).rstrip()
    # Le passage est désindenté d'un bloc, sans quoi un extrait pris dans une
    # fonction s'affiche décalé. La forme relative des lignes est conservée.
    retrait = min((len(l) - len(l.lstrip()) for l in code.split('\n') if l.strip()), default=0)
    if retrait:
        code = '\n'.join(l[retrait:] if l.strip() else '' for l in code.split('\n'))
    return dict(id=entree['id'], code=code, fichier=chemin, de=premiere, a=derniere,
                langage=LANGAGES.get(Path(chemin).suffix, 'texte'),
                empreinte=empreinte[:16], note=entree['note'])


def construire():
    return {e['id']: decouper(e) for e in EXTRAITS}


def rendre(extraits):
    corps = json.dumps(extraits, ensure_ascii=False, indent=1, sort_keys=True)
    return ("/* Produit par tools/extraits.py — ne pas modifier à la main.\n"
            "   Chaque extrait est découpé dans sa source ; check_site.py refait le\n"
            "   découpage et échoue si ce fichier a dérivé. */\n"
            f'window.EXTRAITS = {corps};\n')


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument('--ecrire', action='store_true', help='écrit docs/extraits.js')
    args = ap.parse_args(argv)

    extraits = construire()
    rendu = rendre(extraits)
    for e in extraits.values():
        print(f"  {e['id']:<22} {e['fichier']}:{e['de']}-{e['a']}  "
              f"{len(e['code'].splitlines())} lignes, {len(e['code'])} octets")
    total = sum(len(e['code']) for e in extraits.values())
    print(f"{len(extraits)} extraits, {total} octets de code, {len(rendu)} octets écrits")

    ancien = SORTIE.read_text(encoding='utf-8') if SORTIE.exists() else None
    if ancien == rendu:
        print('docs/extraits.js est à jour.')
        return 0
    if not args.ecrire:
        print('\nDifférent de docs/extraits.js. Relancer avec --ecrire.')
        return 1
    SORTIE.write_text(rendu, encoding='utf-8')
    print(f'Écrit {SORTIE.relative_to(RACINE)}')
    return 0


if __name__ == '__main__':
    sys.exit(main())
