"""Rebuild the four README views of the 170-region diagnostic in Figure 15C.2."""
import csv
import io
import json
from collections import Counter
from math import isclose

from figure import ROOT, load
from pair_tour import NAVY, MUTED, RULE, BLUE, RUST, PURPLE, PAPER, SLATE, label, rule
from tissue import WIDTH, HEIGHT, region_scores, section_background

COLORS = {1: BLUE, -1: RUST, 0: PURPLE}


def sign(x):
    return (x > 0) - (x < 0)


def source(language):
    page = (ROOT / f'docs/guide/10x-{language}.txt').read_text(encoding='utf-8')
    start = page.index(' const R={"types"') + len(' const R=')
    return json.JSONDecoder().raw_decode(page[start:])[0]['diagnostic15C']


def evidence():
    data = source('en')
    assert data == source('fr')
    regions = {r['region']: r for r in load()['10x']}
    positions = {r['zone']: r for r in region_scores()}
    fields = ('region', 'ring_only_auc', 'color_only_auc', 'color_minus_ring',
              'auc_baseline', 'auc_with_color', 'delta_auc', 'color_beats_ring',
              'adding_color_helps', 'exception')
    table = io.StringIO()
    writer = csv.writer(table, lineterminator='\n')
    writer.writerow(fields)
    rows = sorted(data['zones'], key=lambda r: r['zone'])
    assert len(rows) == len({r['zone'] for r in rows}) == len(regions) == 170
    assert sum(int(r['near']) + int(r['far']) for r in regions.values()) == 8708
    groups = [[], []]
    for r in rows:
        code = r['zone']
        pos, raw = positions[code], regions[code]
        assert (r['x'], r['y']) == (pos['x_um'], pos['y_um'])
        assert pos['largeur_um'] == pos['hauteur_um'] == 128
        for key, column in [('ref','auc_baseline'), ('complet','auc_with_color'), ('gain','delta_auc')]:
            assert isclose(r[key], raw[column], abs_tol=1e-12)
        assert isclose(r['gain'], r['complet']-r['ref'], abs_tol=1e-12)
        assert isclose(r['avantage'], r['rvb']-r['couronne'], abs_tol=1e-12)
        lead, gain = r['rvb'] > r['couronne'], r['gain'] > 0
        r['exception'] = lead != gain
        groups[0 if lead else 1].append(r)
        writer.writerow([code, r['couronne'], r['rvb'], r['avantage'], r['ref'], r['complet'],
                         r['gain'], int(lead), int(gain), int(r['exception'])])
    assert [Counter(sign(r['gain']) for r in g) for g in groups] == [
        {1:133, -1:5, 0:2}, {1:9, -1:20, 0:1}]
    assert sum(r['avantage'] == 0 for r in rows) == 1
    assert sum(r['exception'] for r in rows) == 16
    for g, code in zip(groups, ['D05','D04']):
        anchor = next(r for r in g if r['zone'] == code)
        assert not anchor['exception']
        g.sort(key=lambda r: (-sign(r['gain']), r['zone']))
    split = data['verification']['avantage']
    assert data['partitions'] == 200 and split['sens_positif'] == 1
    assert isclose(split['haut']-split['bas'], split['ecart'])
    assert [round(split[k],3) for k in ('bas','haut','ecart','autres')] == [.065,.172,.107,.101]
    return groups, split, table.getvalue()


def styles():
    # The same 170 marks move between the tissue coordinates and the two sorted grids.
    # Default to the grouped result if CSS motion is unavailable.
    frames = {
        's1':'0%,20%,100%{opacity:1} 21%,99%{opacity:0}',
        's2':'0%,21%,50%,100%{opacity:0} 22%,49%{opacity:1}',
        's3':'0%,50%,70%,100%{opacity:0} 51%,69%{opacity:1}',
        's4':'0%,70%,99%,100%{opacity:0} 71%,98%{opacity:1}',
        'next':'0%,20%,99%,100%{opacity:1} 21%,98.3%{opacity:0}',
        'where':'0%,50%,69.2%,100%{opacity:0} 51%,68.5%{opacity:1}',
        'confirm':'0%,69.2%,98.3%,100%{opacity:0} 69.9%,97.6%{opacity:1}',
        'legend':'0%,68.5%,99%,100%{opacity:1} 69.2%,98.3%{opacity:0}',
        'slide':'0%,20%,54%,69%,100%{opacity:1} 23%,50%,70%,99%{opacity:0}',
        'tiles':'0%,69%,100%{opacity:1} 70%,99%{opacity:0}',
        'move':'0%,20%,54%,100%{transform:translate(0,0)} 27%,47%{transform:translate(var(--dx),var(--dy))}',
        'ordinary':'0%,1%,52%,69%,100%{opacity:.08} 6%,48%{opacity:1}',
        'outlier':'0%,1%,100%{opacity:.08} 6%,69%{opacity:1}',
        'outline':'0%,49%,70%,100%{opacity:0} 54%,69%{opacity:1}',
        'count':'0%,27%,47%,100%{opacity:0} 28%,46%{opacity:1}',
        'solid':'0%,20%,54%,100%{fill-opacity:.72549} 27%,47%{fill-opacity:1}',
        'rate':'0%,27%{transform:scaleX(0)} 32%,100%{transform:scaleX(1)}',
        'test':'0%,74%{transform:scaleX(0)} 80%,100%{transform:scaleX(1)}',
        'gap':'0%,81%{opacity:0} 84%,100%{opacity:1}',
        'swap':'0%,80%,100%{transform:rotate(0)} 84%,98%{transform:rotate(180deg)}',
    }
    css = ['<style>.next,.where,.confirm,.s1,.s3,.s4,.slide,.outline{opacity:0}.move{transform:translate(var(--dx),var(--dy))}']
    css += ['@keyframes '+name+'{'+values+'}' for name,values in frames.items()]
    css.append('@media (prefers-reduced-motion:no-preference){')
    css += [('.move rect:first-child' if name=='solid' else '.'+name)+'{animation:'+name+' 28s ease-in-out infinite}' for name in frames]
    return '\n'.join(css+['}', '</style>'])


def group(cls, items):
    return f'<g class="{cls}">'+''.join(items)+'</g>'


def bar(x, y, w, fraction, fill, height=16, motion=''):
    return (f'<g transform="translate({x} {y})"><rect width="{w}" height="{height}" fill="#e0e7ef"/>'
            f'<rect class="{motion}" width="{w*fraction:.2f}" height="{height}" fill="{fill}"/></g>')


def square(size, outcome, opacity):
    half, tone = size/2, COLORS[outcome]
    stroke = 'M-5 0H5'+(' M0 -5V5' if outcome > 0 else '') if outcome else 'M-5 -2H5 M-5 2H5'
    return (f'<rect x="{-half}" y="{-half}" width="{size}" height="{size}" rx="1.5" '
            f'fill="{tone}" fill-opacity="{opacity}"/><path d="{stroke}" stroke="white" stroke-width="2.1"/>')


def map_layers(groups, phone, still):
    unit, mx, my, grid = (24,83,194,35) if phone else (22,66,169,36)
    ys = (241,634) if phone else (216,439)
    svg = []
    if not still:
        bg = [f'<image x="{mx}" y="{my}" width="{WIDTH*unit/128}" height="{HEIGHT*unit/128}" '
              f'xmlns:xlink="http://www.w3.org/1999/xlink" xlink:href="data:image/png;base64,{section_background()}"/>']
        # The tissue stays in the same position each time the regions return.
        for i in range(16):
            bg.append(label(mx+unit*(i+.5),my-6,chr(65+i),15,MUTED,500,'middle'))
        for i in range(17):
            bg.append(label(mx-7,my+unit*(i+.5)+5,f'{i+1:02}',15,MUTED,500,'end'))
        svg.append(group('slide',bg))
    marks, pins = [], []
    for j, rows in enumerate(groups):
        for i, r in enumerate(rows):
            code = r['zone']
            x, y = mx+unit*(r['x']/128+.5), my+unit*(r['y']/128+.5)
            col, row = i%(20 if j==0 else 10), i//(20 if j==0 else 10)
            gx, gy = grid+unit*(col+.5), ys[j]+unit*(row+.5)
            if still:
                marks.append(f'<g transform="translate({gx} {gy})">{square(unit-2,sign(r["gain"]),1)}</g>')
                continue
            cls = 'outlier' if r['exception'] else 'ordinary'
            ring = (f'<rect class="outline" x="{-unit/2}" y="{-unit/2}" width="{unit}" height="{unit}" '
                    'fill="none" stroke="#fff" stroke-width="2.4"/>') if r['exception'] else ''
            shape = square(unit-1.6,sign(r['gain']),'0.72549')
            marks.append(f'<g id="zone-{code}" transform="translate({x} {y})"><g class="{cls}"><g class="move" '
                         f'style="--dx:{gx-x:g}px;--dy:{gy-y:g}px">{shape}{ring}</g></g></g>')
            if code in ['D04','D05']:
                # Stagger the two short leader lines so the adjacent markers stay legible.
                tx, ty = (x+75,y-47) if code=='D04' else (x+75,y+47)
                pins += [f'<path d="M{x+9} {y}L{tx-28} {ty}" stroke="white" stroke-width="2.5"/>',
                         f'<rect x="{x-unit/2}" y="{y-unit/2}" width="{unit}" height="{unit}" '
                         'fill="none" stroke="white" stroke-width="2.5"/>',
                         f'<rect x="{tx-31}" y="{ty-16}" width="62" height="32" fill="{NAVY}" rx="4" stroke="white"/>',
                         label(tx,ty+7,code,20,'white',700,'middle')]
    svg.append(group('tiles',marks))
    if not still:
        svg.append(group('s1',pins))
    return svg


def examples(groups, phone):
    x, limit = (26,524) if phone else (476,1084)
    content = []
    for j, rows in enumerate(groups):
        code = ('D05','D04')[j]
        r = next(r for r in rows if r['zone']==code)
        y = (649+148*j) if phone else (204+190*j)
        tone = BLUE if not j else RUST
        change = f'{r["gain"]:+.3f}'.replace('-','−')
        content += [label(x,y,code,31,serif=True),label(limit-162,y-1,'vs. baseline',20,MUTED,400,'end'),
                    label(limit,y,change+' AUC',27,tone,600,'end')]
        for i, (k,title) in enumerate([('rvb','Color alone'),('couronne','Ring alone')]):
            yy = y+(38 if phone else 49)+i*(35 if phone else 46)
            content += [label(x,yy,title,22,MUTED),
                        bar(x+144,yy-15,limit-x-225,r[k],BLUE if i==0 else SLATE,16),
                        label(limit,yy,f'{r[k]:.3f}',23,NAVY,600,'end')]
        if j==0:
            content.append(rule(x,y+(105 if phone else 137),limit))
    return content


def sorted_results(groups, phone):
    labels = ['D05 group  ·  Color alone wins', 'D04 group  ·  Ring wins or ties']
    items = []
    for j, rows in enumerate(groups):
        stats = Counter(sign(r['gain']) for r in rows)
        rate = stats[1]/len(rows)
        x, y = ((26,218+393*j) if phone else (36,195+223*j))
        items.append(label(x,y,labels[j],26 if phone else 27,serif=True))
        x = 35 if phone else 544
        y = ([468,768][j] if phone else 231+j*193)
        end = 515 if phone else 1081
        data = [label(x,y,f'{stats[1]} of {len(rows)} improved',26 if phone else 29,NAVY,500),
                label(end,y,f'{rate:.0%}',40 if phone else 44,BLUE,400,'end',True),
                bar(x,y+21,end-x,rate,BLUE,19,'rate'),
                label(x,y+77,f'{stats[-1]} losses   ·   {stats[0]} tie'+('s' if stats[0]!=1 else ''),22,MUTED)]
        items.extend(data)
    items.append(rule(26,568,524) if phone else rule(36,390,1084))
    return items


def exceptions(groups, phone):
    x, end = (26,524) if phone else (476,1084)
    items = []
    for j,rows in enumerate(groups):
        outliers = [r for r in rows if r['exception']]
        yy = 658+j*141 if phone else 219+j*188
        tone = BLUE if j else RUST
        items += [label(x,yy,f'{len(outliers)} of {len(rows)}',34 if phone else 38,tone,400,serif=True),
                  label(x,yy+40,['Color won alone, but adding it','The ring won or tied, yet adding'][j],24,NAVY,500),
                  label(x,yy+73,['did not improve the baseline.','color improved the baseline.'][j],24,NAVY,500)]
        if not j:
            items.append(rule(x,yy+(99 if phone else 119),end))
    return items


def split_symbol():
    # Schematic only. The two halves exchange tasks, with no change to the AUC bars.
    marks = []
    for side, color in [(1,BLUE),(-1,SLATE)]:
        marks.append(f'<g transform="scale({side} {side})" fill="{color}">')
        for j, n in enumerate((5,4,3)):
            for i in range(n):
                marks.append(f'<circle cx="{(i-(n-1)/2)*18}" cy="{13+16*j}" r="7.5"/>')
        marks.append(f'<path d="M-52 -39A65 65 0 0 0 -52 39" stroke="{color}" stroke-width="3" fill="none"/>')
        marks.append('<path d="M-63 37L-48 45L-49 28Z"/></g>')
    return marks


def split_test(split, phone):
    x, y = (26,221) if phone else (36,208)
    lines = [label(x,y,'200 random splits',30,serif=True)]
    cx, cy = x+64, y+(97 if phone else 107)
    lines += [f'<g transform="translate({cx} {cy})"><g class="swap">',
              *split_symbol(), '</g></g>',
              label(x+151,cy-43,'Rank the regions',23,NAVY,600),
              label(x+151,cy-12,'by color’s lead over the ring.',21,MUTED),
              label(x+151,cy+32,'Measure the AUC gain',23,NAVY,600),
              label(x+151,cy+63,'on the remaining cells.',21,MUTED)]
    if phone:
        lines.append(rule(26,438,524))
        x,y,end = 26,488,524
    else:
        lines.append('<path d="M503 178V424" stroke="#ccd6e0"/>')
        x,y,end = 540,208,1084
    lines.append(label(x,y,'Mean gain on the other half',30,serif=True))
    for j, (k, name) in enumerate([('bas','Bottom quarter'),('haut','Top quarter')]):
        yy = y+57+94*j
        lines += [label(x,yy,name,23,NAVY,500),
                  label(end,yy,f'+{split[k]:.3f}',28,BLUE if j else MUTED,600,'end'),
                  bar(x,yy+15,end-x,split[k]/.20,BLUE if j else SLATE,22,'test')]
    left, right = (26,524) if phone else (36,1084)
    y = 723 if phone else 446
    lines.append(rule(left,y,right))
    summary = [label(left,y+52,'Top minus bottom',23,NAVY,500),
               label(right if phone else 419,y+53,f'+{split["ecart"]:.3f}',35,BLUE,600,'end')]
    x = left if phone else 536
    y += 84 if phone else 0
    summary += [label(x,y+52,'Without D04 and D05',23,NAVY,500),
                label(right,y+53,f'+{split["autres"]:.3f}',35,BLUE,600,'end')]
    lines.append(group('gap',summary))
    return lines


def render(groups, split, phone=False, still=False):
    w, h, left = (550,966,26) if phone else (1120,620,36)
    svg = [f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}" role="img">',
           '<title>Does the D04 and D05 pattern hold in 170 regions of the same 10x section?</title>',
           '<desc>Adding color improved 133 of 140 regions where it beat the ring alone, and 9 of 30 elsewhere. '
           'In a separate split-cell check the top quarter gained 0.107 AUC more than the bottom quarter.</desc>',
           '' if still else styles(),f'<rect width="{w}" height="{h}" rx="14" fill="{PAPER}"/>',
           '<g font-family="Helvetica Neue,Arial,sans-serif">',label(left,39,'10x   /   170 REGIONS',18,BLUE,700)]
    stages = [
        ('Two regions, opposite results', 'Compare color alone with the 20–60 µm ring.', 'Squares show the change from baseline.'),
        ('How often does color help?', 'Group regions by which clue wins alone.', 'Then count gains over the baseline.'),
        ('Where are the exceptions?', 'The pattern fits 154 of the 170 regions.', 'The other 16 are highlighted below.'),
        ('The trend holds on other cells', 'Use half the cells in each region to rank it.', 'Test on the other half, then swap roles.')]
    for step, (title, first, last) in enumerate(stages,1):
        if still and step!=2:
            continue
        header = [label(left,85,title,32 if phone else 35,serif=True)]
        if not still:
            header.append(label(w-left-120,39,f'{step} / 4',17,MUTED,600,'end'))
            for i in range(4):
                xx = w-left-99+i*26
                header.append(rule(xx,33,xx+21,BLUE if step==i+1 else RULE,5))
        if phone:
            header += [label(left,119,first,21,MUTED),label(left,147,last,21,MUTED)]
        else:
            header.append(label(left,124,first+' '+last,21,MUTED))
        svg.append(group(('next','s2','where','confirm')[step-1],header))
    svg.append(rule(left,164 if phone else 143,w-left))
    svg.extend(map_layers(groups,phone,still))
    svg.append(group('count',sorted_results(groups,phone)))
    if not still:
        svg += [group('s1',examples(groups,phone)),group('s3',exceptions(groups,phone)),group('s4',split_test(split,phone))]
    svg.append(rule(left,h-65,w-left))
    key = []
    for xx, outcome, text in zip(([39,216,392] if phone else [48,248,434]),[1,-1,0],['Gain','Loss','Tie']):
        key += [f'<g transform="translate({xx} {h-32})">{square(22,outcome,1)}</g>',
                label(xx+22,h-25,text,21,NAVY,500)]
    if not phone:
        key.append(label(w-left,h-25,'One square per 128 × 128 µm region',20,MUTED,400,'end'))
    if still:
        svg.extend(key)
    else:
        svg.append(group('legend',key))
        text = 'One section, 8,708 tumor cells.' if phone else 'Each region counts equally. The two halves come from the same tissue section.'
        svg.append(group('confirm',[label(left,h-25,text,21,MUTED)]))
    return '\n'.join(svg+['</g></svg>\n'])


def section_tours():
    groups, split, csv_text = evidence()
    figures = {'section'+('' if still else '-tour')+('-mobile' if phone else '')+'.svg':
               render(groups, split, phone, still) for phone in (False,True) for still in (False,True)}
    return figures, csv_text


if __name__ == '__main__':
    figures, csv_text = section_tours()
    for name, markup in figures.items():
        (ROOT / 'assets' / name).write_text(markup,encoding='utf-8')
    (ROOT / 'results/10x-color-vs-ring.csv').write_text(csv_text,encoding='utf-8')
