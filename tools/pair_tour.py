"""Explain the D04/D05 contrast with the guide's regional tests and paired ranks."""
from collections import Counter
import json
from math import isclose
from statistics import mean

from figure import ROOT
from tissue import cells, region_map

NAVY, MUTED, RULE = '#142944', '#4b5e75', '#ccd6e0'
BLUE, RUST, PURPLE = '#2266a9', '#b8491f', '#795290'
GOLD, PAPER, SLATE = '#d88928', '#f7f9fa', '#627c98'
CODES = ('D04', 'D05')


def evidence():
    page = (ROOT / 'docs/guide/10x-en.txt').read_text(encoding='utf-8')
    start = page.index(' const R={"types"') + len(' const R=')
    data = json.JSONDecoder().raw_decode(page[start:])[0]
    diagnostics = {r['zone']: r for r in data['diagnostic15C']['zones']}
    ordering = json.loads((ROOT / 'results/d04-d05-ranks.json').read_text(encoding='utf-8'))
    sample, regions = cells('10x'), region_map()
    results = {}
    for code in CODES:
        row = next(r for r in regions['rows'] if r['zone'] == code)
        details = regions['detail'][regions['rows'].index(row)]
        diagnostic = diagnostics[code]
        baseline = ordering[code]['baseline']
        augmented = ordering[code]['with_color']
        assert sorted(baseline) == sorted(augmented) == list(range(1, len(details)+1))
        # Rows and columns keep the same order as the model changes.
        near = sorted((i for i, t in enumerate(details) if t[1] >= 0), key=baseline.__getitem__)
        far = sorted((i for i, t in enumerate(details) if t[1] < 0), key=baseline.__getitem__)
        assert (len(near), len(far)) == (row['proches'], row['eloignees'])
        results_by_pair = {}
        balances = Counter()
        correct = 0
        for y, a in enumerate(near):
            for x, b in enumerate(far):
                before = int(baseline[a] > baseline[b])
                after = int(augmented[a] > augmented[b])
                correct += before
                results_by_pair[x, y] = after - before
                balances[a] += after - before
                balances[b] += after - before
        counts = Counter(results_by_pair.values())
        assert all(balances[i] == detail[2] for i, detail in enumerate(details))
        total = len(results_by_pair)
        assert [total, correct, counts[1], counts[-1]] == diagnostic['groupes']['toutes'][:4]
        assert counts[1] == row['corrigees'] and counts[-1] == row['degradees']
        assert isclose(correct/total, row['auc_ref'])
        assert isclose((correct+counts[1]-counts[-1])/total, row['auc_avec_couleur'])
        assert isclose(diagnostic['gain'], row['delta_auc'])
        # Include the entire ring around boundary cells, even outside the 128 µm square.
        cloud = [(x,y,sample['lk'][k] == 'Fibroblasts')
                 for x,y,k in zip(sample['x'],sample['y'],sample['li'])
                 if row['x_um']-60 <= x <= row['x_um']+188 and row['y_um']-60 <= y <= row['y_um']+188]
        def share(i):
            idx = details[i][0]
            x,y = sample['x'][idx],sample['y'][idx]
            return mean(fib for u,v,fib in cloud if 400 < (u-x)**2+(v-y)**2 <= 3600)
        for group, key in [(near,'proches_fib'),(far,'loin_fib')]:
            assert isclose(mean(share(i) for i in group), diagnostic[key])
        results[code] = (row, details, diagnostic, results_by_pair)
    return sample, results


def motion():
    # A single clock keeps overlays, captions and the two tissue patches synchronized.
    effects = {
        's1': '0%,21%,100%{opacity:1} 22%,99%{opacity:0}',
        's2': '0%,22%,44%,100%{opacity:0} 23%,43%{opacity:1}',
        's3': '0%,44%,70%,100%{opacity:0} 45%,69%{opacity:1}',
        's4': '0%,70%,99%,100%{opacity:0} 71%,98%{opacity:1}',
        'halo': '0%,2%,26%,100%{opacity:0;transform:scale(.34)} 7%,22%{opacity:1;transform:scale(1)}',
        'shares': '0%,3%,26%,100%{transform:scaleX(0)} 9%,22%{transform:scaleX(1)}',
        'clue': '0%,25%{transform:scaleX(0)} 31%,100%{transform:scaleX(1)}',
        'add': '0%,49%{opacity:0} 52%,100%{opacity:1}',
        'refit': '0%,55%{opacity:0} 58%,100%{opacity:1}',
        'fixed': '0%,73%{opacity:0} 76%,100%{opacity:1}',
        'broken': '0%,77%{opacity:0} 80%,100%{opacity:1}',
        'net': '0%,81%{opacity:0} 84%,100%{opacity:1}',
    }
    css = ['<style>.s1,.s2,.s3{opacity:0}']
    css += ['@keyframes '+name+'{'+values+'}' for name,values in effects.items()]
    css.append('@media (prefers-reduced-motion:no-preference){')
    css += ['.'+name+'{animation:'+name+' 24s ease-in-out infinite}' for name in effects]
    return '\n'.join(css+['}', '</style>'])


def label(x, y, value, size=20, color=NAVY, weight=400, align='start', serif=False):
    family = ' font-family="Georgia,serif"' if serif else ''
    return (f'<text x="{x}" y="{y}" text-anchor="{align}" font-size="{size}" fill="{color}"'
            f' font-weight="{weight}"{family}>{value}</text>')


def rule(x, y, end, color=RULE, width=1):
    return f'<path d="M{x} {y}H{end}" stroke="{color}" stroke-width="{width}"/>'


def version(svg, step, body):
    svg.append(f'<g class="s{step}">'+'\n'.join(body)+'</g>')


def maps(sample, row, details):
    """The two maps use the same physical extent, positions and polygon boundaries."""
    k = 232/128
    clip = 'clip-'+row['zone']
    x0, y0 = row['x_um'], row['y_um']
    near = {a: b >= 0 for a,b,_ in details}
    origin = min((a for a in near if near[a]),
                 key=lambda i: (sample['x'][i]-x0-64)**2+(sample['y'][i]-y0-64)**2)
    def xy(i):
        return (sample['x'][i]-x0)*k, (sample['y'][i]-y0)*k
    basic = [f'<rect width="232" height="232" fill="#e1e7ec"/>']
    field = ['<rect width="232" height="232" fill="#111a28"/>']
    for i, poly in enumerate(sample['p']):
        x,y = xy(i)
        if not (-48 < x < 280 and -48 < y < 280):
            continue
        category = sample['lk'][sample['li'][i]]
        fill = BLUE if near.get(i) else GOLD if i in near else PURPLE if category == 'Fibroblasts' else '#c6d1de'
        if poly:
            coords = ' '.join(f'{x+u*k/2:.2f},{y+v*k/2:.2f}' for u,v in zip(poly[::2],poly[1::2]))
            shape = f'<path d="M{coords}z"'
        else:
            shape = f'<circle cx="{x:.2f}" cy="{y:.2f}" r="8"'
        basic.append(shape+f' fill="{fill}" stroke="#f8fafc" stroke-width="1"/>')
        field.append(shape+f' fill="#{sample["c"][i]}" stroke="#0f1825" stroke-width="1"/>')
    # A single example ring shows the geometry. The adjacent bars summarize all cells.
    x,y = xy(origin)
    basic += [f'<g transform="translate({x:.2f} {y:.2f})"><g class="halo">']
    for radius in (20,60):
        for stroke, width in [('#fff',4.2),('#172c44',2)]:
            dash = ' stroke-dasharray="6 4"' if radius == 60 else ''
            basic.append(f'<circle r="{k*radius:g}" fill="none" stroke="{stroke}" stroke-width="{width}"{dash}/>')
    basic.append('</g><circle r="5.6" fill="#fff" stroke="#112239" stroke-width="2.6"/></g>')
    for i,close in near.items():
        x,y = xy(i)
        bg, rim = ('white', NAVY) if close else (NAVY, 'white')
        field.append(f'<circle cx="{x:.2f}" cy="{y:.2f}" r="3.5" stroke="{rim}" fill="{bg}" stroke-width="1.5"/>')
    return [f'<clipPath id="{clip}"><rect width="232" height="232" rx="4"/></clipPath>']+[
        f'<g clip-path="url(#{clip})" stroke-linejoin="round">'+''.join(items)+'</g>' for items in (basic,field)]


def bars(items, with_color=False):
    result = []
    for i,(name, value, tone) in enumerate(items):
        y = 55 + 90*i
        shown = f'{value:.3f}' if with_color else f'{value:.1%}'
        length = (value-.5)*480 if with_color else value*1200
        result += [label(257,y,name,20,MUTED,500),label(497,y,shown,24,NAVY,600,'end'),
                   f'<g transform="translate(257 {y+15})"><rect width="240" height="13" fill="#e2e8ef"/>',
                   f'<rect class="{"clue" if with_color else "shares"}" width="{length:.2f}" height="13" fill="{tone}"/></g>']
    result += [label(257,213,'0.5' if with_color else '0%',17,MUTED),
               label(497,213,'1.0' if with_color else '20%',17,MUTED,400,'end')]
    return result


def refit_plot(d, code):
    result = []
    previous = None
    for i,(name,key,cls) in enumerate([('Baseline','ref',''),('Add color','somme_fixe','add'),('Refit model','complet','refit')]):
        v = d[key]
        y = 39+i*74
        color = SLATE if i==0 else (RUST if code=='D04' else BLUE)
        end = 172+444*(v-.5)
        result.append(f'<g class="{cls}">')
        if previous is not None:
            result.append(f'<path d="M{previous:.2f} {y-64}L{end:.2f} {y-10}" fill="none" stroke="{color}" stroke-width="2.1" stroke-dasharray="4 4"/>')
        previous = end
        result += [label(0,y+7,name,21,NAVY,500),
                   rule(172,y,394,'#e1e7ee',13),rule(172,y,round(end,2),color,13),
                   f'<circle cx="{end:.2f}" cy="{y}" r="8.5" stroke="{PAPER}" stroke-width="2" fill="{color}"/>',
                   label(497,y+8,f'{v:.3f}',25,color,600,'end'),'</g>']
    for x,v in [(172,'0.50'),(283,'0.75'),(394,'1.00')]:
        result.append(label(x,229,v,17,MUTED,400,'middle'))
    result += ['<g class="refit">',label(0,272,'Most of the drop comes from refitting.' if code=='D04' else 'Most of the gain comes from color.',22,NAVY,500),'</g>']
    return result


def matrix(row, pairs):
    counts = Counter(pairs.values())
    result = []
    for key, color, css in [(None,'#d7e0e9',''), (1,BLUE,'fixed'),(-1,RUST,'broken')]:
        squares = ''.join(f'M{x*10} {y*10}h8.5v8.5h-8.5z' for (x,y),change in pairs.items()
                          if key is None or key==change)
        result.append(f'<path class="{css}" fill="{color}" d="{squares}"/>')
    for i,(title,key,tone,css) in enumerate([('Pairs corrected',1,BLUE,'fixed'),('New errors',-1,RUST,'broken')]):
        y=42+57*i
        result += [f'<g class="{css}">',label(250,y,title,20,NAVY,500),
                   label(497,y+2,counts[key],31,tone,600,'end'),'</g>']
    difference = counts[1]-counts[-1]
    result += [rule(250,123,497),'<g class="net">',
               label(250,158,'NET CHANGE',16,MUTED,600),
               label(250,204,f'{difference:+d}'.replace('-','−')+f' of {len(pairs)}',36,BLUE if difference>0 else RUST,400,serif=True),
               label(0,273,f'AUC  {row["auc_ref"]:.3f} → {row["auc_avec_couleur"]:.3f}',26,NAVY,500),
               label(497,273,f'{row["delta_auc"]:+.3f}'.replace('-','−'),30,BLUE if difference>0 else RUST,600,'end'),'</g>']
    return result


def render(mobile, panels):
    w, h = (550, 995) if mobile else (1120, 596)
    left = 26 if mobile else 36
    svg = [f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}" role="img">',
           '<title>Why does Laminar color help in D05 and hurt in D04?</title>',
           '<desc>The outer ring ranks cells well in D04. In D05, color is a stronger clue. After refitting, 34 fewer pairs are correct in D04 and 166 more in D05.</desc>',
           motion(),f'<rect width="{w}" height="{h}" rx="14" fill="{PAPER}"/>',
           '<g font-family="Helvetica Neue,Arial,sans-serif">',
           label(left, 40, '10x   /   ADJACENT REGIONS', 17, BLUE, 700)]
    stages = [
        ('The surrounding cells', 'Average share of fibroblasts 20–60 µm', 'from each near or far tumor cell.'),
        ('Which clue works better?', 'Test the ring and Laminar color separately.', 'Higher AUC means better ranking.'),
        ('Add color, then refit', 'First add color with other weights fixed.', 'Then let the model adjust all weights.'),
        ('Which rankings change?', 'Each square pairs one near and one far cell.', 'A correct ranking puts the near cell first.')]
    for step,(title,line1,line2) in enumerate(stages,1):
        content = [label(w-left-120,40,f'{step} / 4',17,MUTED,600,'end')]
        for i in range(4):
            px = w-left-99+i*26
            content.append(rule(px,34,px+21,BLUE if step==i+1 else '#ccd7e4',5))
        content.append(label(left,87,title,32 if mobile else 34,serif=True))
        if mobile:
            content += [label(left,123,line1,21,MUTED),label(left,152,line2,21,MUTED)]
        else:
            content.append(label(left,125,line1+' '+line2,21,MUTED))
        version(svg,step,content)
    svg.append(rule(left,174 if mobile else 150,w-left))
    svg.append(rule(left,544,w-left) if mobile else '<path d="M560 172V514" stroke="#cbd5df"/>')
    for index,(code, content) in enumerate(panels.items()):
        x,y = (left,196+index*373) if mobile else (left+index*552,171)
        svg += [f'<g transform="translate({x} {y})">',content,'</g>']
    svg.append(rule(left,h-66,w-left))
    yy=h-27
    for stage, keys in [(1,[('Near',BLUE),('Far',GOLD),('Fibroblast',PURPLE)]),
                        (2,[('Near','#fff'),('Far',NAVY),('Fill = Laminar color',None)]),
                        (4,[('Corrected',BLUE),('New error',RUST),('Unchanged','#d7e0e9')])]:
        group=[]
        xs=([27,185,354] if stage!=2 else [27,130,234]) if mobile else [42,282,541]
        for x,(title,color) in zip(xs,keys):
            if color:
                stroke = NAVY if color=='#fff' else color
                group.append(f'<circle cx="{x+7}" cy="{yy-7}" r="7" stroke="{stroke}" stroke-width="1.6" fill="{color}"/>')
            group.append(label(x+23,yy,title,20,NAVY,500))
        version(svg,stage,group)
    version(svg,3,[label(left,yy,'AUC of 0.5 means chance. Higher is better.',20,NAVY,500)])
    return '\n'.join(svg+['</g></svg>',''])


def pair_tours():
    sample, results = evidence()
    panels = {}
    for code,(row, details, d, pairs) in results.items():
        clip, outline, field = maps(sample,row,details)
        panel = [clip,label(0,29,code,33,NAVY,serif=True),
                 label(497,28,f'{row["proches"]} near   /   {row["eloignees"]} far',21,MUTED,500,'end'),
                 '<g transform="translate(0 53)">']
        version(panel,1,[outline]+bars([('Near cells',d['proches_fib'],BLUE),('Far cells',d['loin_fib'],GOLD)])+
                [label(0,272,'More fibroblasts around near cells.' if code=='D04' else 'Slightly more around far cells.',22,NAVY,500)])
        version(panel,2,[field]+bars([('Ring AUC',d['couronne'],SLATE),('Color AUC',d['rvb'],BLUE)],True)+
                [label(0,272,'The ring is the stronger clue.' if code=='D04' else 'Color separates near and far cells better.',22,NAVY,500)])
        version(panel,3,refit_plot(d,code))
        version(panel,4,matrix(row,pairs))
        panels[code]='\n'.join(panel+['</g>'])
    return {f'neighbors-tour{suffix}.svg':render(narrow,panels)
            for narrow,suffix in [(False,''),(True,'-mobile')]}


if __name__ == '__main__':
    for name, markup in pair_tours().items():
        (ROOT / 'assets' / name).write_text(markup,encoding='utf-8')
