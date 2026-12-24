"""Compare anonymous CosMx field totals with the published sample table.

Usage: python3 tools/cohort.py DIRECTORY_WITH_GEO_COUNTS EXPORTED_TABLE_S1_3.csv
The second input is a CSV export of sheet 3 of Supplementary Table 1.
No individual cell or patient identifiers are written to the output.
"""
import csv
import gzip
import json
import sys
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def totals(folder):
    for path in sorted(folder.glob('GSM*_slide*_cell_by_gene_counts.csv.gz')):
        slide = path.name.split('_slide')[1].split('_')[0]
        per_field = defaultdict(lambda: [0, 0])
        with gzip.open(path, 'rt', encoding='utf-8-sig', newline='') as stream:
            rows = csv.reader(stream)
            assert next(rows)[:2] == ['fov', 'cell_ID']
            for row in rows:
                if int(row[1]) <= 0:
                    continue
                count = per_field[int(row[0])]
                panel = list(map(int, row[2:]))
                if sum(panel) > 30 and sum(v > 0 for v in panel) > 10:
                    count[0] += 1
                    count[1] += sum(panel)
        for fov, (cells, probes) in per_field.items():
            yield (slide, fov), cells, probes


def reconcile(raw, paper, selected):
    raw = list(raw)
    assert len(raw) == 163 and len(paper) == 147 and len(selected) == 80
    matches, strict = {}, {}
    for region, fov, cells, molecules in paper:
        choices = sorted((abs(n / cells - 1) + abs(t / molecules - 1), key, n, t)
                         for key, n, t in raw if key[1] == fov)
        error, key, n, t = choices[0]
        # An exploratory check on field totals, independent of all model scores.
        if error > .005 or (len(choices) > 1 and choices[1][0] <= .005):
            continue
        assert key not in matches
        matches[key] = region.split('_ROI')[0]
        if n == cells and abs(t / molecules - 1) < .002:
            strict[key] = matches[key]

    def count(found):
        used = found.keys() & selected.keys()
        return dict(all_fields_matched=len(found), selected_fields_matched=len(used),
                    selected_regions_matched=sum(selected[k] for k in used),
                    published_donors_represented=len({found[k] for k in used}))
    return dict(aggregate=count(matches), exact_cells=count(strict))


def selected_fields():
    with gzip.open(ROOT / 'docs/data/study.bin', 'rt', encoding='utf-8') as f:
        cases = json.load(f)['cosmx80']['cases']
    return {(key.split('_')[0], int(key.split('_')[1])): len(zones) for key, zones in cases.items()}


if __name__ == '__main__':
    with open(sys.argv[2], encoding='utf-8-sig', newline='') as stream:
        paper = [(r['Region_ID'], int(r['FOV']), int(r['Cell_Count']), int(r['Molecule_Count']))
                 for r in csv.DictReader(stream) if r['Region_ID']]
    print(json.dumps(reconcile(totals(Path(sys.argv[1])), paper, selected_fields()), indent=2))
