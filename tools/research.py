"""Pack the published evidence for the interactive study, online and offline."""
import csv
import gzip
import io
import json
from pathlib import Path
from statistics import mean
from math import isclose

from blind_tour import colored
from pair_tour import evidence
from verona_tour import overview, PATIENTS
from figure import ROOT

FILE = ROOT / 'docs/data/research.bin'


def build():
    # L'edition archivee emporte les tables de preuve de l'etude, pas le releve de
    # cout des traitements, qui decrit l'execution de la phase IDO1 et non ce que
    # l'etude demontre. results/traitements.csv est donc ecarte : l'archive est
    # gelee et ne change que pour corriger une erreur.
    files = {f.stem: f.read_text(encoding='utf-8')
             for f in sorted((ROOT/'results').glob('*.csv')) if f.stem != 'traitements'}
    # These exports contain only numbers, region identifiers and controlled codes.
    for text in files.values():
        assert '"' not in text and '<' not in text
        assert len({len(row) for row in csv.reader(io.StringIO(text))}) == 1
    def table(name):
        return list(csv.DictReader(io.StringIO(files[name])))
    regions = table('regions')
    assert len(regions) == 318 and sum(int(r['near'])*int(r['far']) for r in regions) == 141264
    assert sum(int(r['near'])+int(r['far']) for r in regions) == 12056
    assert sum(float(r['delta_auc']) > 0 for r in regions) == 256
    assert len(table('verona-profile-regions')) == 537
    for s in table('verona-splits'):
        sample = [r for r in table('verona-regions') if s['scope'] in ('Pooled',r['patient'])]
        assert len(sample) == int(s['regions'])
        key = s['training'] + '_'
        assert isclose(mean(float(r[key+'delta_auc']) for r in sample), float(s['mean_gain']), abs_tol=1e-12)
        for flag, group in [('1','color_leads'),('0','ring_leads_or_ties')]:
            rows = [r for r in sample if r[key+'color_beats_ring'] == flag]
            assert len(rows) == int(s[group+'_total'])
            assert sum(int(r[key+'adding_color_helps']) for r in rows) == int(s[group+'_gains'])
    vr = [r for r in table('verona-profile-regions') if r['patient'] == 'VR23']
    for loc in table('vr23-locations'):
        col = 'profile_gain' if loc['training'] == 'within_patient' else 'profile_other_patients_gain'
        for name, count, rows in [('original_four_gain',4,[r for r in vr if r['transfer_gain']]),
                                  ('additional_143_gain',143,[r for r in vr if not r['transfer_gain']]),
                                  ('all_147_gain',147,vr)]:
            assert len(rows)==count and isclose(mean(float(r[col]) for r in rows), float(loc[name]))
    pairs = {}
    for code,(r,_,d,changes) in evidence()[1].items():
        pairs[code] = dict(near=r['proches'], far=r['eloignees'], fixed=d['somme_fixe'],
            nearRing=d['proches_fib'], farRing=d['loin_fib'], before=d['ref'], after=d['complet'],
            tiles=''.join('−=+'[changes[x,y]+1] for y in range(r['proches']) for x in range(r['eloignees'])))
    return dict(csv=files, pairs=pairs, before={p:colored(p) for p in PATIENTS}, maps={p:overview(p) for p in ('10x',*PATIENTS)})


if __name__ == '__main__':
    text = json.dumps(build(), ensure_ascii=False, separators=(',',':'))
    FILE.write_bytes(gzip.compress(text.encode(), compresslevel=8, mtime=0))
    print(FILE.name, FILE.stat().st_size, 'bytes')
