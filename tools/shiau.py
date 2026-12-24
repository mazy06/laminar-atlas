"""Rebuild Shiau chart data and the English README figure from aggregate tables."""
from pathlib import Path
import gzip,statistics
ROOT=Path(__file__).resolve().parents[1]
TABLES=ROOT/'results'/'shiau'

import math, csv, json
def rows(file,columns=None,valid=lambda x:True):
    def as_value(v):
        if not v:return None
        try:n=float(v)
        except ValueError:return v
        if not math.isfinite(n):return None
        return int(n) if n==int(n) else round(n,9)
    with open(TABLES/(file+'.csv'),encoding='utf-8') as f:
        return [{k:as_value(v) for k,v in r.items() if not columns or k in columns.split()} for r in csv.DictReader(f) if valid(r)]
def build():
    metric='tumour cells IDO1 IDO1_rate pct1 pct2 rna960 ge1 ge2 neg_rate'
    d=dict(stab=rows('stability'),win=rows('within_tumours',valid=lambda x:x['cut']=='20' and x['target']=='IDO1_rate'),ty=rows('types',metric+' kind',lambda r:r['kind'] not in ['Noise','uninformative_EVEN']),
        ctx=rows('context_tumours'),sc=rows('same_fields','comparison tumour fold'),
        tests=rows('between',valid=lambda r:r['target']=='IDO1_rate'),
        groups=rows('strata_sensitivity'),within=rows('within_summary',valid=lambda r:r['target']=='IDO1_rate' and r['cut']=='20'),
        loc=rows('local_summary',valid=lambda r:r['metric'] in ['rate','pct1','pct2']),
        lpt=rows('local_tumours','tumour neighbour radius fields near_n far_n diff_rate diff_pct1 diff_pct2'),
        decomp=rows('decomposition'),total=rows('tumours',metric+' fields'),
        ck=rows('panck','tumour IDO1_rate'),rob=rows('mal_robustness'),
        diag=rows('diagnostics',valid=lambda r:not r['x'].startswith('Neg')))
    assert len(d['ty'])==250 and len(d['ctx'])==13
    return d

def chart(d):
    # Points use one rate per cell class per tumour, without pooling patients.
    order=['U'+str(i) for i in range(1,8)]+['T'+str(i) for i in range(1,7)]
    pairs={v['tumour']:v for v in rows('paired_dc')}
    svg=['<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="456" viewBox="0 0 1000 456">',
         '<title>IDO1 in 13 pancreatic tumors</title><desc>Activated dendritic cells have higher IDO1 rates per 100,000 measured RNAs than malignant cells in all 13 tumors. Median ratio 9.62.</desc>',
         '<rect width="1000" height="456" rx="14" fill="#121a29"/>',
         '<g font-family="Helvetica,Arial,sans-serif" fill="#eaf0fa">',
         '<text x="34" y="40" font-size="17" letter-spacing="2" fill="#a2c2ff">PHASE 2   /   SHIAU   ·   13 TUMORS</text>',
         '<text x="34" y="82" font-family="Georgia,serif" font-size="32">Which cells carry more IDO1 relative to total RNA?</text>',
         '<circle cx="42" cy="117" r="7" fill="#94bcff"/><text x="59" y="123" font-size="19">Activated dendritic cells</text>',
         '<rect x="304" y="110" width="14" height="14" fill="#ffb57d"/><text x="329" y="123" font-size="19">Malignant cells</text>',
         '<text x="964" y="123" font-size="17" text-anchor="end" fill="#c6d3e6">IDO1 per 100,000 RNAs · log scale</text>']
    y=lambda v:347-187*math.log(v/5)/math.log(1000/5)
    for v in [5,10,20,50,100,200,500,1000]:
        p=y(v)
        svg.append(f'<path d="M75 {p:.2f}H964" stroke="#334058"/><text x="64" y="{p+5:.2f}" text-anchor="end" fill="#b9c9e3" font-size="15">{v}</text>')
    for i,t in enumerate(order):
        x=108+68.5*i
        c=pairs[t]
        a,b=y(c['DC']),y(c['Malignant'])
        svg.append(f'<path d="M{x} {a:.2f}V{b:.2f}" stroke="#8594af" stroke-width="2.5"/><circle cx="{x}" cy="{a:.2f}" r="7" fill="#94bcff"/><rect x="{x-6.5}" y="{b-6.5:.2f}" width="13" height="13" fill="#ffb57d"/><text x="{x}" y="377" font-size="18" text-anchor="middle">{t}</text>')
    fmt=lambda exclude:statistics.median(c['fold'] for t,c in pairs.items() if t!=exclude)
    svg.extend(['<path d="M34 395H966" stroke="#44536b"/>',
       f'<text x="34" y="430" font-size="20">Median paired ratio   <tspan fill="#a2c2ff">{fmt(None):.2f}×</tspan>   with U5       <tspan fill="#a2c2ff">{fmt("U5"):.2f}×</tspan>   without U5</text>',
       '<text x="964" y="430" font-size="17" text-anchor="end" fill="#c6d3e6">RNA counts only</text></g></svg>'])
    return '\n'.join(svg)+'\n'

def check():
    d=build()
    assert len(d['ty'])==250 and len({r['kind'] for r in d['ty']})==20
    assert sum(r['IDO1'] for r in d['total'])==147226
    assert sum(r['IDO1'] for r in d['ty'])==127401
    assert sum(r['cells'] for r in d['ty'])==682620
    assert sum(r['cells'] for r in d['total'])==717493
    assert sum(r['rna960'] for r in d['total'])==318112538
    for v in d['ty']:
        assert math.isclose(1e5*v['IDO1']/v['rna960'],v['IDO1_rate'],abs_tol=1e-8)
    for group,n,median in [('all',13,9.62),('noU5',12,10.07)]:
        def rates(kind):
            return {r['tumour']:r['IDO1_rate'] for r in d['ty'] if r['kind']==kind and (group=='all' or r['tumour']!='U5')}
        a,b=rates('Dendritic (activated)'),rates('Malignant')
        assert len(a)==len(b)==n and all(a[t]>b[t] for t in a)
        ratios=[a[t]/b[t] for t in a]
        assert round(statistics.median(ratios),2)==median
        for row in rows('paired_dc'):
            t=row['tumour']
            if t in a:
                assert a[t]==row['DC'] and b[t]==row['Malignant']
                assert math.isclose(row['fold'],a[t]/b[t],abs_tol=1e-8)
        tests=[r for r in d['tests'] if r['group']==group and r['p_holm']!=None]
        assert len(tests)==5 and min(r['p_holm'] for r in tests)>.05
    fields=rows('mask_coverage')
    assert len(fields)==309 and sum(r['pre_rna'] for r in fields)==429529800
    assert sum(r['ido1_lines'] for r in fields)==198954
    assert all(v['ido1_lines']==v['ido1_matched']+v['ido1_unassigned']+v['ido1_excluded'] for v in fields)
    probes={r['gene'] for r in rows('panel') if r['class']=='Base'}
    assert len(probes)==960 and {'IFNG','IDO1'}<=probes
    assert not {'SHMT2','SIRT5','SDHA','SDHB','SDHC','SDHD'}&probes
    tests=rows('filter_test')
    assert len(set(t['sample'] for t in tests))==16
    assert sum(t['removed_ido1'] for t in tests)==7898
    assert all(t['input_rna']==t['removed_ido1']+t['encoder_rows']+t['other_panel_exclusions'] for t in tests)
    assert json.loads(gzip.decompress((ROOT/'docs/data/shiau.bin').read_bytes()))==d
    assert (ROOT/'assets/shiau.svg').read_text()==chart(d)
    print('Shiau verified. 13 tumors, 20 annotated types, 309 fields. No predictions computed.')

if __name__=='__main__':
    d=build()
    (ROOT/'docs/data/shiau.bin').write_bytes(gzip.compress(json.dumps(d,separators=(',',':'),allow_nan=False).encode(),mtime=0))
    (ROOT/'assets/shiau.svg').write_text(chart(d))
    check()
