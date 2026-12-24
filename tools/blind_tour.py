"""Render a self-contained, no-script GitHub animation from the fixed blind shortlist."""
import base64
import math
import struct
import zlib
from collections import Counter
from tissue import WIDTH, HEIGHT, cells, _footprint, _chunk
from functools import lru_cache

from blind_summary import read
from pair_tour import label, rule, BLUE, RUST, NAVY, MUTED, RULE, PAPER
from verona_tour import PATIENTS, overview
from figure import ROOT

AMBER='#ffc256'
image=lru_cache(None)(overview)


@lru_cache(None)
def colored(patient):
    """Actual RGB layer at one center sample per 4 µm pixel, six levels per channel."""
    layer=cells(patient)
    rows=[bytearray(WIDTH) for _ in range(HEIGHT)]
    for x,y,poly,c in zip(layer['x'],layer['y'],layer['p'],layer['c']):
        if poly and len(poly)>=6:
            xs=[x+a/2 for a in poly[0::2]]
            ys=[y+a/2 for a in poly[1::2]]
        else:
            xs=[x+5.5*math.cos(j*math.pi/6) for j in range(12)]
            ys=[y+5.5*math.sin(j*math.pi/6) for j in range(12)]
        r,g,b=[round(v/51) for v in bytes.fromhex(c)]
        _footprint(rows,xs,ys,bytes([1+r*36+g*6+b]))
    pixels=b''.join(bytes([0])+row[2::4] for row in rows[2::4])
    palette=bytes([26,37,51])+b''.join(bytes([r*51,g*51,b*51]) for r in range(6) for g in range(6) for b in range(6))
    png=(bytes.fromhex('89504e470d0a1a0a')+_chunk(b'IHDR',struct.pack('>IIBBBBB',WIDTH//4,HEIGHT//4,8,3,0,0,0))
         +_chunk(b'PLTE',palette)+_chunk(b'IDAT',zlib.compress(pixels,7))+_chunk(b'IEND',b''))
    return base64.b64encode(png).decode('ascii')


def inputs():
    rows=read('blind-grid')
    summary={r['rule']:r for r in read('blind-yield') if r['design']=='patient' and r['budget']=='68'}
    selected={p:[r for r in rows if r['patient']==p and int(r['spread_rank'])<=68] for p in PATIENTS}
    assert [len(v) for v in selected.values()]==[68]*4
    counts=Counter(r['patient'] for group in selected.values() for r in group if float(r['patient_delta'] or 0)>0)
    assert [counts[p] for p in PATIENTS]==[14,19,0,9]
    s=summary['spread']
    assert [int(s[k]) for k in ('reviewed','gains','losses','ties','unscorable')]==[272,42,9,2,219]
    assert [int(float(s[k])) for k in ('random_mean','random_low','random_high','matched_low','matched_high')]==[28,20,36,35,45]
    assert round(float(s['matched_mean']),1)==40.1 and int(summary['density']['gains'])==44
    return selected


def motion():
    frames={
        'a':'0%,21%,100%{opacity:1}22%,99%{opacity:0}',
        'b':'0%,21%,48%,100%{opacity:0}22%,47%{opacity:1}',
        'c':'0%,47%,72%,100%{opacity:0}48%,71%{opacity:1}',
        'd':'0%,71%,99%,100%{opacity:0}72%,98%{opacity:1}',
        'color':'0%,6%,100%{opacity:1}10%,98%{opacity:0}',
        'lock':'0%,6%,25%,100%{opacity:0}12%,22%{opacity:1}',
        'known':'0%,22%,100%{opacity:0}26%,98%{opacity:1}',
        'reveal':'0%,26%,100%{opacity:0}32%,98%{opacity:1}',
        'grow':'0%,48%{transform:scaleX(0)}59%,100%{transform:scaleX(1)}',
        'travel':'0%,73%{transform:translateX(var(--start)) scaleX(1.6)}83%,100%{transform:none}',
        'center':'0%,73%{transform:translateX(var(--start))}83%,100%{transform:none}',
        'landing':'0%,81%{opacity:0}85%,100%{opacity:1}',
    }
    css=['<style>.a,.b,.c,.lock,.color{opacity:0}.grow{transform-box:fill-box;transform-origin:left center}']
    css+=['@keyframes '+name+'{'+values+'}' for name,values in frames.items()]
    css+=['@media (prefers-reduced-motion:no-preference){']
    css+=['.'+name+'{animation:'+name+' 30s ease-in-out infinite}' for name in frames]
    return '\n'.join(css+['}</style>'])


def group(name,parts):
    return '<g class="'+name+'">'+''.join(parts)+'</g>'


def maps(p,chosen,x,y,w,still):
    h=w*2184/2048
    selected=[]
    known=[]
    reveal=[]
    count=0
    for row in chosen:
        z=row['region']
        u,v=(ord(z[0])-65)*128,(int(z[1:])-1)*128
        val=row['patient_delta']
        box=f'x="{u+5}" y="{v+5}" width="118" height="118" rx="8"'
        selected.append(f'<rect {box} fill="{AMBER}" fill-opacity=".72" stroke="#ffe2a2" stroke-width="5"/>')
        if not val:
            known.append(f'<rect id="pick-{p}-{z}" {box} fill="#93a1b5" fill-opacity=".44" stroke="#c4ccda" stroke-width="5"/>')
            continue
        a=float(val)
        tone='#237bc7' if a>0 else '#c24a20' if a<0 else '#8153b2'
        count+=int(a>0)
        lines='M26 64H102M64 26V102' if a>0 else 'M26 64H102' if a<0 else 'M26 45H102M26 83H102'
        reveal.append(f'<rect id="pick-{p}-{z}" {box} fill="{tone}" fill-opacity=".95"/>'
                      f'<path transform="translate({u} {v})" d="{lines}" stroke="#fff" stroke-width="14"/>')
    out=[label(x,y-13,p,23,NAVY,650),group('known',[label(x+w,y-13,f'{count} gains',19,BLUE,600,'end')]),
         f'<image xmlns:xlink="http://www.w3.org/1999/xlink" xlink:href="data:image/png;base64,{image(p)}" x="{x}" y="{y}" width="{w}" height="{h}"/>',
         f'<g transform="translate({x} {y}) scale({w/2048})">']
    if not still:
        out.insert(-1, f'<image class="color" xmlns:xlink="http://www.w3.org/1999/xlink" xlink:href="data:image/png;base64,{colored(p)}" x="{x}" y="{y}" width="{w}" height="{h}"/>')
        out.append(group('lock',selected))
    out.extend([group('known',known),group('reveal',reveal),'</g>'])
    return ''.join(out)


def render(chosen,mobile,still):
    w,h,left=(568,1060,25) if mobile else (1120,680,36)
    right=w-left
    width=right-left
    out=[f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}" role="img">',
         '<title>Can we find gains before annotation?</title>',
         '<desc>Rank all 1,088 Verona squares by color spread. The 272 shortlisted squares contain 42 gains, '
         '9 losses, 2 ties and 219 unscorable squares. Random review gives 28 gains on average, rising to 40.1 '
         'when the number of scorable squares is matched within each patient.</desc>',
         '' if still else motion(),f'<rect width="{w}" height="{h}" rx="15" fill="{PAPER}"/>',
         '<g font-family="Helvetica Neue,Arial,sans-serif">',
         label(left,37,'VERONA   /   BLIND REVIEW',17,BLUE,700)]
    titles=[
        ('Choose before annotation','Rank 1,088 squares by Laminar color spread.','Keep the top 68 in each patient.'),
        ('Reveal the labels','Only 53 of the 272 selected squares','have enough near and far cells.'),
        ('Did color beat chance?','Color spread finds 42 gains. A random','review of 272 squares would average 28.'),
        ('Compare like with like','Match the number of scorable squares','in each patient. Expect 40.1 gains.')]
    for j,(title,line1,line2) in enumerate(titles):
        if still and j!=3:
            continue
        part=[label(left,83,title,34 if mobile else 38,serif=True)]
        if mobile:
            part.extend([label(left,119,line1,22,MUTED),label(left,147,line2,22,MUTED)])
        else:
            part.append(label(left,119,line1+' '+line2,22,MUTED))
        if not still:
            part.append(label(right-129,37,f'0{j+1} / 04',17,MUTED,550,'end'))
            for v in range(4):
                x=right-107+28*v
                part.append(rule(x,31,x+22,BLUE if v==j else RULE,5))
        out.append(group('abcd'[j],part))
    out.append(rule(left,167 if mobile else 141,right))
    for i,p in enumerate(PATIENTS):
        x,y,m=(left+270*(i%2),218+(i//2)*320,244) if mobile else (left+i*266,193,248)
        out.append(maps(p,chosen[p],x,y,m,still))
    base=824 if mobile else 486
    if not still:
        a=[label(left,base+18,'68 × 4  =  272 squares',26,NAVY,600),
           label(left,base+57,'Gold marks the shortlist.',22,MUTED),
           label(left,base+89,'Cell types and distances are hidden.',22,MUTED)]
        a.append(label(left,h-28,'The list stays fixed as labels appear.',21,BLUE,600))
        out.append(group('a',a))
        b=[]
        for i,(l,n,color) in enumerate([('Gains',42,BLUE),('Losses',9,RUST),('Ties',2,'#76539b'),('Unscorable',219,MUTED)]):
            x=left+(i*width/4)
            b.extend([label(x,base+46,str(n),42,color,600),label(x,base+80,l,20,MUTED)])
        b.append(label(left,h-28,'Gray squares could not be scored.',21,MUTED))
        out.append(group('b',b))
        c=[]
        for i,(title,num,col) in enumerate([('Random',28,'#8696aa'),('Color spread',42,BLUE),('Cell density',44,NAVY)]):
            yy=base+15+i*39
            x=left+158
            c.extend([label(left,yy,title,20,NAVY,500),group('grow',[rule(x,yy-7,x+(width-222)*num/48,col,14)]),
                      label(right,yy,str(num),22,col,650,'end')])
        c.append(label(left,h-28,'Density alone finds two more gains.',21,BLUE,600))
        out.append(group('c',c))
    # Fixed zero-based axis. The point stays at 42 while the comparison changes.
    x0=left+13
    step=(width-26)/55
    def x(v):
        return x0+step*v
    d=[label(left,base+10,'42 observed',22,BLUE,650),label(right,base+10,'53 scorable squares',20,MUTED,500,'end'),
       rule(x(0),base+54,x(55),RULE,5),f'<rect class="travel" style="--start:{-15*step}px;transform-origin:left center;transform-box:fill-box" x="{x(35)}" y="{base+46}" width="{step*10}" height="16" fill="#9aaabd"/>',
       f'<path class="center" style="--start:{-12.093*step}px" d="M{x(40.093)} {base+36}v36" stroke="{NAVY}" stroke-width="3"/>',
       f'<circle cx="{x(42)}" cy="{base+54}" r="10" stroke="white" stroke-width="3" fill="{BLUE}"/>',
       label(x(0),base+95,'0',18,MUTED,500,'middle'),group('landing',[label(x(35),base+95,'35',18,MUTED,500,'middle'),
       label(x(45),base+95,'45',18,MUTED,500,'middle')]),label(x(55),base+95,'55',18,MUTED,500,'middle')]
    d.append(group('landing',[label(left,h-28,'42 falls inside the random range of 35–45.' if mobile else
           '42 falls inside the central 95% range of 35–45 gains from matched random draws.',21,NAVY,550)]))
    out.append(group('d',d))
    out.extend([rule(left,h-65,right),'</g></svg>\n'])
    return '\n'.join(out)


def blind_tours():
    rows=inputs()
    return {'blind'+('' if still else '-tour')+('-mobile' if mobile else '')+'.svg':
             render(rows,mobile,still) for mobile in (False,True) for still in (False,True)}


if __name__=='__main__':
    for name,code in blind_tours().items():
        (ROOT/'assets'/name).write_text(code,encoding='utf-8')
