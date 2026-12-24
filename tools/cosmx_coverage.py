"""Check CosMx measurement coverage in the fixed atlas windows (no Laminar scores).

Usage: python tools/cosmx_coverage.py directory_with_GSE310352_files output_dir
Requires NumPy, pandas and SciPy. Outputs aggregate counts only.
"""
import csv
import gzip
import json
import sys
from pathlib import Path

import numpy as np
import pandas as pd
from scipy.spatial import cKDTree

ROOT = Path(__file__).resolve().parents[1]
MARKERS = ['IDO1', 'SUCNR1', 'NT5E', 'ACTA2']
CHECK = MARKERS + ('FAP SDHA SDHB SDHC SDHD SHMT2 SIRT5 MTHFD2 MTHFD1L '
                   'GART PPAT PFAS PAICS ADSL ATIC HPRT1 APRT').split()
PROFILES = {'fib': 'COL1A1 COL1A2 COL3A1 DCN LUM PDGFRA'.split(),
            'ep': 'EPCAM KRT8 KRT18 KRT19 KRT7'.split(),
            'leu': 'PTPRC CD3D CD3E CD3G'.split(), 'vasc': ['RGS5', 'PECAM1']}


def read_counts(path, fields):
    with gzip.open(path, 'rt', newline='', encoding='utf-8-sig') as f:
        rows = csv.reader(f)
        header = next(rows)
        assert header[:2] == ['fov', 'cell_ID'] and len(header) == len(set(header))
        genes = [g for g in header[2:] if not g.startswith('NegPrb')]
        controls = [g for g in header[2:] if g.startswith('NegPrb')]
        assert header[2:] == genes + controls and (len(genes), len(controls)) == (970, 19)
        keep = MARKERS + sum(PROFILES.values(), []) + controls
        indices = [header.index(g) for g in keep]
        values = []
        for row in rows:
            field, cell = map(int, row[:2])
            if field not in fields or cell <= 0:
                continue
            assert len(row) == len(header)
            n = sum(map(int, row[2:2+len(genes)]))
            values.append([field, cell, n, *(int(row[i]) for i in indices)])
    return pd.DataFrame(values, columns=['fov', 'cell_ID', 'n', *keep]), genes, controls


def classify(d):
    # Reproduce the original per-field quantiles, using every segmented cell.
    ck, cd45, cd3 = d[['Mean.PanCK', 'Mean.CD45', 'Mean.CD3']].quantile(.75)
    quiet = (d['Mean.CD45'] <= cd45) & (d['Mean.CD3'] <= cd3)
    epithelial = (d['Mean.PanCK'] > ck) & quiet
    scores = pd.DataFrame({k: d[v].sum(axis=1) for k, v in PROFILES.items()})
    stroma = ((d['Mean.PanCK'] <= ck) & quiet & (d.ACTA2 >= 1)
              & ((d[PROFILES['fib']] > 0).sum(axis=1) >= 2)
              & (scores.fib >= 3) & (scores.fib > scores[['ep', 'leu', 'vasc']].max(axis=1)))
    xy = d[['CenterX_local_px', 'CenterY_local_px']].to_numpy() * .18
    keep = (epithelial.to_numpy() & (xy >= 60).all(axis=1)
            & (xy < np.array([5472, 3648]) * .18 - 60).all(axis=1))
    dist = cKDTree(xy[stroma]).query(xy[keep])[0]
    anchors = d.loc[keep].copy()
    anchors['near'] = dist <= 20 + 1e-10
    anchors['zone'] = [chr(65+int(u)) + str(int(v)+1).zfill(2) for u, v in ((xy[keep]-60)//128)]
    return anchors, stroma


def run(folder, dest):
    with gzip.open(ROOT / 'docs/data/study.bin', 'rt') as f:
        fixed = json.load(f)['cosmx80']['cases']
    files = sorted(folder.glob('GSM*_slide*_cell_by_gene_counts.csv.gz'))
    assert len(files) == 8
    summary, zones, panel, controls_qc = [], [], [], []
    observed, allgenes = set(), None
    for p in files:
        slide = p.name.split('_slide')[1].split('_')[0]
        fields = {int(k.split('_')[1]) for k in fixed if k.startswith(slide+'_')}
        d, genes, controls = read_counts(p, fields)
        if allgenes is None:
            allgenes = set(genes)
        assert set(genes) == allgenes
        path = p.with_name(p.name.replace('cell_by_gene_counts', 'cell_metadata'))
        meta = pd.read_csv(path)
        assert not any('FAP' in k.upper() or 'SMA' in k.upper() for k in meta)
        meta = meta[meta.fov.isin(fields)]
        data = meta.merge(d, on=['fov', 'cell_ID'], how='outer', validate='1:1', indicator=True)
        assert data['_merge'].eq('both').all()
        panel.extend(dict(slide=slide, target=g, in_matrix=int(g in genes)) for g in CHECK)
        for fov, d in data.groupby('fov'):
            key = f'{slide}_{fov}'
            assert key not in observed
            observed.add(key)
            a, stroma = classify(d)
            selected = a[a.zone.isin(fixed[key]) & a.n.gt(0)]
            observed_zones = set()
            for zone, z in a.groupby('zone'):
                if min(z.near.sum(), (~z.near).sum()) < 5:
                    continue
                observed_zones.add(zone)
                z = z[z.n > 0]
                for near, group in [(True, 'near'), (False, 'far')]:
                    g = z[z.near == near]
                    assert len(g) == fixed[key][zone]['y' if near else 'n']
                    record = dict(slide=slide, field=fov, zone=zone, group=group, cells=len(g),
                                  assigned_rna=int(g.n.sum()))
                    for name in MARKERS[:3]:
                        record[name] = int(g[name].gt(0).sum())
                        record[name+'_ge2'] = int(g[name].ge(2).sum())
                    zones.append(record)
            assert observed_zones == set(fixed[key])
            for group, g in [('all', d), ('neighbor_profile', d[stroma]),
                             ('near', selected[selected.near]), ('far', selected[~selected.near])]:
                for gene in MARKERS:
                    summary.append(dict(slide=slide, field=fov, group=group, gene=gene, cells=len(g),
                                        assigned_rna=int(g.n.sum()), molecules=int(g[gene].sum()),
                                        ge1=int(g[gene].ge(1).sum()), ge2=int(g[gene].ge(2).sum())))
            for c in controls:
                controls_qc.append(dict(slide=slide, field=fov, control=c, cells=len(selected),
                                        ge1=int(selected[c].gt(0).sum()), ge2=int(selected[c].ge(2).sum())))
        print(slide, len(fields), len(data), 'matched records', flush=True)
    assert observed == set(fixed) and len(observed) == 80 and len(zones) == 594
    frame = pd.DataFrame(summary)
    assert frame.query("group=='all' and gene=='IDO1'").cells.sum() == 348731
    assert pd.DataFrame(zones).groupby('group').cells.sum().to_dict() == {'near': 2364, 'far': 5949}
    dest.mkdir(parents=True, exist_ok=True)
    for name, items in [('targets', panel), ('fields', summary), ('zones', zones), ('controls', controls_qc)]:
        pd.DataFrame(items).to_csv(dest / f'cosmx-{name}.csv', index=False)
    print(frame.groupby(['group', 'gene'])[['cells', 'molecules', 'ge1', 'ge2']].sum())


if __name__ == '__main__':
    run(Path(sys.argv[1]), Path(sys.argv[2]))
