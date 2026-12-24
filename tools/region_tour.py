"""Build the README's animated 10x overview and close-up from Figure 15C."""
from collections import Counter

from figure import ROOT, draw, load
from mobile import sections
from tissue import WIDTH, HEIGHT, cells, region_map

SCALE = 22 / 128
LEFT, TOP = 67, 128
W, H = WIDTH * SCALE, HEIGHT * SCALE
ZOOM = 10.4
EXAMPLE = 'D05'


def animation(x, y):
    """The camera and the selection use the same physical coordinates as the tissue."""
    tx, ty = LEFT + W/2 - ZOOM*x, TOP + H/2 - ZOOM*y
    frames = [
        ('gains', '0%,11%,62%,100%{opacity:0} 19%,59%{opacity:1}'),
        ('others', '0%,32%,62%,100%{opacity:0} 40%,59%{opacity:1}'),
        ('base', '0%,9%,97%,100%{opacity:1} 11%,95%{opacity:0}'),
        ('positive', '0%,10%,33%,100%{opacity:0} 12%,31%{opacity:1}'),
        ('remaining', '0%,32%,54%,100%{opacity:0} 34%,52%{opacity:1}'),
        ('score', '0%,53%,93%,100%{opacity:0} 55%,90%{opacity:1}'),
        ('context', '0%,57%,98%,100%{opacity:1} 59%,96%{opacity:0}'),
        ('pointer', '0%,44%{opacity:0;transform:translate(119px,103px)} '
                    '47%{opacity:1} 53%,54%{opacity:1;transform:translate(0,0) scale(1)} '
                    '55%{opacity:1;transform:translate(0,0) scale(.75)} '
                    '56.5%{opacity:1;transform:translate(0,0) scale(1)} '
                    '59%,100%{opacity:0;transform:translate(0,0)}'),
        ('ripple', '0%,54%{opacity:0;transform:scale(.3)} 55%{opacity:1} '
                   '59%,100%{opacity:0;transform:scale(2.2)}'),
        ('frame', '0%,51%,96%,100%{opacity:0} 53%,94%{opacity:1}'),
        ('camera', '0%,59%,96%,100%{transform:translate(0,0) scale(1)} '
                   f'69%,87%{{transform:translate({tx:g}px,{ty:g}px) scale({ZOOM})}}'),
        ('detail', '0%,69%,87%,100%{opacity:0} 71%,85%{opacity:1}'),
    ]
    styles = ['<style>', '.demo{opacity:0}']
    styles.extend('@keyframes '+name+'{'+keys+'}' for name, keys in frames)
    styles.append('@media (prefers-reduced-motion:no-preference){')
    styles.extend('.'+name+'{animation:'+name+' 17s cubic-bezier(.42,0,.58,1) infinite}' for name, _ in frames)
    styles.extend(['}', '</style>'])
    return styles


def closeup(sample, row, pairs):
    """Keep the original cell polygons and mark their measured nearest neighbors."""
    x0 = row['x_um'] + row['largeur_um']/2
    y0 = row['y_um'] + row['hauteur_um']/2
    unit = SCALE * ZOOM
    assert len(pairs) == row['n_tumorales']
    assert sum(b >= 0 for _, b, _ in pairs) == row['proches']

    def point(i):
        return (sample['x'][i]-x0)*unit, (sample['y'][i]-y0)*unit

    half = row['largeur_um'] * unit / 2
    out = [f'<g class="demo detail" transform="translate({LEFT+W/2:g} {TOP+H/2:g})">',
           '<rect x="-200" y="-207" width="400" height="414" fill="#111721"/>',
           '<g stroke="#0a1120" stroke-width="1" stroke-linejoin="round">']
    for i, shape in enumerate(sample['p']):
        x, y = point(i)
        if abs(x) > W/2+55 or abs(y) > H/2+55:
            continue
        shade = sample['c'][i]
        if not shape:
            out.append(f'<circle cx="{x:.2f}" cy="{y:.2f}" r="{unit*5.5:.2f}" fill="#{shade}"/>')
            continue
        coords = ' '.join(f'{x+dx*unit/2:.2f},{y+dy*unit/2:.2f}' for dx,dy in zip(shape[::2], shape[1::2]))
        out.append(f'<path fill="#{shade}" d="M{coords}z"/>')
    out.append('</g>')
    out.append(f'<path d="M-200 -207h400v414h-400zM{-half:g} {-half:g}h{2*half:g}v{2*half:g}h{-2*half:g}z" '
               'fill="#071225" fill-rule="evenodd" opacity=".65"/>')
    out.append(f'<rect x="{-half:g}" y="{-half:g}" width="{2*half:g}" height="{2*half:g}" fill="none" stroke="#fff" stroke-width="1.7"/>')
    for a,b,_ in pairs:
        if b < 0:
            continue
        x,y = point(a)
        u,v = point(b)
        assert sample['lk'][sample['li'][b]] == 'Fibroblasts'
        assert (u-x)**2 + (v-y)**2 <= (20*unit)**2 + 1e-6
        for color, thickness in [('#101627', 3.2), ('#ffdb74', 1.5)]:
            out.append(f'<path d="M{x:.2f} {y:.2f}L{u:.2f} {v:.2f}" stroke="{color}" stroke-width="{thickness}"/>')
    for b in sorted({b for _,b,_ in pairs if b >= 0}):
        x,y = point(b)
        out.append(f'<rect x="{x-3.4:.2f}" y="{y-3.4:.2f}" width="6.8" height="6.8" fill="#ffda68" stroke="#111a2d"/>')
    for a,b,_ in pairs:
        x,y = point(a)
        fill, stroke = ('#fff','#101b2c') if b >= 0 else ('#101b2c','#fff')
        out.append(f'<circle cx="{x:.2f}" cy="{y:.2f}" r="3.3" fill="{fill}" stroke="{stroke}" stroke-width="1.5"/>')
    out.append(f'<text x="0" y="{-half-15:g}" fill="#fff" font-size="17" font-weight="600" text-anchor="middle">{EXAMPLE}  ·  128 × 128 µm</text>')
    out.append('</g>')
    return out


def animated_map(photo, axes, tiles, legend):
    source = region_map()
    rows = source['rows']
    row = next(r for r in rows if r['zone'] == EXAMPLE)
    pairs = source['detail'][rows.index(row)]
    sample = cells('10x')
    counts = Counter(r['classe'] for r in rows)
    assert counts == {'gain': 142, 'baisse': 25, 'egalite': 3}
    assert row['classe'] == 'gain'
    cx = LEFT + (row['x_um'] + row['largeur_um']/2)*SCALE
    cy = TOP + (row['y_um'] + row['hauteur_um']/2)*SCALE
    n = counts['baisse'] + counts['egalite']
    out = animation(cx, cy)
    out.append(f'<clipPath id="window"><rect x="{LEFT}" y="{TOP}" width="{W:g}" height="{H:g}"/></clipPath>')
    captions = [
        ('base', '#465a72', f'{sample["n"]:,} cells  ·  {WIDTH*HEIGHT/1e6:.2f} mm² of tissue'),
        ('positive', '#175fa9', f'{counts["gain"]} regions improve with color'),
        ('remaining', '#913f1a', f'{n} others  ·  {counts["baisse"]} losses and {counts["egalite"]} ties'),
        ('score', '#175fa9', f'{EXAMPLE}  ·  AUC {row["auc_ref"]:.3f} → {row["auc_avec_couleur"]:.3f}  ({row["delta_auc"]:+.3f})')]
    for name, color, label in captions:
        out.append(f'<text class="demo {name}" x="37" y="118" fill="{color}" font-size="19" font-weight="600">{label}</text>')
    out.extend(['<g transform="translate(0 36)">', '<g class="context">', *axes, '</g>',
                '<g clip-path="url(#window)">', '<g class="camera">', photo])
    for name, gain in [('gains', True), ('others', False)]:
        out.append(f'<g class="{name}">')
        out.extend(tiles[r['zone']] for r in rows if (r['classe']=='gain') == gain)
        out.append('</g>')
    out.append(f'<g class="demo frame" fill="none"><rect x="{cx-11}" y="{cy-11}" width="22" height="22" stroke="#112039" stroke-width="3" vector-effect="non-scaling-stroke"/><rect x="{cx-11}" y="{cy-11}" width="22" height="22" stroke="#fff" stroke-width="1.65" vector-effect="non-scaling-stroke"/></g>')
    out.append('</g>')
    out.extend(closeup(sample, row, pairs))
    out.append(f'''<g transform="translate({cx:g} {cy:g})">
 <circle class="demo ripple" r="13" fill="none" stroke="#fff" stroke-width="1.7"/>
 <g class="demo pointer">
  <path d="M0 0L3 25 9 19 15 31 21 28 15 16 24 15Z" stroke="#0e1a2e" stroke-width="2.2" stroke-linejoin="round" fill="white"/>
 </g>
</g></g>''')
    out.extend(['<g class="context">', *legend, '</g>'])
    out.append(f'''<g class="demo detail" fill="#142944" font-size="17">
 <circle cx="45" cy="538" r="6" fill="white" stroke="#112139" stroke-width="1.8"/>
 <text x="59" y="544">{row['proches']} near</text>
 <circle cx="151" cy="538" r="6" fill="#112139"/>
 <text x="165" y="544">{row['eloignees']} distant</text>
 <rect x="272" y="532" width="12" height="12" fill="#ffda68" stroke="#112139"/>
 <text x="292" y="544">Nearest fibroblast</text>
</g></g>''')
    return out


def tours():
    chart = draw(load(), tour=animated_map)
    mobile = sections(chart, extra=46)
    desktop = (chart.replace('height="586"', 'height="622"').replace('0 0 1120 586', '0 0 1120 622')
               .replace('L468 553', 'L468 589').replace('<circle cx="519" cy="123"', '<g transform="translate(0 18)"><circle cx="519" cy="123"')
               .replace('</g></svg>', '</g></g></svg>'))
    return {'regions-tour.svg': desktop, 'regions-tour-mobile.svg': mobile}


if __name__ == '__main__':
    for name, markup in tours().items():
        (ROOT / 'assets' / name).write_text(markup, encoding='utf-8')
