"""Recompute the aggregate figures from the guide, the score table and the timing snapshot."""
import base64
import json
from collections import Counter
from statistics import mean

from figure import ROOT, SECTIONS, load
from tissue import cells, packed, region_scores

SNAPSHOT = json.loads((ROOT / 'results/study.json').read_text(encoding='utf-8'))


def summarize():
    source = packed('study')
    ref = SNAPSHOT['reference']
    xr = source['metadata']
    cos = SNAPSHOT['cosmx_fields']
    cx = source['cosmx80']
    cohorts = load()
    rows = sum((cohorts[k] for k in SECTIONS), [])
    cell_types = Counter()
    for key in SECTIONS:
        layer = cells(key)
        assert len(layer['li']) == (ref if key == '10x' else xr[key])['cells']
        cell_types.update(layer['lk'][i] for i in layer['li'])
    uncertain = cell_types.pop('—')
    assert len(cell_types) == 16 and uncertain == 1720
    assert cell_types['Fibroblasts'] == 41067
    assert cell_types['Tumor Cells'] + cell_types['CFTR- Tumor Cells'] == 19254
    for group in cos:
        keys = [k for k in cx['maps'] if k.split('_')[0] == group['slide']]
        maps = [base64.b64decode(cx['maps'][k]) for k in keys]
        assert len(keys) == group['fields']
        assert sum(len(cx['cases'][k]) for k in keys) == group['regions']
        assert sum(len(b) // 9 for b in maps) == group['cells']
        assert sum(b[8::9].count(0) for b in maps) == group['empty']
    nc = sum(x['cells'] for x in cos)
    assert nc == sum(SNAPSHOT['cosmx_cell_groups'].values())
    n_fields = len(SECTIONS) + sum(x['fields'] for x in cos)
    n_cells = ref['cells'] + sum(x['cells'] for x in xr.values()) + nc
    cos_rna = sum(x['rna'] for x in cos)
    rna = ref['transcripts'] + sum(x['transcripts'] for x in xr.values()) + cos_rna
    t = SNAPSHOT['timing_snapshot']
    cos_seconds = cos_rna * t['seconds'] / t['transcripts']
    sec = ref['seconds'] + sum(x['s'] for x in xr.values()) + cos_seconds
    all_pilots = SNAPSHOT['cosmx_pilots']
    for k, small in source['petit']['metadata'].items():
        assert all(0 <= i - j <= a - b for i, j, a, b in
                   zip(small['origin'], xr[k]['origin'], (2048, 2184), (632, 376)))
    all_seconds = sec + sum(x['s'] for x in source['petit']['metadata'].values()) + sum(x['seconds'] for x in all_pilots)
    squares = sum(x['regions'] for x in cos)
    assert (rna, n_cells, n_fields, squares + len(rows)) == (120339787, 505309, 85, 615)
    assert (sum(int(r['near']) + int(r['far']) for r in rows),
            sum(int(r['near']) * int(r['far']) for r in rows)) == (12056, 141264)
    assert sum(r['delta_auc'] > 0 for r in rows) == 256
    assert sum(z['y'] + z['n'] for g in cx['cases'].values() for z in g.values()) == 8313
    assert sum(z['y'] * z['n'] for g in cx['cases'].values() for z in g.values()) == 48925
    changes = region_scores() + [z for s in source['analyses']['spatial']['cas'].values()
                                 for z in s['zones']]
    assert sum(r['corrigees'] for r in changes) == 28741
    assert sum(r['degradees'] for r in changes) == 12272
    print('Xenium label counts', dict(cell_types.most_common()), 'uncertain', uncertain)
    print('Xenium baseline / with color / gain',
          [round(mean(r[k] for r in rows), 5) for k in ('auc_baseline', 'auc_with_color', 'delta_auc')])
    for key in ('spatial', 'externe', 'lame'):
        zones = [z for s in source['analyses'][key]['cas'].values() for z in s['zones']]
        print('Verona', key, len(zones), round(mean(z['gain'] for z in zones), 5))
    print('Projected CPU elapsed hours (main / with pilots)', round(sec / 3600, 2), round(all_seconds / 3600, 2))
    print('With two separate CosMx pilot crops', rna + sum(x['transcripts'] for x in all_pilots),
          'transcripts,', n_cells + sum(x['cells'] for x in all_pilots), 'cell records')
    print('All encoding runs including four overlapping Verona pilots',
          rna + sum(x['transcripts'] for x in all_pilots + list(source['petit']['metadata'].values())),
          'transcript inputs')
    return (rna, n_cells, n_fields, squares, len(rows), round(sec / 3600, 1))


def header(w, h, title, fill):
    return [f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}" role="img">',
            f'<title>{title}</title><rect width="{w}" height="{h}" rx="14" fill="{fill}"/>',
            '<g font-family="Helvetica Neue,Arial,sans-serif">']


def text(svg, x, y, label, size, color, weight=400, serif=False, anchor='start', extra=''):
    font = 'font-family="Georgia,serif"' if serif else ''
    svg.append(f'<text x="{x}" y="{y}" text-anchor="{anchor}" fill="{color}" font-size="{size}" '
               f'font-weight="{weight}" {font} {extra}>{label}</text>')


def scale_figure(summary):
    rna, n, windows, pending, scored, duration = summary
    ink, gray = '#142944', '#4b5e75'
    blue, gold = '#28609c', '#9c4c26'
    svg = header(1120, 333, 'The main study includes all planned CosMx inputs. Only Xenium has final color scores.', '#f5f7f8')
    text(svg, 37, 43, 'SPATIAL RNA    /    STUDY SCALE', 16, blue, 700, extra='letter-spacing="2"')
    text(svg, 1082, 43, 'Includes the full CosMx queue', 18, gray, anchor='end')
    svg.append('<path d="M37 64H1083 M37 191H1083 M369 85V166 M645 85V166 M883 85V166" fill="none" stroke="#cdd7e0"/>')
    for x, number, unit in [(37, f'{rna:,}', 'RNA transcripts'), (401, f'{n:,}', 'cell records'),
                            (678, windows, 'windows and fields'), (917, f'≈{duration} h', 'CPU run time')]:
        text(svg, x, 127, number, 44 if x == 917 else 49, ink, serif=True)
        text(svg, x, 162, unit, 20, gray)
    text(svg, 37, 232, f'{pending+scored} eligible regions', 24, ink, 600)
    text(svg, 1083, 232, '128 × 128 µm per region', 19, gray, anchor='end')
    middle = round(37 + 1046 * scored / (pending + scored))
    for x, width, color in [(37, middle-40, '#2866a5'), (middle+3, 1083-middle-3, '#ce8752')]:
        svg.append(f'<rect x="{x}" y="251" width="{width}" height="15" rx="3" fill="{color}"/>')
    text(svg, 37, 302, f'{scored} Xenium  ·  color comparison complete', 20, blue, 500)
    text(svg, 1083, 302, f'{pending} CosMx  ·  baseline available', 20, gold, 500, anchor='end')
    return '\n'.join(svg + ['</g></svg>', ''])


def local_figure():
    q = cells('10x')
    scores = {r['zone']: r for r in region_scores()}
    labels = [q['lk'][i] for i in q['li']]
    points = list(zip(q['x'], q['y']))
    fib = [(x, y) for i, (x, y) in enumerate(points) if labels[i] == 'Fibroblasts']
    ink, gray, amber, blue = '#132941', '#51637a', '#b74922', '#18589d'
    svg = header(1120, 457, 'Adjacent 10x regions D04 and D05 have equal numbers of near cells but opposite changes in ranking.', '#f7f9fa')
    text(svg, 36, 44, '10x    /    ADJACENT REGIONS', 16, blue, 700, extra='letter-spacing="2"')
    for x, color, label in [(443, blue, 'Near tumor cell'), (657, '#d78a37', 'Far tumor cell'), (860, '#795290', 'Fibroblast')]:
        svg.append(f'<circle cx="{x}" cy="38" r="7" fill="{color}"/>')
        text(svg, x+15, 44, label, 18, ink)
    svg.append('<path d="M36 69H1083M560 92V390M36 401H1083" stroke="#ccd5df" fill="none"/>')
    for code, x0 in [('D04', 36), ('D05', 588)]:
        row = scores[code]
        x, y = row['x_um'], row['y_um']
        size = 250
        text(svg, x0, 119, code, 32, ink, serif=True)
        text(svg, x0+90, 118, f'{row["proches"]} near   /   {row["eloignees"]} far', 19, gray)
        svg.append(f'<clipPath id="{code}"><rect x="{x0}" y="138" width="{size}" height="{size}" rx="4"/></clipPath>')
        svg.append(f'<g clip-path="url(#{code})"><rect x="{x0}" y="138" width="{size}" height="{size}" fill="#e1e7ec"/>')
        foreground = []
        counts = Counter()
        for i, (u, v) in enumerate(points):
            if not (x-20 < u < x+148 and y-20 < v < y+148):
                continue
            px, py = x0+(u-x)*size/128, 138+(v-y)*size/128
            base = '#c8d3df'
            if x <= u < x+128 and y <= v < y+128:
                if labels[i] in ('Tumor Cells','CFTR- Tumor Cells'):
                    close = any((u-a)**2+(v-b)**2 <= 400 for a,b in fib)
                    counts[close] += 1
                    base = blue if close else '#d78a37'
                elif labels[i] == 'Fibroblasts':
                    base = '#795290'
            shape = q['p'][i]
            coords = ' '.join(f'{px+dx*size/256:.1f},{py+dy*size/256:.1f}' for dx,dy in zip(shape[::2],shape[1::2]))
            if coords:
                foreground.append(f'<polygon points="{coords}" fill="{base}" stroke="#f8fafc" stroke-width="1"/>')
            else:
                foreground.append(f'<circle cx="{px:.1f}" cy="{py:.1f}" r="4" fill="{base}"/>')
        assert (counts[True],counts[False]) == (row["proches"],row["eloignees"])
        svg.extend(foreground)
        svg.append('</g>')
        left = x0 + 278
        text(svg, left, 162, 'LOCAL AUC', 15, gray, 700, extra='letter-spacing="1.5"')
        text(svg, left, 201, f'{row["auc_ref"]:.3f} → {row["auc_avec_couleur"]:.3f}', 26, ink, 500)
        sign = '+' if row['delta_auc'] > 0 else '−'
        text(svg, left, 264, sign+f'{abs(row["delta_auc"]):.3f}', 49, blue if sign=='+' else amber, serif=True)
        text(svg, left, 309, f'{row["corrigees"]} rankings fixed', 19, blue, 500)
        text(svg, left, 339, f'{row["degradees"]} new errors', 19, amber, 500)
        text(svg, left, 373, f'{row["comparaisons"]} pairs in total', 18, gray)
    text(svg, 36, 437, 'Near means a fibroblast center lies within 20 µm. Both squares use the same fitted models.', 19, gray)
    return '\n'.join(svg + ['</g></svg>', ''])


def figures():
    return {'scale.svg': scale_figure(summarize()), 'neighbors.svg': local_figure()}


if __name__ == '__main__':
    for name, svg in figures().items():
        (ROOT / 'assets' / name).write_text(svg, encoding='utf-8')
