"""Render both responsive README banners directly from the 10x tissue and AUC scores."""
import html
import json
import math
from collections import Counter
from statistics import mean

from figure import ROOT, load
from tissue import cells

INK = '#fffaf1'
LABEL = '#b8cce5'
COPY = '#e2ebf5'
TISSUE = '#10141c'


def banners():
    page = html.unescape((ROOT / 'docs/guide/10x-en.txt').read_text(encoding='utf-8'))
    palette = json.JSONDecoder().raw_decode(page.split('const PAL = ', 1)[1])[0]
    center = json.JSONDecoder().raw_decode(page.split('const initialCenter=', 1)[1])[0]
    sample = cells('10x')
    order = [k for k, _ in Counter(sample['li']).most_common() if sample['lk'][k] != '—']
    colors = {k: palette[i % len(palette)] for i, k in enumerate(order)}
    scores = [row for group in load().values() for row in group]
    return {f'laminar{suffix}.svg': draw(mobile, sample, center, colors, scores)
            for mobile, suffix in [(False, ''), (True, '-mobile')]}


def draw(mobile, sample, center, colors, scores):
    w, h = (640, 740) if mobile else (1280, 524)
    x, y = (320, 427) if mobile else (998, 240)
    distance = 268 if mobile else 164
    radius = 201
    scale = 1.3 if mobile else radius/204
    opening = ('<rect x="0" y="319" width="640" height="216"/>' if mobile else
               f'<circle cx="{x}" cy="{y}" r="{radius}"/>')
    wins = sum(r['delta_auc'] > 0 for r in scores)
    baseline, color = [mean(r[k] for r in scores) for k in ('auc_baseline', 'auc_with_color')]
    svg = [f'''<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}"
 role="img" aria-labelledby="heading detail">
<title id="heading">Can Laminar predict IDO1 expression?</title>
<desc id="detail">A divider compares cell types on the left with Laminar colors on the right, using the same 10x pancreatic tumor cells. Fibroblast proximity rankings improved in {wins} of {len(scores)} regions. Mean regional AUC rose from {baseline:.3f} to {color:.3f}.</desc>
<style>
@keyframes sweep {{
  0%, 5%, 95%, 100% {{ transform: translateX(0) }}
  25%, 31% {{ transform: translateX({distance}px) }}
  69%, 75% {{ transform: translateX(-{distance}px) }}
}}
@media (prefers-reduced-motion: no-preference) {{
  .divider {{ animation: sweep 9s cubic-bezier(.42,0,.58,1) infinite }}
}}
</style>
<defs>
 <radialGradient id="navy" cx=".62" cy=".35" r=".7"><stop stop-color="#1b304a"/><stop offset="1" stop-color="#101c30"/></radialGradient>
 <clipPath id="scope">{opening}</clipPath>
 <clipPath id="annotations"><rect class="divider" x="{-distance}" width="{x+distance}" height="{h}"/></clipPath>
</defs>
<rect width="{w}" height="{h}" fill="url(#navy)"/>
<g font-family="Helvetica Neue,Arial,sans-serif">''']
    add = svg.append

    def text(tx, ty, value, size, width, fill=INK, serif=False, weight=400, spacing=0, anchor='start'):
        font = ' font-family="Georgia,serif"' if serif else ''
        add(f'<text x="{tx}" y="{ty}" text-anchor="{anchor}"{font} font-size="{size}" '
            f'fill="{fill}" font-weight="{weight}" letter-spacing="{spacing}" '
            f'textLength="{width}" lengthAdjust="spacingAndGlyphs">{value}</text>')

    def line(x1, y1, x2, y2, stroke='#4a6079', thickness=1):
        add(f'<path d="M{x1:g} {y1:g}L{x2:g} {y2:g}" stroke="{stroke}" stroke-width="{thickness}"/>')

    title = 'Can <tspan font-style="italic" fill="#ffc39b">Laminar</tspan> predict'
    if mobile:
        text(32, 45, 'PANCREATIC CANCER   /   SPATIAL RNA', 20, 473, LABEL, weight=600, spacing=1.76)
        text(29, 123, title, 64, 562, serif=True, spacing=-2.3)
        text(27, 194, 'IDO1 expression?', 70, 526, serif=True, spacing=-2.4)
        text(32, 248, 'From cell neighborhoods to', 28, 341, COPY)
        text(32, 284, 'formate metabolism', 28, 250, COPY)
        start, middle, row, size, key_y = 31, 313, 667, 44, 570
        text(32, 616, 'PHASE 1   /   FIBROBLAST PROXIMITY', 17, 394, '#ffc39b', weight=600, spacing=1.8)
    else:
        line(59, 58, 102, 58, '#ffc39b', 2)
        text(120, 64, 'PANCREATIC CANCER   /   SPATIAL RNA STUDY', 18, 535, LABEL, weight=600, spacing=2.4)
        text(53, 158, title, 78, 667, serif=True, spacing=-2.8)
        text(50, 247, 'IDO1 expression?', 85, 624, serif=True, spacing=-3.1)
        text(58, 303, 'From cell neighborhoods to formate metabolism', 27, 585, COPY)
        line(58, 337, 706, 337)
        text(58, 373, 'PHASE 1   /   FIBROBLAST PROXIMITY', 16, 375, '#ffc39b', weight=600, spacing=1.6)
        start, middle, row, size, key_y = 57, 364, 434, 47, 496
        for r, stroke in [(radius+21, '#455c78'), (radius+6, '#a0b7d1')]:
            add(f'<circle cx="{x}" cy="{y}" r="{r}" fill="none" stroke="{stroke}"/>')
        for i in range(144):
            u, v = math.cos(math.pi*i/72), math.sin(math.pi*i/72)
            r = radius + (11 if i % 6 == 0 else 16)
            line(round(x+u*r, 2), round(y+v*r, 2), round(x+u*(radius+21), 2),
                 round(y+v*(radius+21), 2), '#8193ad', 1.45 if i % 6 == 0 else .8)
    text(x-20, key_y, 'Cell types', 24 if mobile else 20, 111 if mobile else 92, COPY, weight=500, anchor='end')
    line(x, key_y-18, x, key_y+3, '#7c93ae', 1.5)
    text(x+20, key_y, 'Laminar color', 24 if mobile else 20, 148 if mobile else 123, COPY, weight=500)
    text(start, row, f'{wins} of {len(scores)}', size, 194 if mobile else 211, serif=True, spacing=-1.2)
    text(middle, row, f'{baseline:.3f} → {color:.3f}', size, 292 if mobile else 312, serif=True, spacing=-1.2)
    text(start, row+36, 'Regions improved', 24 if mobile else 22, 193 if mobile else 175, LABEL)
    text(middle, row+36, 'Mean regional AUC', 24 if mobile else 22, 206 if mobile else 188, LABEL)
    add('</g>')

    # Draw both complete views with identical coordinates. Only the clip and handle move.
    layers = [[], []]
    for i, vertices in enumerate(sample['p']):
        tx = x + (sample['x'][i]-center[0])*scale
        ty = y + (sample['y'][i]-center[1])*scale
        if not vertices:
            continue
        coords = [(tx+scale*dx/2, ty+scale*dy/2) for dx, dy in zip(vertices[::2], vertices[1::2])]
        xs, ys = zip(*coords)
        if mobile:
            if min(xs) > w or max(xs) < 0 or min(ys) > 535 or max(ys) < 319:
                continue
        elif max(min(xs)-x, x-max(xs), 0)**2 + max(min(ys)-y, y-max(ys), 0)**2 > radius**2:
            continue
        path = 'M' + ' '.join(f'{a:.1f},{b:.1f}' for a, b in coords) + 'z'
        for layer, shade in zip(layers, ['#'+sample['c'][i], colors.get(sample['li'][i], '#444b57')]):
            layer.append(f'<path fill="{shade}" d="{path}"/>')
    add('<g clip-path="url(#scope)">')
    for mask, layer in zip(['', ' clip-path="url(#annotations)"'], layers):
        add(f'<g{mask}><rect width="{w}" height="{h}" fill="{TISSUE}"/>')
        add(f'<g stroke="{TISSUE}" stroke-width=".84" stroke-linejoin="round">')
        svg.extend(layer)
        add('</g></g>')
    add('<g class="divider">')
    line(x, 0, x, h, INK, 2.5)
    add(f'<circle cx="{x}" cy="{y}" r="21" fill="#142339" stroke="{INK}" stroke-width="1.8"/>')
    add(f'<path d="M{x-5} {y-6}l-6 6 6 6m10-12 6 6-6 6" fill="none" stroke="#fff9ef" '
        'stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>')
    add('</g></g></svg>')
    return '\n'.join(svg)+'\n'


if __name__ == '__main__':
    for name, markup in banners().items():
        (ROOT / 'assets' / name).write_text(markup, encoding='utf-8')
