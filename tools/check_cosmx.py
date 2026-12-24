"""Recompute the descriptive CosMx summaries from the four aggregate CSVs."""
import csv
import gzip
import json
from collections import Counter, defaultdict
from pathlib import Path
from statistics import mean, median

ROOT = Path(__file__).resolve().parents[1]


def rows(name):
    with (ROOT / 'results' / f'cosmx-{name}.csv').open(encoding='utf-8', newline='') as f:
        return list(csv.DictReader(f))


def check():
    with gzip.open(ROOT / 'docs/data/study.bin', 'rt') as f:
        fixed = json.load(f)['cosmx80']['cases']
    fields = rows('fields')
    markers = {'IDO1', 'NT5E', 'SUCNR1', 'ACTA2'}
    slides = {key.split('_')[0] for key in fixed}
    assert len(fixed) == 80 and len(slides) == 8
    for slide in slides:
        panel = [r for r in rows('targets') if r['slide'] == slide]
        assert len(panel) == len({r['target'] for r in panel}) == 21
        assert {r['target'] for r in panel if int(r['in_matrix'])} == markers
    groups = defaultdict(dict)
    for r in rows('zones'):
        field = r['slide'] + '_' + r['field']
        key = (field, r['zone'])
        counts = fixed[field][r['zone']]
        assert r['group'] not in groups[key]
        assert int(r['cells']) == counts[{'near': 'y', 'far': 'n'}[r['group']]]
        groups[key][r['group']] = r
    assert len(groups) == sum(map(len, fixed.values())) == 297
    assert all(set(g) == {'near', 'far'} for g in groups.values())
    assert len(fields) == 80 * 4 * len(markers)
    assert sum(int(r['cells']) for r in fields if r['group'] == 'all' and r['gene'] == 'IDO1') == 348731
    for r in fields:
        gene, group = r['gene'], r['group']
        if group not in ('near', 'far') or gene == 'ACTA2':
            continue
        chunk = [g[group] for (f, _), g in groups.items() if f == r['slide'] + '_' + r['field']]
        for source, target in [('cells', 'cells'), ('assigned_rna', 'assigned_rna'),
                               (gene, 'ge1'), (gene + '_ge2', 'ge2')]:
            assert sum(int(x[source]) for x in chunk) == int(r[target])
    controls = rows('controls')
    assert len(controls) == 19 * 80
    for cutoff, expected in [(1, (253, 325, 516)), (2, (18, 29, 41))]:
        probes, totals = Counter(), Counter()
        for row in controls:
            probes[row['control']] += int(row[f'ge{cutoff}'])
            totals[row['control']] += int(row['cells'])
        assert len(probes) == 19 and set(totals.values()) == {8313}
        values = list(probes.values())
        assert (min(values), median(values), max(values)) == expected

    def aggregate(gene, cutoff):
        column = gene if cutoff == 1 else gene + '_ge2'
        slide_diffs = defaultdict(list)
        counts, cells = Counter(), Counter()
        both = neither = 0
        for (f, _), pair in groups.items():
            detected = {k: int(r[column]) for k, r in pair.items()}
            n = {k: int(r['cells']) for k, r in pair.items()}
            assert all(0 <= detected[k] <= n[k] for k in n)
            both += all(detected.values())
            neither += not any(detected.values())
            counts.update(detected)
            cells.update(n)
            diff = 100 * (detected['near'] / n['near'] - detected['far'] / n['far'])
            slide_diffs[f.split('_')[0]].append(diff)
        assert cells == {'near': 2364, 'far': 5949}
        assert len(slide_diffs['6']) == 161
        near, far = (100 * counts[k] / cells[k] for k in ('near', 'far'))
        return dict(gene=gene, threshold=cutoff, near_detected=counts['near'], near_cells=cells['near'],
                    far_detected=counts['far'], far_cells=cells['far'], near_pct=round(near, 4),
                    far_pct=round(far, 4), pooled_pp=round(near-far, 4),
                    region_pp=round(mean(v for a in slide_diffs.values() for v in a), 4),
                    slide_pp=round(mean(mean(a) for a in slide_diffs.values()), 4),
                    no6_region_pp=round(mean(v for s, a in slide_diffs.items() if s != '6' for v in a), 4),
                    both_regions=both, neither_regions=neither)

    data = [aggregate(g, c) for g in ['IDO1', 'SUCNR1', 'NT5E'] for c in [1, 2]]
    for r, expected in zip(data[:2], [(262, 667, 0.05, 118, 69), (74, 214, -0.19, 29, 206)]):
        assert (r['near_detected'], r['far_detected'], round(r['region_pp'], 2),
                r['both_regions'], r['neither_regions']) == expected
    assert [round(data[0][key], 2) for key in ['pooled_pp', 'slide_pp', 'no6_region_pp']] == [-0.13, -0.71, -0.03]
    return data


if __name__ == '__main__':
    import sys
    results = check()
    writer = csv.DictWriter(sys.stdout, fieldnames=results[0].keys(), lineterminator='\n')
    writer.writeheader()
    writer.writerows(results)
