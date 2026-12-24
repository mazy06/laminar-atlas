"""Draw the README chart from the regional scores with the Python standard library."""
import csv
from collections import defaultdict
from pathlib import Path
from statistics import mean

from tissue import WIDTH, HEIGHT, section_background, region_scores

ROOT = Path(__file__).resolve().parents[1]
SECTIONS = ('10x', 'VR01', 'VR06', 'VR23', 'VR35')


def load():
    groups = defaultdict(list)
    with (ROOT / 'results/regions.csv').open(encoding='utf-8', newline='') as f:
        for row in csv.DictReader(f):
            for key in ('auc_baseline', 'auc_with_color', 'delta_auc'):
                row[key] = float(row[key])
            groups[row['section']].append(row)
    return groups


def draw(groups, tour=None):
    ink, gray = '#142944', '#4b5e75'
    blue, rust, plum, empty = '#246bc2', '#da5b18', '#965acb', '#676e77'
    svg = ['''<svg xmlns="http://www.w3.org/2000/svg" width="1120" height="586" viewBox="0 0 1120 586" role="img" aria-labelledby="title summary">
<title id="title">Does color improve the ranking of tumor cells by fibroblast proximity?</title>
<desc id="summary">Translucent squares show local AUC changes over the 10x cell footprints. Unscored tissue is gray. The right panel compares mean AUC with and without Laminar color in each section. The numerical results are available in results/regions.csv.</desc>
<rect width="1120" height="586" rx="14" fill="#f8f9f8"/>
<g font-family="Helvetica Neue, Arial, sans-serif">''']
    add = svg.append

    def text(x, y, value, size=17, fill=ink, align='start', weight=400, attrs=''):
        add(f'<text x="{x}" y="{y}" text-anchor="{align}" font-size="{size}" fill="{fill}" font-weight="{weight}" {attrs}>{value}</text>')

    def line(x1, y1, x2, y2, color, width=1):
        add(f'<path d="M{x1} {y1}L{x2} {y2}" stroke="{color}" stroke-width="{width}"/>')

    def heading(x, label, title):
        text(x, 43, label, 15, blue, weight=700, attrs='letter-spacing="1.8"')
        text(x, 83, title, 30, attrs='font-family="Georgia,serif"')

    heading(36, 'A   /   10x SECTION', 'Change in each region')
    heading(510, 'B   /   FIVE SECTIONS', 'Mean regional AUC')
    line(468, 33, 468, 553, '#cdd5de')
    positions = {r['region']: r['delta_auc'] for r in groups['10x']}
    # Use the same physical extent, unscored tissue and 128 µm bins as the viewer.
    scale_um = 22/128
    add('<g id="section-map">')
    start = len(svg)
    add(f'<image x="67" y="128" width="{WIDTH*scale_um}" height="{HEIGHT*scale_um}" '
        f'xmlns:xlink="http://www.w3.org/1999/xlink" xlink:href="data:image/png;base64,{section_background()}"/>')
    axes = len(svg)
    for col in range(16):
        text(78+22*col, 118, chr(65+col), 14, gray, 'middle')
    for row in range(17):
        text(56, 144+22*row, f'{row+1:02}', 14, gray, 'end')
    zones = region_scores()
    assert {r['zone'] for r in zones} == positions.keys()
    tiles = {}
    tile_start = len(svg)
    for r in zones:
        i = len(svg)
        code = r['zone']
        diff = positions[code]
        assert diff == r['delta_auc']
        x = 67 + scale_um*r['x_um']
        y = 128 + scale_um*r['y_um']
        w, h = scale_um*r['largeur_um'], scale_um*r['hauteur_um']
        color = blue if diff > 0 else rust if diff < 0 else plum
        add(f'<rect id="region-{code}" x="{x+.4}" y="{y+.4}" width="{w-.8}" height="{h-.8}" '
            f'fill="{color}" fill-opacity="{185/255:.5f}" stroke="#e5eefa" stroke-opacity=".47" stroke-width=".65"/>')
        cx, cy = x+w/2, y+h/2
        if diff:
            line(cx-4.3, cy, cx+4.3, cy, 'white', 1.75)
            if diff > 0:
                line(cx, cy-4.3, cx, cy+4.3, 'white', 1.75)
        else:
            for offset in (-1.9, 1.9):
                line(cx-4.3, cy+offset, cx+4.3, cy+offset, 'white', 1.75)
        tiles[code] = '\n'.join(svg[i:])
    legend = len(svg)
    for x, color, key in [(36, blue, 'Gain'), (127, rust, 'Loss'), (216, plum, 'Tie'), (287, empty, 'Unscored')]:
        add(f'<rect x="{x}" y="530" width="16" height="16" rx="2" fill="{color}"/>')
        text(x+23, 544, key, 17)
    if tour:
        svg[start:] = tour(svg[start], svg[axes:tile_start], tiles, svg[legend:])
    add('</g>')
    for x, label, filled in [(519, 'Baseline', False), (680, 'With Laminar color', True)]:
        add(f'<circle cx="{x}" cy="123" r="7" stroke="{blue if filled else ink}" stroke-width="2.4" fill="{blue if filled else "#f8f9f8"}"/>')
        text(x+17, 129, label, 18)
    for x, label, anchor in [(510,'Section','start'),(649,'Regions','end'),(1081,'Δ AUC','end')]:
        text(x, 181, label, 16, gray, anchor, 500)
    def scale(v):
        return round(685 + (v-.5)*760, 2)
    for i in range(5):
        val = .5 + i*.1
        x = scale(val)
        line(x, 198, x, 496, '#d6dfe6')
        text(x, 181, f'{val:.1f}', 16, gray, 'middle')
    for i, section in enumerate(SECTIONS):
        data = groups[section]
        y = 227+i*60
        a, b = [mean(r[k] for r in data) for k in ('auc_baseline', 'auc_with_color')]
        line(510, y-30, 1082, y-30, '#d6dfe6')
        text(510, y+7, section, 20, ink, weight=600)
        text(649, y+7, len(data), 20, gray, 'end')
        line(scale(a), y, scale(b), y, '#6d99c8', 4)
        add(f'<circle cx="{scale(a)}" cy="{y}" r="7.5" stroke="{ink}" stroke-width="2.5" fill="#f8f9f8"/>')
        add(f'<circle cx="{scale(b)}" cy="{y}" r="6.8" fill="{blue}" stroke="#f8f9f8" stroke-width="1"/>')
        text(1081, y+7, f'{b-a:+.3f}', 20, blue, 'end', 600)
    line(510,497,1082,497,'#d6dfe6')
    text(510, 544, 'An AUC of 0.5 means chance ranking. Each region counts once.', 17, gray)
    add('</g></svg>')
    return '\n'.join(svg)+'\n'


if __name__ == '__main__':
    (ROOT / 'assets/regions.svg').write_text(draw(load()), encoding='utf-8')
