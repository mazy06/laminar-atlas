"""Contrôle du site de l'étude IDO1 et de son visualiseur, sans dépendance.

tools/check.py vérifie l'édition archivée (docs/guide, docs/data) mais ne lit
ni content.js, ni les données CosMx. Ce script couvre ce qui manque :

- les chiffres Xenium cités dans content.js, recalculés depuis results/regions.csv ;
- l'égalité des nombres et des ancres entre les deux langues ;
- la présence des fichiers que chaque champ, amas et page réclame ;
- l'absence d'adresse locale dans ce qui est publié ;
- les articles expliqués (docs/articles), ancres et parité des langues ;
- les extraits de code publiés, redécoupés dans leurs sources ;
- le poids du site, tant que GitHub Pages l'héberge (voir HEBERGEMENT).

Il lit les fichiers et n'en écrit aucun. Toutes les erreurs sont listées avant
la sortie, avec le code 1 s'il y en a.
"""
import csv
import json
import re
import sys
from collections import Counter
from pathlib import Path
from statistics import mean

ROOT = Path(__file__).resolve().parents[1]
SITE = ROOT / 'docs'

# Provisoire : le site est sur GitHub Pages en attendant un VPS. Au
# déménagement, relever `plafond` et `budget`, ou les mettre à None.
# `fichier` tient au dépôt GitHub, pas à l'hébergement du site.
HEBERGEMENT = {
    'nom': 'GitHub Pages',
    'plafond': 1_000_000_000,   # 1 Go par site publié
    'budget': 950_000_000,      # au-delà, alléger avant d'ajouter des données
    'fichier': 100_000_000,     # GitHub refuse un fichier plus lourd
}

erreurs = []


def exige(condition, message):
    if not condition:
        erreurs.append(message)


def lit_json(chemin):
    return json.loads((SITE / chemin).read_text(encoding='utf-8'))


def langues():
    """Le texte de chaque langue, nombres ramenés à la notation 1234.5."""
    source = (SITE / 'content.js').read_text(encoding='utf-8')
    debut_fr, debut_en = (re.search(rf'^  {code}: ?{{', source, re.M) for code in ('fr', 'en'))
    if not (debut_fr and debut_en and debut_fr.start() < debut_en.start()):
        raise SystemExit('content.js : blocs « fr » puis « en » introuvables')
    fr = source[debut_fr.start():debut_en.start()]
    en = source[debut_en.start():]
    fr = re.sub(r'(?<=\d)[ \u00a0\u202f](?=\d{3}\b)', '', fr)
    fr = re.sub(r'(?<=\d),(?=\d)', '.', fr)
    en = re.sub(r'(?<=\d),(?=\d{3}\b)', '', en)
    return {'fr': fr, 'en': en}


def nombres(texte):
    return Counter(re.findall(r'\d+(?:\.\d+)?', texte))


def controle_texte():
    textes = langues()
    ecart = nombres(textes['fr'])
    ecart.subtract(nombres(textes['en']))
    ecart = {n: k for n, k in ecart.items() if k}
    exige(not ecart, f'content.js : nombres différents entre fr et en (fr moins en) {ecart}')
    ancres = {code: re.findall(r"\bid: ?'([^']+)'", t) for code, t in textes.items()}
    exige(ancres['fr'] == ancres['en'], f'content.js : ancres différentes {ancres}')

    with (ROOT / 'results/regions.csv').open(encoding='utf-8', newline='') as f:
        lignes = list(csv.DictReader(f))
    deltas = [float(r['delta_auc']) for r in lignes]
    avant = mean(float(r['auc_baseline']) for r in lignes)
    apres = mean(float(r['auc_with_color']) for r in lignes)
    mieux, moins = sum(d > 0 for d in deltas), sum(d < 0 for d in deltas)
    egal = len(deltas) - mieux - moins
    phrases = {
        'fr': [f'{avant:.3f} à {apres:.3f}', f'gain de <b>{apres - avant:.3f}</b>',
               f'{mieux} régions sur {len(deltas)}',
               f'se dégrade dans {moins} et reste inchangé dans {egal}'],
        'en': [f'{avant:.3f} to {apres:.3f}', f'gain of <b>{apres - avant:.3f}</b>',
               f'{mieux} of {len(deltas)} regions',
               f'fell in {moins} and was unchanged in {egal}'],
    }
    for code, attendues in phrases.items():
        for phrase in attendues:
            exige(phrase in textes[code], f'content.js ({code}) : « {phrase} » attendu d\'après regions.csv')
    print(f'Texte : {mieux}/{len(deltas)} régions, AUC {avant:.3f} → {apres:.3f}, '
          f'{sum(nombres(textes["fr"]).values())} nombres identiques en fr et en.')


def controle_donnees():
    champs = SITE / 'coupes/data'
    ouvrables = lit_json('coupes/data/ouvrables.json')
    exige(ouvrables, 'ouvrables.json : aucun champ')
    for cle in ouvrables:
        for ext in ('cells.gz', 'tx.gz', 'dens.gz'):
            exige((champs / f'{cle}.{ext}').is_file(), f'champ {cle} : {ext} manquant')
    statuts = {r['key'] for r in lit_json('coupes/status.json')}
    groupes = lit_json('cosmx-groupes.json')['groups']
    vus = Counter(f['k'] for g in groupes for f in g['fields'])
    exige(all(n == 1 for n in vus.values()), 'cosmx-groupes.json : un champ est dans deux amas')
    exige(set(vus) == statuts, f'amas et status.json : champs différents {sorted(set(vus) ^ statuts)[:5]}')
    for cle in vus:
        exige((champs / f'{cle}.cells.gz').is_file(), f'champ {cle} : cells.gz manquant')
    for i in lit_json('coupes/amas/index.json'):
        exige((SITE / f'coupes/amas/{i}.webp').is_file(), f'amas {i} : vignette manquante')
    arn = lit_json('rna-cosmx/index.json')
    for nom, fiche in arn.items():
        exige(0 <= fiche['groupe'] < len(groupes), f'{nom} : amas {fiche["groupe"]} inconnu')
        exige((SITE / f'champs/{nom}.json').is_file(), f'{nom} : champ d\'embeddings manquant')
        for i, n in enumerate(fiche['sizes']):
            exige(not n or (SITE / f'rna-cosmx/{nom}/{i}.js').is_file(), f'{nom} : tuile {i} manquante')
    for nom in lit_json('coupes/xenium/inventory.json'):
        for suffixe in ('.png', '-fr.html', '-en.html'):
            exige((SITE / f'coupes/xenium/{nom}{suffixe}').is_file(), f'{nom}{suffixe} manquant')
        exige((SITE / f'atlas/{nom}.json').is_file(), f'atlas/{nom}.json manquant')
    print(f'Données : {len(ouvrables)} champs ouvrables, {len(vus)} champs en {len(groupes)} amas, '
          f'{len(arn)} amas avec transcrits.')


def controle_pages():
    pages = [SITE / p for p in ('index.html', 'articles.html', 'champ.html', 'coupes/index.html')]
    liens = 0
    for page in pages:
        html = page.read_text(encoding='utf-8')
        balisage = re.sub(r'<script>.*?</script>', '', html, flags=re.S)
        for cible in re.findall(r'(?:href|src)="([^"]*)"', balisage):
            chemin = re.split('[?#]', cible)[0]
            if not chemin or re.match(r'[a-z]+:', chemin):
                continue
            liens += 1
            exige((page.parent / chemin).exists(), f'{page.relative_to(SITE)} : {cible} introuvable')
    local = re.compile(r'127\.0\.0\.1|localhost|/Users/')
    for motif in ('*.html', '*.js', '*.css', 'atlas/*.html', 'atlas/*.js', 'coupes/*.html',
                  'coupes/*.js', 'coupes/*.json', 'articles/*'):
        for f in SITE.glob(motif):
            exige(not local.search(f.read_text(encoding='utf-8')),
                  f'{f.relative_to(SITE)} : adresse locale publiée')
    print(f'Pages : {liens} liens locaux vérifiés dans {len(pages)} pages.')


def controle_articles():
    """Les deux langues des articles expliqués : mêmes sections, liens valides."""
    ids = {}
    archive = ''.join(f.read_text(encoding='utf-8') for f in (SITE / 'guide').glob('*.txt'))
    archive += (SITE / 'etude-v1.html').read_text(encoding='utf-8')
    for code in ('fr', 'en'):
        html = (SITE / f'articles/{code}.html').read_text(encoding='utf-8')
        exige((SITE / f'articles/moteur-{code}.js').is_file(), f'articles/moteur-{code}.js manquant')
        ids[code] = re.findall(r'\bid="([^"]+)"', html)
        exige('@@BLOC' not in html, f'articles/{code}.html : image non résolue')
        for ancre in re.findall(r'href="#([^"]+)"', html):
            exige(ancre in ids[code], f'articles/{code}.html : #{ancre} introuvable')
        for ancre in re.findall(r'href="etude-v1\.html#([^"]+)"', html):
            exige(f'id="{ancre}"' in archive, f'articles/{code}.html : #{ancre} absent de l\'archive')
    exige(ids['fr'] == ids['en'], f'articles : ancres différentes {set(ids["fr"]) ^ set(ids["en"])}')
    entete = (SITE / 'articles-content.js').read_text(encoding='utf-8')
    for ancre in re.findall(r'"h?\w*h":"#([^"]+)"', entete):
        exige(ancre in ids['fr'], f'articles-content.js : #{ancre} introuvable')
    print(f'Articles : {len(ids["fr"])} ancres identiques en fr et en.')


def controle_extraits():
    """Un extrait publié doit encore correspondre à sa source, mot pour mot.

    Le découpage est refait ici depuis les fichiers d'origine. Si une source a
    bougé sans que docs/extraits.js soit régénéré, le site montrerait du code que
    le dépôt ne contient plus : c'est une erreur, pas un avertissement.
    """
    sys.path.insert(0, str(ROOT / 'tools'))
    import extraits as generateur

    publie = (SITE / 'extraits.js').read_text(encoding='utf-8')
    conforme = publie == generateur.rendre(generateur.construire())
    exige(conforme,
          'docs/extraits.js a dérivé de ses sources : relancer python3 tools/extraits.py --ecrire')
    attendus = json.loads(publie[publie.index('{'):publie.rstrip().rstrip(';').rindex('}') + 1])

    textes = langues()
    for code, texte in textes.items():
        cites = set(re.findall(r"\b(?:code|repro): ?'([^']+)'", texte))
        manquants = cites - set(attendus)
        exige(not manquants, f'content.js ({code}) : extrait(s) inconnu(s) {sorted(manquants)}')
    appels = {code: sorted(re.findall(r"\b(?:code|repro): ?'([^']+)'", texte))
              for code, texte in textes.items()}
    exige(appels['fr'] == appels['en'],
          f'content.js : extraits différents entre fr et en {set(appels["fr"]) ^ set(appels["en"])}')

    # Le script reproductible annonce son propre résultat. Ce résultat est
    # recalculé ici depuis la table publiée : il ne peut pas mentir.
    with (ROOT / 'results/regions.csv').open(encoding='utf-8', newline='') as f:
        lignes = list(csv.DictReader(f))
    deltas = [float(r['delta_auc']) for r in lignes]
    avant = mean(float(r['auc_baseline']) for r in lignes)
    apres = mean(float(r['auc_with_color']) for r in lignes)
    mieux, pires = sum(d > 0 for d in deltas), sum(d < 0 for d in deltas)
    egal = len(deltas) - mieux - pires
    sorties = {
        'tools/reproduire/auc_regionale.py': [
            f'# AUC régionale moyenne : {avant:.3f} -> {apres:.3f}  (gain {apres - avant:.3f})',
            f'# Classement : {mieux} régions meilleures sur {len(deltas)}, '
            f'{pires} moins bonnes, {egal} inchangées'],
        'tools/reproduire/regional_auc.py': [
            f'# Mean regional AUC: {avant:.3f} -> {apres:.3f}  (gain {apres - avant:.3f})',
            f'# Ranking: {mieux} regions better out of {len(deltas)}, '
            f'{pires} worse, {egal} unchanged'],
    }
    # Chaque script de tools/reproduire/ doit annoncer une sortie vraie, et
    # aucun ne doit échapper au contrôle en n'étant pas déclaré ici.
    presents = sorted(x.relative_to(ROOT).as_posix() for x in (ROOT / 'tools/reproduire').glob('*.py'))
    exige(presents == sorted(sorties),
          f'tools/reproduire : scripts non contrôlés {sorted(set(presents) - set(sorties))}')
    for chemin, lignes_attendues in sorties.items():
        texte = (ROOT / chemin).read_text(encoding='utf-8')
        for ligne in lignes_attendues:
            exige(ligne in texte, f'{chemin} : sortie annoncée fausse, attendu « {ligne} »')
    etat = 'conformes à leur source' if conforme else 'DÉRIVÉS de leur source'
    print(f'Extraits : {len(attendus)} {etat}, '
          f'{len(appels["fr"])} appelés dans les deux langues.')


def controle_clair():
    """Aucun écran du nouveau site ne connaît de thème sombre.

    L'édition archivée garde le sien : elle ne change que pour corriger une
    erreur. Partout ailleurs la bascule, la palette sombre et la préférence
    enregistrée ont été retirées, et tools/viewer.py les retire à chaque copie.
    Ce contrôle empêche qu'elles reviennent par un fichier régénéré.
    """
    gele = ('guide/', 'etude-v1.html', 'data/', 'rna-v1/')
    marques = ('[data-theme=dark]', '[data-theme="dark"]', 'cosmxTheme', "=='dark'", '=="dark"')
    fautifs, lus = [], 0
    for f in sorted(SITE.rglob('*')):
        chemin = f.relative_to(SITE).as_posix()
        if not f.is_file() or f.suffix not in ('.html', '.css', '.js', '.txt'):
            continue
        if any(chemin.startswith(g) for g in gele):
            continue
        lus += 1
        texte = f.read_text(encoding='utf-8', errors='ignore')
        trouve = [m for m in marques if m in texte]
        if trouve:
            fautifs.append(f'{chemin} ({", ".join(trouve)})')
    exige(not fautifs, 'thème sombre revenu dans : ' + ', '.join(fautifs))
    print(f'Thème : {lus} fichiers servis, tous clairs ; l\'édition archivée garde le sien.')


def controle_poids():
    tailles = {f: f.stat().st_size for f in SITE.rglob('*') if f.is_file()}
    total = sum(tailles.values())
    limite = HEBERGEMENT
    for f, n in tailles.items():
        exige(n < limite['fichier'], f'{f.relative_to(SITE)} : {n / 1e6:.0f} Mo, trop lourd pour GitHub')
    if limite['budget'] is None:
        print(f'Poids : {total / 1e6:.0f} Mo publiés, sans budget fixé.')
        return
    exige(total < limite['budget'], f'site : {total / 1e6:.0f} Mo, budget {limite["budget"] / 1e6:.0f}')
    print(f'Poids : {total / 1e6:.0f} Mo publiés, budget {limite["budget"] / 1e6:.0f}, '
          f'plafond {limite["plafond"] / 1e6:.0f} ({limite["nom"]}).')


def controle_traitements():
    """Le coût publié ne doit pas dévier de results/traitements.csv.

    La table est produite par tools/traitements.py depuis les journaux des
    traitements. Les chiffres sont comparés sur le texte normalisé des deux
    langues, où « 62,57 » et « 62.57 » sont la même valeur : une dérive dans
    une seule langue est donc une erreur comme une autre.
    """
    chemin = ROOT / 'results/traitements.csv'
    if not chemin.is_file():
        exige(False, 'results/traitements.csv manquant : lancer tools/traitements.py')
        return
    with chemin.open(encoding='utf-8', newline='') as f:
        etapes = {r['etape']: r for r in csv.DictReader(f)}
    textes = langues()

    def publie(valeur, quoi):
        for code, texte in textes.items():
            exige(valeur in texte,
                  f'content.js ({code}) : {quoi} = {valeur} attendu d\'après traitements.csv')

    attendus = []
    enc = etapes.get('encodage')
    if enc:
        attendus += [(enc['ecoule_h'], 'encodage, temps écoulé'),
                     (enc['travail_h'], 'encodage, temps de travail'),
                     (enc['pic_gio'], 'encodage, pic de mémoire'),
                     (enc['quantite'], 'encodage, voisinages')]
    else:
        exige(False, 'traitements.csv : étape « encodage » absente')

    prep = etapes.get('préparation')
    if prep:
        attendus += [(prep['quantite'], 'préparation, ARN vérifiés'),
                     (f"{float(prep['travail_s']) / 60:.1f}", 'préparation, minutes')]

    arret = etapes.get('comparaison principale abandonnée')
    if arret:
        attendus.append((arret['travail_h'], 'comparaison abandonnée, durée'))

    plis = etapes.get('plis de la comparaison principale')
    if plis:
        attendus += [(plis['travail_h'], 'plis, durée'),
                     (plis['quantite'], 'plis, minutes par lot')]
        if plis['pic_gio']:
            attendus.append((plis['pic_gio'], 'plis, mémoire relevée'))

    optim = [r for n, r in etapes.items() if n.startswith('optimisation')]
    if optim:
        total = sum(float(r['travail_s']) for r in optim) / 60
        attendus += [(f'{total:.1f}', 'optimisation, minutes'),
                     (f"{max(float(r['quantite']) for r in optim):.2f}",
                      'optimisation, gain au mieux')]

    travail = sum(float(r['travail_s']) for r in etapes.values()) / 3600
    attendus.append((f'{travail:.1f}', 'coût total des traitements'))

    for valeur, quoi in attendus:
        publie(valeur, quoi)
    print(f'Traitements : {len(etapes)} étapes, {travail:.1f} h de travail, '
          f'{len(attendus)} chiffres comparés à results/traitements.csv.')


if __name__ == '__main__':
    for controle in (controle_texte, controle_donnees, controle_pages, controle_articles,
                     controle_clair,
                     controle_extraits, controle_traitements, controle_poids):
        controle()
    if erreurs:
        print(f'\n{len(erreurs)} erreur(s) :', *erreurs[:40], sep='\n  ')
        sys.exit(1)
    print('Le site IDO1 et les données du visualiseur sont cohérents.')
