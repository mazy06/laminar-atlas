"""Draw the VR23 diagnostic without scripting in the displayed SVG."""
import csv
from math import comb, isclose
from statistics import mean

from figure import ROOT
from pair_tour import NAVY, MUTED, RULE, BLUE, RUST, PAPER, SLATE, label, rule
from section_tour import group, sign, square, bar
from tissue import packed, HEIGHT
from verona_tour import overview, number
from vr23_context import PATIENTS

GOLD = '#f8b846'
OTHERS = ('VR01','VR06','VR35')


def rows(name):
    with (ROOT/'results'/(name+'.csv')).open(encoding='utf-8') as file:
        return list(csv.DictReader(file))


def evidence():
    data = packed('study')
    audit = data['audit']
    tiles = audit['tiles']['spatial']['VR23']
    original = {k:v['transfer'] for k,v in tiles.items() if 'transfer' in v}
    assert sorted(original)==['C03','J11','K11','M12'] and len(tiles)==147
    assert sum(a+b for _,a,b in original.values())==64
    summary = audit['results']
    assert summary['fixed_spatial']['VR23']['n']==0
    rates = {}
    counts = rows('vr23-four-regions')
    assert len(counts)==36
    for r in counts:
        p = r['patient']
        if r['subset']=='all':
            assert int(r['quartets'])==comb(summary['transfer_spatial'][p]['n'],4)
        fraction = int(r['at_or_below_VR23'])/int(r['quartets'])
        assert isclose(fraction,float(r['fraction_at_or_below_VR23']))
        if r['subset']=='all' and r['training']=='other_patients':
            rates[p,r['metric']]=fraction
    assert [round(100*rates[p,'quarter_gap'],1) for p in OTHERS]==[15.3,31.2,12.2]
    assert [round(100*rates[p,'mean_gain'],1) for p in OTHERS]==[1.9,5.8,.2]
    matrix = {(r['tumor_rule'],r['fibroblast_rule']):int(r['scored']) for r in rows('verona-eligibility')
              if r['patient']=='VR23'}
    assert list(matrix.values())==[4,1,128,147]
    qc = audit['qc']['VR23']
    assert qc['tumor']==[458,6068,424,6102]
    tissue = rows('verona-composition')
    assert [r['patient'] for r in tissue]==list(PATIENTS)
    t = {r['patient']:(int(r['transferred_T_cells'])/int(r['cells']),
                       int(r['profile_cytotoxic_T'])/int(r['cells'])) for r in tissue}
    all_gain = mean(a['graph'][0] for a in tiles.values())
    same = mean(tiles[k]['graph'][0] for k in original)
    added = mean(v['graph'][0] for k,v in tiles.items() if k not in original)
    assert isclose(all_gain,summary['graph_spatial']['VR23']['gain'])
    assert isclose(same,summary['matched_graph_spatial']['VR23']['gain'])
    assert [round(x,3)for x in (same,added,all_gain)]==[-.030,.100,.096]
    return tiles,original,rates,t,(same,added,all_gain),summary['transfer_externe']['VR23']


def motion():
    frames = {
        's1':'0%,16%,100%{opacity:1} 17%,99%{opacity:0}',
        's2':'0%,17%,38%,100%{opacity:0} 18%,37%{opacity:1}',
        's3':'0%,38%,58%,100%{opacity:0} 39%,57%{opacity:1}',
        's4':'0%,58%,78%,100%{opacity:0} 59%,77%{opacity:1}',
        's5':'0%,78%,99%,100%{opacity:0} 79%,98%{opacity:1}',
        'tissue':'0%,16%,39%,77%,100%{opacity:1} 17%,38%,78%,99%{opacity:0}',
        'original':'0%,1%,100%{opacity:.5} 4%,16%{opacity:1} 17%,99%{opacity:0}',
        'extras':'0%,42%,78%,100%{opacity:0} 48%,77%{opacity:1}',
        'halo':'0%,38%,78%,100%{opacity:0} 39%,77%{opacity:1}',
        'gap':'0%,20%{transform:scaleX(0)} 25%,100%{transform:scaleX(1)}',
        'average':'0%,26%{transform:scaleX(0)} 31%,100%{transform:scaleX(1)}',
        'switch':'0%,42%{opacity:0} 45%,100%{opacity:1}',
        'both':'0%,46%{opacity:0} 49%,100%{opacity:1}',
        'more':'0%,62%{opacity:0} 65%,100%{opacity:1}',
        'all':'0%,66%{opacity:0} 69%,100%{opacity:1}',
        'immune':'0%,80%{transform:scaleX(0)} 85%,100%{transform:scaleX(1)}',
        'immune2':'0%,84%{transform:scaleX(0)} 89%,100%{transform:scaleX(1)}',
    }
    css = ['<style>.s1,.s2,.s3,.s5,.original{opacity:0}']
    css += ['@keyframes '+name+'{'+values+'}' for name,values in frames.items()]
    css.append('@media (prefers-reduced-motion:no-preference){')
    css += ['.'+name+'{animation:'+name+' 36s ease-in-out infinite}' for name in frames]
    css.append('.heading{animation-delay:-.36s}')
    return '\n'.join(css+['}', '</style>'])


def tissue(tiles, original, phone, still):
    unit, x, y = (22,99,187) if phone else (22,63,163)
    bg = [f'<image x="{x}" y="{y}" width="{16*unit}" height="{unit*HEIGHT/128}" '
          f'xmlns:xlink="http://www.w3.org/1999/xlink" xlink:href="data:image/png;base64,{overview("VR23")}"/>']
    extra, pins, rings = [],[],[]
    for code in tiles:
        u,v = x+(ord(code[0])-65+.5)*unit, y+(int(code[1:])-.5)*unit
        if code not in original:
            extra.append(f'<rect id="added-{code}" x="{u-10}" y="{v-10}" width="20" height="20" '
                         f'rx="2" fill="#569bda" fill-opacity=".72" stroke="#abd6fc" stroke-width=".8"/>')
            continue
        rings.append(f'<rect id="same-{code}" x="{u-11}" y="{v-11}" width="22" height="22" rx="2" '
                     f'fill="{GOLD}" stroke="#fff" stroke-width="2.4"/>')
        if not still:
            dx,dy = {'C03':(65,-16),'J11':(-71,19),'K11':(32,-52),'M12':(18,53)}[code]
            pins += [f'<path d="M{u} {v}l{dx} {dy}" stroke="white" stroke-width="2"/>',
                     f'<g transform="translate({u} {v})">{square(20,sign(original[code][0]),1)}</g>',
                     f'<rect x="{u+dx-28}" y="{v+dy-15}" width="56" height="30" fill="{NAVY}" stroke="white" rx="4"/>',
                     label(u+dx,v+dy+6,code,19,'white',600,'middle')]
    return [group('tissue',bg),group('extras',extra),group('halo',rings),group('original',pins)]


def initial(original, phone):
    x,end,y,step = (26,524,610,47) if phone else (481,1084,192,60)
    content = [label(x,y,'Region',21,MUTED,500),label(end-266,y,'Near',21,MUTED,500,'end'),
               label(end-147,y,'Far',21,MUTED,500,'end'),label(end,y,'Δ AUC',21,MUTED,500,'end')]
    for j,(code,(gain,near,far)) in enumerate(sorted(original.items())):
        yy=y+(j+1)*step
        content += [label(x,yy,code,24,NAVY,600), label(end-266,yy,near,23,NAVY,500,'end'),
                    label(end-147,yy,far,23,NAVY,500,'end'),
                    label(end,yy,number(gain),25,BLUE if gain>0 else RUST,600,'end')]
    y+=step*4
    content += [rule(x,y+24,end),label(x,y+69,'Mean gain across four regions',23,NAVY,500),
                label(end,y+69,number(mean(r[0] for r in original.values())),29,NAVY,600,'end')]
    return content


def two_columns(data, phone, immune=False):
    # Shared zero and maximum within a scene. Percentages describe distinct denominators.
    labels = ('T cells · transfer','Cytotoxic T · profiles') if immune else ('Quarter gap','Mean gain')
    scale = .13 if immune else .35
    keys = PATIENTS if immune else OTHERS
    body = []
    if not phone:
        body += [label(36,199,'Patient',21,MUTED,500)]
        for j,t in enumerate(labels):
            body.append(label(213+445*j,199,t,26,serif=True))
        if not immune:
            body.extend([label(213,234,'At or below −0.022',21,MUTED),label(658,234,'At or below −0.019',21,MUTED)])
    for i,p in enumerate(keys):
        if phone:
            y = (214+161*i) if immune else 236+202*i
            body.append(label(26,y,p,26,NAVY,600))
        else:
            y = (265+66*i) if immune else (300+78*i)
            body.append(label(36,y,p,26,NAVY,600))
        for j in (0,1):
            v = data[p][j] if immune else data[p,('quarter_gap','mean_gain')[j]]
            color = (BLUE if p=='VR23' else SLATE) if immune else (BLUE if j==0 else SLATE)
            css = ('immune','immune2')[j] if immune else ('gap','average')[j]
            if phone:
                yy = y+(43 if immune else 53)+j*(47 if immune else 55)
                if immune:
                    lab = ('T cells','Cytotoxic T')[j]
                else:
                    lab = ('Gap ≤ −0.022','Gain ≤ −0.019')[j]
                body.append(label(26,yy,lab,21,MUTED))
                x,w,end = 188,228,524
            else:
                x,w,yy = 213+445*j,300,y
                end=x+409
            body += [bar(x,yy-18,w,v/scale,color,19,css),label(end,yy,f'{v:.1%}',25,color,600,'end')]
    if not immune:
        body.append(label(26 if phone else 36,856 if phone else 521,
                          'All four-region sets. Scale from 0 to 35%.',21,MUTED))
    elif phone:
        body.append(label(26,863,'Transfer vs. profiles. Scale from 0 to 13%.',21,MUTED))
    else:
        body.append(label(36,525,'Scale from 0 to 13% of all cells in each window. These labels cover different T-cell populations.',20,MUTED))
    return body


def relabel(phone):
    x,y,end = (26,616,524) if phone else (480,202,1084)
    result = [label(x,y,'Tumor labels',21,MUTED,500),label(end-128,y,'Fibroblasts',21,MUTED,500,'end'),
              label(end,y,'Regions',21,MUTED,500,'end')]
    for j,(tum,fib,n,css) in enumerate([('Transfer','Transfer',4,''),('Profiles','Transfer',128,'switch'),('Profiles','Profiles',147,'both')]):
        yy=y+(j+1)*(58 if phone else 69)
        result.append(group(css,[label(x,yy,tum,24,NAVY,500),label(end-128,yy,fib,24,NAVY,500,'end'),
                                 label(end,yy,str(n),29,BLUE if j else NAVY,600,'end')]))
    y+=206 if phone else 251
    result += [rule(x,y,end),group('both',[label(x,y+46,'Tumor-labeled cells',23,NAVY,500),
                                          label(end,y+46,'458 → 6,068',27,BLUE,600,'end')])]
    return result


def same_places(gains,phone):
    x,y,end = (26,620,524) if phone else (474,203,1084)
    content = []
    for i,(name,change,css) in enumerate(zip(['Same 4 locations','143 added locations','All 147 regions'],gains,['','more','all'])):
        yy=y+i*(101 if phone else 119)
        tone = BLUE if change>0 else RUST
        left = x+119
        if i==2:
            content.append(rule(x,yy-41,end))
        key = ''
        if i!=2:
            key=f'<rect x="{x}" y="{yy-18}" width="18" height="18" fill="{GOLD if i==0 else "#569bda"}" rx="2"/>'
        width = (end-left-10)*abs(change)/.126
        content.append(group(css,[key,label(x+29 if i<2 else x,yy,name,24,NAVY,500),
                                  label(end,yy,number(change),29,tone,600,'end'),
                                  rule(x,yy+28,end,FILL,12),rule(left,yy+28,left+width*sign(change),tone,12),
                                  f'<path d="M{left} {yy+14}v28" stroke="{NAVY}" stroke-width="2"/>']))
    return content


FILL = '#e4eaf0'


def render(e,phone,still):
    tiles,old,rates,t,gains,held = e
    assert round(held['gain'],3)==-.019 and round(held['contrast']['avantage']['ecart'],3)==-.022
    w,h,left = (550,970,26) if phone else (1120,620,36)
    svg = [f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}" role="img">',
           '<title>Why does VR23 stand out?</title><desc>Four regions pass under transferred labels. '
           'With RNA cluster profiles, the same four locations average −0.030 AUC and 143 additional locations '
           'average +0.100. The eligible cells change. These results cannot establish a biological cause.</desc>',
           '' if still else motion(),f'<rect width="{w}" height="{h}" rx="14" fill="{PAPER}"/>',
           '<g font-family="Helvetica Neue,Arial,sans-serif">',label(left,39,'VERONA   /   VR23',18,BLUE,700)]
    stages = [
        ('Only four regions qualify','Each needs at least five near and five far','tumor cells under the original labels.'),
        ('Could four regions explain it?', 'Train on the other patients. How often do','sets of four score as low as VR23?'),
        ('Change the cell labels', 'Keep the tissue and distances fixed.', 'Switch tumor labels, then fibroblast labels.'),
        ('Where does the gain appear?', 'Hold out tissue strips with profile labels.', 'Compare mean AUC gains by location.'),
        ('Could T cells play a role?', 'VR23 has the highest T-cell share under','both RNA-based definitions.')]
    foot = [
        ('64 cells. Two gains and two losses.', '64 tumor-labeled cells. Two regions improved and two declined.'),
        ('Sets overlap. These are descriptive rates.', 'Sets overlap. The gap compares top and bottom quarters. The mean uses all four regions.'),
        ('The labels change which cells qualify.', 'The profile rule counts many cells originally labeled ductal as tumor cells.'),
        ('Same locations, different cells.', 'The four original locations contain 64 scored cells under transfer and 152 under RNA profiles.'),
        ('An association, with no established cause.', 'The association weakens after adjustment and varies by patient and by annotation.')]
    for i,(title,a,b) in enumerate(stages):
        if still and i!=3:
            continue
        text = [label(left,85,title,32 if phone else 35,serif=True)]
        if not still:
            text.append(label(w-left-139,39,f'{i+1} / 5',17,MUTED,600,'end'))
            for j in range(5):
                x=w-left-119+25*j
                text.append(rule(x,33,x+19,BLUE if i==j else RULE,5))
        if phone:
            text += [label(left,119,a,21,MUTED),label(left,147,b,21,MUTED)]
        else:
            text.append(label(left,124,a+' '+b,21,MUTED))
        text.append(label(left,h-25,foot[i][0 if phone else 1],21,MUTED))
        svg.append(group('s'+str(i+1)+' heading',text))
    svg += [rule(left,164 if phone else 143,w-left),rule(left,h-65,w-left)]
    svg.extend(tissue(tiles,old,phone,still))
    if not still:
        svg += [group('s1',initial(old,phone)),group('s2',two_columns(rates,phone)),
                group('s3',relabel(phone)),group('s5',two_columns(t,phone,True))]
    svg.append(group('s4',same_places(gains,phone)))
    return '\n'.join(svg+['</g></svg>\n'])


def vr23_tours():
    inputs=evidence()
    return {'vr23'+('' if still else '-tour')+('-mobile' if phone else '')+'.svg':
            render(inputs,phone,still) for phone in (False,True) for still in (False,True)}


if __name__ == '__main__':
    for name,markup in vr23_tours().items():
        (ROOT/'assets'/name).write_text(markup,encoding='utf-8')
