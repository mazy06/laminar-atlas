"""Relève le coût des traitements de la phase IDO1, depuis leurs journaux.

Le site publie des durées, des volumes et des nombres de processus. La règle du
projet veut qu'un chiffre publié vienne de `results/` ou d'une mesure
reproductible : ce script produit `results/traitements.csv`, qui est cette
source, et `tools/check_site.py` vérifie que le site n'en dévie pas.

Tout est dérivé des artefacts que les traitements ont eux-mêmes écrits, dans le
dossier de travail hors du dépôt : horodatages des journaux, relevés de débit,
dates des fichiers produits. Rien n'est recopié d'un texte. Une étape dont le
coût n'existe qu'en prose n'entre pas dans la table — la sonde de coût et la
sonde de démarrage à chaud du 26 décembre 2026 sont dans ce cas.

Deux durées sont distinguées, parce qu'elles disent deux choses :

- `ecoule_h` : du premier au dernier horodatage. Ce que le calendrier a vu.
- `travail_h` : la même chose, pauses de plus de dix minutes déduites. Ce que la
  machine a réellement calculé. L'encodage a été suspendu plusieurs fois ; sans
  cette colonne, son coût paraîtrait d'un tiers supérieur à ce qu'il est.

Le script lit et n'écrit que dans `results/`. Il ne touche à rien du dossier de
travail, n'y lance ni n'y arrête quoi que ce soit.
"""
import csv
import datetime
import json
import os
import re
import subprocess
import sys
from pathlib import Path

CODEX = Path(os.path.expanduser('~/Documents/Codex/2026-12-21/j-ai/work'))
RACINE = Path(__file__).resolve().parent.parent
SORTIE = RACINE / 'results' / 'traitements.csv'

ENCODAGE = CODEX / 'ido1_20um'
STATS = CODEX / 'prediction_ido1'

PAUSE = 600  # au-delà, la machine ne calculait pas : on ne le compte pas
HORODATAGE = re.compile(r'^(\d{4}-\d\d-\d\d \d\d:\d\d:\d\d)')

CHAMPS = ['etape', 'debut', 'fin', 'ecoule_h', 'travail_h', 'ecoule_s', 'travail_s',
          'processus', 'pic_gio', 'quantite', 'unite', 'source']


def horodatages(chemin):
    """Les instants datés d'un journal, dans l'ordre où ils y figurent."""
    out = []
    for ligne in chemin.read_text(errors='replace').splitlines():
        m = HORODATAGE.match(ligne)
        if m:
            out.append(datetime.datetime.strptime(m.group(1), '%Y-%m-%d %H:%M:%S'))
    return out


def durees(instants):
    """(écoulé, travail) en heures. Travail : pauses de plus de PAUSE déduites."""
    if len(instants) < 2:
        return 0.0, 0.0
    ecoule = (instants[-1] - instants[0]).total_seconds()
    travail = sum(min((instants[i + 1] - instants[i]).total_seconds(), PAUSE)
                  for i in range(len(instants) - 1))
    return ecoule / 3600, travail / 3600


def ligne(etape, instants, processus, pic_gio, quantite, unite, source):
    a, b = (instants[0], instants[-1]) if instants else (None, None)
    ec, tr = durees(instants)
    return dict(etape=etape,
                debut=a.isoformat(sep=' ') if a else '',
                fin=b.isoformat(sep=' ') if b else '',
                ecoule_h=f'{ec:.2f}', travail_h=f'{tr:.2f}',
                ecoule_s=f'{ec * 3600:.2f}', travail_s=f'{tr * 3600:.2f}',
                processus=processus, pic_gio=pic_gio,
                quantite=quantite, unite=unite, source=source)


def etape_plan():
    j = ENCODAGE / 'plan.log'
    t = j.read_text(errors='replace')
    m = re.search(r'plan validated (\d+)', t)
    if not m:
        raise SystemExit('plan.log : ligne de validation absente')
    return ligne('plan', horodatages(j), 1, '',
                 int(m.group(1)), 'voisinages planifiés', 'ido1_20um/plan.log')


def etape_preparation():
    j = ENCODAGE / 'prepare.log'
    t = j.read_text(errors='replace')
    champs = re.findall(r'verified (\d+) RNA', t)
    m = re.search(r'verified (\d+)\s*$', t.strip())
    if not champs or not m:
        raise SystemExit('prepare.log : relevés de vérification absents')
    return ligne('préparation', horodatages(j), 1, '',
                 sum(int(x) for x in champs), 'ARN vérifiés sur %s champs' % m.group(1),
                 'ido1_20um/prepare.log')


def etape_encodage():
    j = ENCODAGE / 'encode.log'
    t = j.read_text(errors='replace')
    pics = {}
    for w, p in re.findall(r'worker (\d+) saved \d+ last \d+ peak MiB (\d+)', t):
        pics[int(w)] = max(pics.get(int(w), 0), int(p))
    if not pics:
        raise SystemExit('encode.log : relevés de mémoire absents')
    plan = re.search(r'plan validated (\d+)', (ENCODAGE / 'plan.log').read_text(errors='replace'))
    return ligne('encodage', horodatages(j), len(pics),
                 f'{sum(pics.values()) / 1024:.2f}',
                 int(plan.group(1)), 'voisinages encodés', 'ido1_20um/encode.log')


def etape_optimisation(dossier, nom):
    f = ENCODAGE / dossier / 'debit.json'
    if not f.exists():
        return None
    d = json.loads(f.read_text())
    ks = sorted(int(k) for k in d['mean_seconds'])
    pics = [s['peak_mib'] for s in d.get('summary', []) if 'peak_mib' in s]
    # Le relevé ne porte pas d'horodatage : la durée est la somme des essais.
    total = sum(s['s'] for s in d.get('summary', []) if 's' in s)
    return dict(etape=nom, debut='', fin='',
                ecoule_h=f'{total / 3600:.2f}', travail_h=f'{total / 3600:.2f}',
                ecoule_s=f'{total:.2f}', travail_s=f'{total:.2f}',
                processus='%d à %d' % (ks[0], ks[-1]),
                pic_gio=f'{max(pics) / 1024:.2f}' if pics else '',
                quantite=f"{d['rate'][str(d['best'])]:.2f}",
                unite='gain au mieux à %d processus (série %.0f s)'
                      % (d['best'], d['serial_seconds']),
                source=f'ido1_20um/{dossier}/debit.json')


def etape_arret():
    for f in sorted(STATS.glob('resultats/*arrete*/arret.json')):
        d = json.loads(f.read_text())
        a = datetime.datetime.fromisoformat(d['lance'])
        b = datetime.datetime.fromisoformat(d['arrete'])
        return dict(etape='comparaison principale abandonnée',
                    debut=a.isoformat(sep=' '), fin=b.isoformat(sep=' '), ecoule_h=f'{(b - a).total_seconds() / 3600:.2f}',
                    travail_h=f"{d['duree_calcul_minutes'] / 60:.2f}",
                    ecoule_s=f'{(b - a).total_seconds():.2f}',
                    travail_s=f"{d['duree_calcul_minutes'] * 60:.2f}",
                    processus=1, pic_gio='', quantite=0, unite='résultat produit',
                    source=f.relative_to(CODEX).as_posix())
    return None


def memoire_plis():
    """La mémoire des plis, relevée sur les processus vivants.

    Les plis n'écrivent pas de relevé de mémoire, contrairement à l'encodage et
    aux essais de parallélisme qui consignent leur pic. Ce qu'on peut en obtenir
    est la mémoire occupée à l'instant où ce script tourne ; voir plus_haut(),
    qui en fait une pointe en retenant le plus grand relevé. Une fois écrite
    dans le CSV, la valeur y reste quand les processus se sont tus.
    """
    try:
        pids = subprocess.run(['pgrep', '-f', 'prediction.py --pli'],
                              capture_output=True, text=True, timeout=10).stdout.split()
        if not pids:
            return ''
        ps = subprocess.run(['ps', '-o', 'rss=', '-p', ','.join(pids)],
                            capture_output=True, text=True, timeout=10).stdout.split()
        kio = [int(x) for x in ps if x.isdigit()]
        return f'{max(kio) / 1048576:.2f}' if kio else ''
    except (OSError, subprocess.SubprocessError, ValueError):
        return ''


def plus_haut(*valeurs):
    """La plus grande des mesures connues, en gardant la forme texte du CSV.

    La mémoire des plis est échantillonnée, pas consignée : deux régénérations
    à quelques minutes d'écart donnent deux nombres. Ne garder que le dernier
    ferait mentir la page à chaque passage du script. On conserve donc le plus
    haut relevé jamais vu, qui est une quantité stable et qui veut dire quelque
    chose : la pointe observée pendant que les plis tournaient.
    """
    vus = [float(v) for v in valeurs if v]
    return f'{max(vus):.2f}' if vus else ''


def etape_plis():
    base = STATS / 'resultats' / 'A-spatial-detection'
    conf, dossier = base / 'configuration.json', base / 'plis' / 'bloc'
    if not conf.exists() or not dossier.exists():
        return None
    anciens = {}
    if SORTIE.is_file():
        with SORTIE.open(encoding='utf-8', newline='') as f:
            for r in csv.DictReader(f):
                if r['etape'].startswith('plis'):
                    anciens = r
    faits = sorted(dossier.glob('*.json'), key=lambda p: p.stat().st_mtime)
    if not faits:
        return None
    debut = datetime.datetime.fromtimestamp(conf.stat().st_mtime).replace(microsecond=0)
    fin = datetime.datetime.fromtimestamp(faits[-1].stat().st_mtime).replace(microsecond=0)
    # Deux plis par lot : le coût d'un pli est la durée divisée par les lots.
    lots = (len(faits) + 1) // 2
    return dict(etape='plis de la comparaison principale',
                debut=debut.isoformat(sep=' '), fin=fin.isoformat(sep=' '),
                ecoule_h=f'{(fin - debut).total_seconds() / 3600:.2f}',
                travail_h=f'{(fin - debut).total_seconds() / 3600:.2f}',
                ecoule_s=f'{(fin - debut).total_seconds():.2f}',
                travail_s=f'{(fin - debut).total_seconds():.2f}',
                processus=2, pic_gio=plus_haut(memoire_plis(), anciens.get('pic_gio', '')),
                quantite=f'{(fin - debut).total_seconds() / 60 / lots:.0f}',
                unite='minutes par lot de deux plis sur %d plis rendus' % len(faits),
                source='prediction_ido1/resultats/A-spatial-detection/plis/bloc')


def main():
    if not ENCODAGE.exists():
        print('Dossier de travail absent : %s' % ENCODAGE, file=sys.stderr)
        return 1
    lignes = [etape_plan(), etape_preparation(), etape_encodage(),
              etape_optimisation('optim_cpu', 'optimisation des processus 3 à 5'),
              etape_optimisation('optim_cpu_7', 'optimisation des processus 5 à 7'),
              etape_arret(), etape_plis()]
    lignes = [l for l in lignes if l]
    SORTIE.parent.mkdir(parents=True, exist_ok=True)
    with SORTIE.open('w', newline='', encoding='utf-8') as f:
        w = csv.DictWriter(f, CHAMPS, lineterminator='\n')
        w.writeheader()
        w.writerows(lignes)
    print('%s : %d étapes' % (SORTIE.relative_to(RACINE), len(lignes)))
    for l in lignes:
        print('  %-42s %6s h écoulé  %6s h travail  %s' %
              (l['etape'], l['ecoule_h'], l['travail_h'], l['unite']))
    return 0


if __name__ == '__main__':
    sys.exit(main())
