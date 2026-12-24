"""Generate the README comparison and tables from the four Verona guide sections."""
import base64
import csv
import io
import math
import struct
import zlib
from collections import Counter
from functools import lru_cache
from statistics import mean

from figure import ROOT, load
from pair_tour import NAVY, MUTED, RULE, BLUE, RUST, PAPER, SLATE, label, rule
from section_tour import group, sign, square, bar
from tissue import WIDTH, HEIGHT, _chunk, _footprint, cells, packed

PATIENTS = ('VR01', 'VR06', 'VR23', 'VR35')
TESTS = {'spatial':'within_patient', 'externe':'other_patients', 'lame':'other_slide'}
ALL = 'Pooled'


def number(x):
    return f'{x:+.3f}'.replace('-', '−')


def summarize(rows, split):
    groups = []
    for lead in [True, False]:
        group_rows = [r for r in rows if (r['rvb'] > r['couronne']) == lead]
        groups.append((sum(r['gain']>0 for r in group_rows), len(group_rows)))
    assert math.isclose(split['haut']-split['bas'], split['ecart'])
    assert split['valides'] == 400
    return dict(rows=rows, n=len(rows), groups=groups, split=split,
                counts=Counter(sign(r['gain']) for r in rows), gain=mean(r['gain'] for r in rows))


def evidence():
    results = packed('study')['analyses']
    published = load()
    tables = {}
    regions, summaries = io.StringIO(), io.StringIO()
    data = csv.writer(regions, lineterminator='\n')
    stats = csv.writer(summaries, lineterminator='\n')
    data.writerow(['patient','region','near','far'] + [mode+'_'+k for mode in TESTS.values()
        for k in ('ring_auc','color_auc','baseline_auc','with_color_auc','delta_auc',
                  'color_beats_ring','adding_color_helps','exception')])
    stats.writerow(['training','scope','regions','color_leads_gains','color_leads_total',
                    'ring_leads_or_ties_gains','ring_leads_or_ties_total','mean_gain',
                    'bottom_quarter_gain','top_quarter_gain','top_minus_bottom',
                    'positive_gap_directions','valid_directions','pooled_gap_excluding_patient'])
    by_id = {}
    for mode, name in TESTS.items():
        study = results[mode]
        cases = {}
        all_rows = []
        for p in PATIENTS:
            case = study['cas'][p]
            rows = case['zones']
            cases[p] = summarize(rows, case['croise']['avantage'])
            all_rows.extend(rows)
            scores = {r['region']:r for r in published[p]}
            assert len(scores) == len(rows)
            for r in rows:
                assert r['patient'] == p
                key = (p,r['zone'])
                row = scores[r['zone']]
                assert int(row['near']) == r['proches'] >= 5 and int(row['far']) == r['eloignees'] >= 5
                assert math.isclose(r['rvb']-r['couronne'], r['avantage'],abs_tol=1e-12)
                assert math.isclose(r['complet']-r['ref'], r['gain'],abs_tol=1e-12)
                if mode == 'spatial':
                    assert r['ref'] == row['auc_baseline'] and r['complet'] == row['auc_with_color']
                    assert key not in by_id
                    by_id[key] = [*key,r['proches'],r['eloignees']]
                a, b = int(r['avantage'] > 0), int(r['gain'] > 0)
                by_id[key].extend([r['couronne'],r['rvb'],r['ref'],r['complet'],r['gain'],a,b,int(a!=b)])
        cases[ALL] = summarize(all_rows, study['croise']['avantage'])
        assert sum(r['proches']+r['eloignees'] for r in all_rows)==3348
        assert sum(r['paires'] for r in all_rows)==18377
        assert [cases[p]['n'] for p in PATIENTS] == [29,71,4,44]
        for p,c in cases.items():
            s = c['split']
            excluded = study['sans'][p]['avantage']['ecart'] if p != ALL else ''
            stats.writerow([name,p,c['n'],*c['groups'][0],*c['groups'][1],c['gain'],s['bas'],s['haut'],
                            s['ecart'],round(s['positif']*s['valides']),s['valides'],excluded])
        tables[mode] = cases
    assert len(by_id) == 148 and all(len(r) == 28 for r in by_id.values())
    data.writerows(by_id[k] for k in sorted(by_id))
    assert [t[ALL]['groups'] for t in tables.values()] == [
        [(100,103),(14,45)], [(107,114),(5,34)], [(103,110),(6,38)]]
    assert [round(t[ALL]['split']['ecart'],3) for t in tables.values()] == [.173,.126,.116]
    assert tables['spatial'][ALL]['counts'] == {1:114,-1:29,0:5}
    assert [p for p in PATIENTS if tables['externe'][p]['split']['ecart']<0] == ['VR23']
    return tables, {'verona-regions.csv':regions.getvalue(), 'verona-splits.csv':summaries.getvalue()}


@lru_cache(maxsize=4)
def overview(patient):
    """Render the transcript hulls, then average 4 × 4 µm blocks at the same scale on all maps."""
    layer = cells(patient)
    rows = [bytearray(WIDTH) for _ in range(HEIGHT)]
    for x,y,poly in zip(layer['x'],layer['y'],layer['p']):
        if poly and len(poly) >= 6:
            xs = [x+v/2 for v in poly[0::2]]
            ys = [y+v/2 for v in poly[1::2]]
        else:
            xs = [x+5.5*math.cos(j*math.pi/6) for j in range(12)]
            ys = [y+5.5*math.sin(j*math.pi/6) for j in range(12)]
        _footprint(rows, xs, ys, b'\x01')
    packed_rows = []
    for y in range(0,HEIGHT,4):
        # Nine grayscale shades keep the four maps small enough to embed in each SVG.
        cover = list(map(sum,zip(*rows[y:y+4])))
        packed_rows.append(b'\0'+bytes((sum(cover[x:x+4])+1)//2 for x in range(0, WIDTH, 4)))
    palette = b''.join(bytes([26+i*16,37+i*16,51+i*16]) for i in range(9))
    png = (b'\x89PNG\r\n\x1a\n'+_chunk(b'IHDR',struct.pack('>IIBBBBB',WIDTH//4,HEIGHT//4,8,3,0,0,0))
           +_chunk(b'PLTE',palette)+_chunk(b'IDAT',zlib.compress(b''.join(packed_rows),7))+_chunk(b'IEND',b''))
    return base64.b64encode(png).decode('ascii')


def motion():
    frames = {
        'maps':'0%,21%,100%{opacity:1} 22%,99%{opacity:0}',
        'rates':'0%,22%,47%,100%{opacity:0} 23%,46%{opacity:1}',
        'quarters':'0%,47%,73%,100%{opacity:0} 48%,72%{opacity:1}',
        'transfer':'0%,73%,99%,100%{opacity:0} 74%,98%{opacity:1}',
        'first':'0%,20%,98%,100%{opacity:1} 21%,97%{opacity:0}',
        'second':'0%,21%,46%,100%{opacity:0} 22%,45%{opacity:1}',
        'third':'0%,46%,72%,100%{opacity:0} 47%,71%{opacity:1}',
        'fourth':'0%,72%,97%,100%{opacity:0} 73%,96%{opacity:1}',
        'wins':'0%,2%,100%{opacity:0} 6%,21%{opacity:1} 22%{opacity:0}',
        'rest':'0%,7%,100%{opacity:0} 10%,21%{opacity:1} 22%{opacity:0}',
        'scores':'0%,9%{opacity:0} 11%,97%{opacity:1} 98%,100%{opacity:0}',
        'a':'0%,24%{transform:scaleX(0)} 29%,100%{transform:scaleX(1)}',
        'b':'0%,29%{transform:scaleX(0)} 34%,100%{transform:scaleX(1)}',
        'span':'0%,51%{transform:scaleX(0)} 57%,100%{transform:scaleX(1)}',
        'high':'0%,54%{opacity:0} 57%,100%{opacity:1}',
        'gap':'0%,58%{opacity:0} 60%,100%{opacity:1}',
        'move':'0%,77%{transform:translateX(0)} 84%,100%{transform:translateX(var(--dx))}',
        'line':'0%,77%{transform:scaleX(0)} 84%,100%{transform:scaleX(1)}',
        'final':'0%,83%{opacity:0} 85%,100%{opacity:1}',
    }
    css = ['<style>.maps,.quarters,.transfer,.first,.third,.fourth{opacity:0}']
    css += ['@keyframes '+name+'{'+values+'}' for name,values in frames.items()]
    css.append('@media (prefers-reduced-motion:no-preference){')
    css += ['.'+name+'{animation:'+name+' 30s ease-in-out infinite}' for name in frames]
    return '\n'.join(css+['}', '</style>'])


def maps(cases, phone):
    parts = []
    for i, patient in enumerate(PATIENTS):
        case = cases[patient]
        unit = 14 if phone else 15
        x,y = (26+274*(i%2),220+355*(i//2)) if phone else (36+269*i,212)
        w,h = unit*16, unit*HEIGHT/128
        parts += [label(x,y-17,patient,26 if phone else 28,serif=True),
                  label(x+w,y-17,f'{case["n"]} regions',19,MUTED,500,'end'),
                  f'<image x="{x}" y="{y}" width="{w}" height="{h}" xmlns:xlink="http://www.w3.org/1999/xlink" '
                  f'xlink:href="data:image/png;base64,{overview(patient)}"/>']
        for r in case['rows']:
            code = r['zone']
            u = x+unit*(ord(code[0])-65+.5)
            v = y+unit*(int(code[1:])-.5)
            outcome = sign(r['gain'])
            glyph = square(19,outcome,'.90')
            parts.append(f'<g id="{patient}-{code}" class="{"wins" if outcome==1 else "rest"}" '
                         f'transform="translate({u} {v}) scale({unit/20})">{glyph}</g>')
        yy = y+h+(35 if phone else 46)
        parts.append(group('scores',[label(x,yy,f'{case["counts"][1]}/{case["n"]} gains',20,MUTED,500),
                                     label(x+w,yy,number(case['gain']),26,BLUE,600,'end')]))
    return parts


def rates(cases, phone):
    parts = []
    if phone:
        parts += [label(26,214,'Regions that improved',27,serif=True),
                  label(524,214,'Share',21,MUTED,500,'end')]
        for i,k in enumerate(cases):
            y = 266+123*i+(13 if k==ALL else 0)
            if k==ALL:
                parts.append(rule(26,y-36,524))
            parts.append(label(26,y,k,24,NAVY,650))
            for j,(count,n) in enumerate(cases[k]['groups']):
                yy = y+33+38*j
                tone = BLUE if not j else SLATE
                parts += [label(26,yy,['Color wins','Ring ≥ color'][j],20,MUTED),
                          bar(167,yy-15,166,count/n,tone,15,'ab'[j]),
                          label(424,yy,f'{count}/{n}',22,NAVY,500,'end'),
                          label(524,yy,f'{count/n:.0%}',23,tone,650,'end')]
    else:
        parts += [label(36,190,'Patient',21,MUTED,500),
                  label(210,190,'Color alone beats the ring',25,serif=True),
                  label(669,190,'Ring alone wins or ties',25,serif=True)]
        for i,k in enumerate(cases):
            y = 247+62*i+(19 if k==ALL else 0)
            if k==ALL:
                parts.append(rule(36,y-48,1084))
            parts.append(label(36,y,k,25,NAVY,600))
            for j,(count,n) in enumerate(cases[k]['groups']):
                x=210+459*j
                tone=BLUE if not j else SLATE
                parts += [bar(x,y-18,210,count/n,tone,19,'ab'[j]),
                          label(x+313,y,f'{count}/{n}',23,NAVY,500,'end'),
                          label(x+412,y,f'{count/n:.0%}',26,tone,650,'end')]
    return parts


def plot(tables, phone, transfer=False):
    """Use a shared, zero-referenced AUC scale for the two comparisons."""
    cases = tables['spatial']
    x0, x1 = (44,507) if phone else (212,699)
    def x(v):
        assert -.05 <= v <= .30
        return round(x0+(v+.05)/.35*(x1-x0),2)
    result = []
    top, bottom = (258,865) if phone else (241,535)
    for val in (0, .1, .2, .3):
        at = x(val)
        result += [f'<path d="M{at} {top}V{bottom}" stroke="{SLATE if val==0 else RULE}" '
                   f'stroke-width="{1.7 if val==0 else 1}" stroke-dasharray="{"0" if val==0 else "4 5"}"/>',
                   label(at,top-12,'0' if val==0 else f'+{val:.1f}',18,MUTED,500,'middle')]
    keys = ['Same patient', 'Other patients'] if transfer else ['Bottom quarter','Top quarter']
    if phone:
        keys = ['Same', 'Other'] if transfer else ['Bottom', 'Top']
        result += [label(26,202,'Patient',19,MUTED,500),label(524,202,'Shift' if transfer else 'Gap',20,NAVY,600,'end')]
    for i, t in enumerate(keys):
        xk = ([135,295] if phone else [220,480])[i]
        yk = 202 if phone else 181
        result += [f'<circle cx="{xk}" cy="{yk-7}" r="7" stroke="{BLUE if i else SLATE}" '
                   f'stroke-width="3" fill="{BLUE if i else PAPER}"/>',
                   label(xk+17,yk,t,21,NAVY,500)]
    if not phone:
        result += [label(36,229,'Patient',19,MUTED,500),label(178,229,'n',19,MUTED,500,'end'),
                   label(819,229,'Same' if transfer else 'Bottom',19,MUTED,600,'end'),
                   label(946,229,'Other' if transfer else 'Top',19,MUTED,600,'end'),
                   label(1084,229,'Gap' if not transfer else 'Shift',19,MUTED,600,'end')]
    for j,(k,c) in enumerate(cases.items()):
        s = c['split']
        lo, hi = ((s['ecart'], tables['externe'][k]['split']['ecart']) if transfer
                  else (s['bas'],s['haut']))
        tone = RUST if hi < 0 else BLUE
        y = (335+119*j if phone else 267+58*j)+(18 if k==ALL else 0)
        if k==ALL:
            result.append(rule(26 if phone else 36,y-(105 if phone else 50),524 if phone else 1084,RULE,1.6))
        if phone:
            result.append(f'<rect x="26" y="{y-72}" width="498" height="43" fill="{PAPER}"/>')
            result += [label(26,y-43,k,23,NAVY,600),
                       label(208,y-43,number(lo),22,MUTED,500,'end'),
                       group('final' if transfer else 'high',[label(358,y-43,number(hi),23,tone,600,'end')]),
                       group('final' if transfer else 'gap',[label(524,y-43,number(hi-lo),22,NAVY,600,'end')])]
        else:
            result += [label(36,y+8,k,23,NAVY,600),label(178,y+8,c['n'],20,MUTED,500,'end'),
                       label(819,y+8,number(lo),22,MUTED,500,'end'),
                       group('final' if transfer else 'high',[label(946,y+8,number(hi),23,tone,600,'end')]),
                       group('final' if transfer else 'gap',[label(1084,y+8,number(hi-lo),23,NAVY,600,'end')])]
        delta = round(x(hi)-x(lo),2)
        result += [f'<g transform="translate({x(lo)} {y})">',
                   f'<path class="{"line" if transfer else "span"}" d="M0 0h{delta}" stroke="{tone}" stroke-width="4"/>',
                   f'<circle r="7.5" fill="{PAPER}" stroke="{SLATE}" stroke-width="3.5"/>']
        if transfer:
            result.append(f'<g class="move" style="--dx:{delta}px"><circle r="8" fill="{tone}"/></g>')
        else:
            result.append(f'<circle cx="{delta}" r="8" class="high" fill="{tone}"/>')
        result.append('</g>')
    return result


def render(tables, phone, still):
    w,h,left = (550,970,26) if phone else (1120,620,36)
    cases = tables['spatial']
    svg = [f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}" role="img">',
           '<title>Does Laminar color help across four Verona patients?</title>',
           '<desc>When color alone beat the ring, the baseline improved in 100 of 103 regions. '
           'It improved in 14 of 45 elsewhere. VR01, VR06 and VR35 retained a positive gap on held-out '
           'patients. VR23 had just four eligible regions and its gap changed sign.</desc>',
           '' if still else motion(),f'<rect width="{w}" height="{h}" rx="14" fill="{PAPER}"/>',
           '<g font-family="Helvetica Neue,Arial,sans-serif">',label(left,39,'VERONA   /   148 REGIONS',17,BLUE,700)]
    stages = [
        ('Four patients, four sections', 'Squares show the change from baseline.', 'Below each map, read the mean AUC gain.'),
        ('When does color help?', 'Which clue ranks cells better on its own?', 'Bars show the share improved by color.'),
        ('Test on different cells', 'Rank regions by color’s lead on half the cells.', 'Compare AUC gains on the other half.'),
        ('Train on the other patients', 'Compare the AUC gap between quarters.', 'Train on the same patient or the other three.')]
    for step, (title, first, last) in enumerate(stages,1):
        if still and step!=2:
            continue
        header = [label(left,85,title,33 if phone else 35,serif=True)]
        if not still:
            header.append(label(w-left-120,39,f'{step} / 4',17,MUTED,600,'end'))
            for i in range(4):
                xx = w-left-99+i*26
                header.append(rule(xx,33,xx+21,BLUE if step==i+1 else RULE,5))
        if phone:
            header += [label(left,119,first,21,MUTED),label(left,147,last,21,MUTED)]
        else:
            header.append(label(left,124,first+' '+last,21,MUTED))
        svg.append(group(('first','second','third','fourth')[step-1],header))
    svg.append(rule(left,164 if phone else 143,w-left))
    svg.append(rule(left,h-65,w-left))
    if not still:
        svg.append(group('maps',maps(cases,phone)))
        legend = []
        for i,(v,name) in enumerate([(1,'gains'),(-1,'losses'),(0,'ties')]):
            xx = ([39,235,414] if phone else [48,279,502])[i]
            legend += [f'<g transform="translate({xx} {h-32})">{square(22,v,1)}</g>',
                       label(xx+22,h-25,f'{cases[ALL]["counts"][v]} {name}',21,NAVY,500)]
        if not phone:
            legend.append(label(w-left,h-25,'Gray tissue was not scored',20,MUTED,400,'end'))
        svg.append(group('first',legend))
        svg.append(group('quarters',plot(tables,phone)))
        svg.append(group('transfer',plot(tables,phone,True)))
        for cls,caption in [('third', '200 splits. Gap = top quarter − bottom quarter.' if phone else
                             'Gap = mean gain in the top quarter minus the bottom quarter, averaged over 200 splits.'),
                            ('fourth','VR23 has four regions. Its gap changes sign.' if phone else
                             'The gap stays positive for VR01, VR06 and VR35. VR23 changes sign and has only four regions.')]:
            svg.append(group(cls,[label(left,h-25,caption,21,MUTED)]))
    svg.append(group('rates',rates(cases,phone)))
    note = ('Original 10x section     95% vs 30%' if phone else
            'The same comparison on the original 10x section gave 95% versus 30%.')
    svg.append(group('second',[label(left,h-25,note,21,MUTED,500)]))
    return '\n'.join(svg+['</g></svg>\n'])


def verona_tours():
    tables, csvs = evidence()
    figures = {'verona'+('' if still else '-tour')+('-mobile' if phone else '')+'.svg':
               render(tables,phone,still) for phone in (False,True) for still in (False,True)}
    return figures,csvs


if __name__ == '__main__':
    figures,csvs = verona_tours()
    for folder,files in [('results',csvs),('assets',figures)]:
        for name,markup in files.items():
            (ROOT / folder / name).write_text(markup,encoding='utf-8')
