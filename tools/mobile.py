"""Supply stacked alternatives for narrow GitHub views, using the same plotted data."""
from figure import ROOT, draw, load
from study import figures, header, text

INK = '#132941'
GRAY = '#405671'
BLUE = '#18589d'
ORANGE = '#9c4c26'


def scale(wide):
    labels = [r.split('>')[1].split('<')[0] for r in wide.splitlines() if r.startswith('<text ')]
    svg = header(510, 481, 'Main study, including the full CosMx queue', '#f5f7f8')
    text(svg, 25, 39, 'STUDY SCALE', 21, BLUE, 700, extra='letter-spacing="1.6"')
    svg.append('<path d="M25 57H485 M25 172H485 M25 282H485" fill="none" stroke="#c3cfda"/>')
    for x, y, value, label in [(25, 115, labels[2], 'RNA transcripts'), (300, 115, labels[4], 'Cell records'),
                               (25, 226, labels[6], 'Windows and fields'), (300, 226, labels[8], 'CPU run time')]:
        text(svg, x, y, value, 39, INK, serif=True)
        text(svg, x, y+33, label, 22, GRAY)
    text(svg, 25, 321, labels[10], 26, INK, 600)
    n1, n2 = [int(x.split()[0]) for x in labels[12:14]]
    n = round(460 * n1 / (n1 + n2))
    svg.append(f'<path d="M25 349h{n-3}" stroke-width="15" stroke="#2866a5"/>')
    svg.append(f'<path d="M{25+n+3} 349H485" stroke-width="15" stroke="#ce8752"/>')
    text(svg, 25, 398, f'{n1} Xenium · color comparison complete', 21, BLUE, 500)
    text(svg, 25, 432, f'{n2} CosMx · baseline available', 21, ORANGE, 500)
    text(svg, 25, 464, 'Counts include fields awaiting encoding.', 19, GRAY)
    return '\n'.join(svg + ['</g></svg>', ''])


def neighbors(wide):
    svg = header(530, 820, 'Local AUC and spatial neighborhoods in D04 and D05', '#f7f9fa')
    text(svg, 19, 38, '10x  /  ADJACENT REGIONS', 21, BLUE, 700, extra='letter-spacing="1.4"')
    for x, color, label in [(27, BLUE, 'Near'), (155, '#d78a37', 'Far'), (263, '#795290', 'Fibroblast')]:
        svg.append(f'<circle cx="{x}" cy="81" r="9" fill="{color}"/>')
        text(svg, x+18, 88, label, 22, INK)
    svg.append('<path d="M19 113H510 M19 440H510" stroke="#c6d1de" fill="none"/>')
    first = wide.index('<text x="36" y="119"')
    second = wide.index('<text x="588" y="119"')
    end = wide.index('<text x="36" y="437"')
    for dx, dy, drawing in [(-17, 40, wide[first:second]), (-569, 366, wide[second:end])]:
        svg.append(f'<g transform="translate({dx} {dy})">{drawing}</g>')
    text(svg, 19, 797, 'Near means within 20 µm of a fibroblast center.', 20, GRAY)
    return '\n'.join(svg + ['</g></svg>', ''])


def sections(chart=None, extra=0):
    chart = chart or draw(load())
    body = chart[chart.index('<g font-family'):chart.index('</g></svg>')]
    split = body.index('<text x="510" y="43"')
    rest = body.index('<g id="section-map">')
    right = body.index('<circle cx="519" cy="123"')
    mid = body.index('<path d="M468 33')
    left_labels = body[body.index('<text '):split]
    right_labels = body[split:mid]
    a = left_labels + body[rest:right]
    b = right_labels + body[right:]
    svg = header(610, 1330+extra, 'Regional AUC changes and section means', '#f8f9f8')
    svg.append(f'<g transform="translate(6 0) scale(1.29)">{a}</g>')
    svg.append(f'<path d="M22 {743+extra}H588" stroke="#c6d1de" fill="none"/>')
    svg.append(f'<g transform="translate(-491 {751+extra})">{b}</g>')
    return '\n'.join(svg + ['</g></svg>', ''])


def chemistry():
    svg = header(510, 427, 'Succinylation reverses the lysine side-chain charge. SIRT5 can reverse the modification.', '#15263e')
    white, sky, peach = '#fbf8ef', '#93ccff', '#ffc19e'
    text(svg, 24, 43, 'LYSINE', 21, sky, 700, extra='letter-spacing="1.6"')
    text(svg, 24, 98, 'R—NH₃⁺', 40, white, 500)
    text(svg, 480, 98, '+1', 42, sky, 700, anchor='end')
    text(svg, 25, 136, 'Protonated amine', 22, sky)
    svg.append('<path d="M25 161H485 M25 271H485" stroke="#4a6078"/>')
    text(svg, 25, 207, '↓  Succinylation', 23, peach, 500)
    text(svg, 25, 246, '↑  SIRT5 + NAD⁺', 23, sky, 500)
    text(svg, 25, 314, 'SUCCINYLLYSINE', 21, peach, 700, extra='letter-spacing="1.6"')
    text(svg, 480, 319, '−1', 42, peach, 700, anchor='end')
    text(svg, 25, 366, 'R—NH—C(=O)—CH₂—CH₂—COO⁻', 28, white, 500,
         extra='textLength="450" lengthAdjust="spacingAndGlyphs"')
    text(svg, 25, 403, 'Neutral amide and a carboxylate', 22, peach)
    return '\n'.join(svg + ['</g></svg>', ''])


def alternatives(wide):
    return {'scale-mobile.svg': scale(wide['scale.svg']),
            'neighbors-mobile.svg': neighbors(wide['neighbors.svg']),
            'regions-mobile.svg': sections(), 'lysine-mobile.svg': chemistry()}


if __name__ == '__main__':
    for name, svg in alternatives(figures()).items():
        (ROOT / 'assets' / name).write_text(svg, encoding='utf-8')
