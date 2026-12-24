"""Reproduce the descriptive comparison of regional representations and AUC gains.
Run with Python 3.9+ from any directory. No model fitting, network or GPU.
"""
from pathlib import Path
from statistics import mean
from collections import defaultdict
from itertools import combinations,groupby
import base64,csv,math,gzip,json,struct,argparse

designs=('within_patient','other_patients','other_slide')
root=Path(__file__).resolve().parents[1]
def code(i):
    return chr(65+i%16)+f'{i//16+1:02d}'
def ranks(seq):
    # Average ranks for ties, using the same ordering for tiny AUC round-off errors.
    y=[None]*len(seq)
    prev=0
    for _,g in groupby(sorted(range(len(seq)),key=seq.__getitem__),key=seq.__getitem__):
        ids=list(g)
        r=prev+(len(ids)+1)/2
        prev+=len(ids)
        for i in ids:y[i]=r
    return y
def rho(x,y):
    # Correlation of ranks of cosine and absolute AUC gap. Negative supports alignment.
    a,b=ranks(x),ranks(y)
    m=(1+len(a))/2
    return sum((u-m)*(v-m)for u,v in zip(a,b))/math.sqrt(sum((u-m)**2 for u in a)*sum((v-m)**2 for v in b))
def distance2(a,b):
    return (a%16-b%16)**2+(a//16-b//16)**2
def write(p,rows):
    with p.open('w',newline='',encoding='utf-8') as f:
        out=csv.DictWriter(f,fieldnames=rows[0],lineterminator='\n')
        out.writeheader()
        out.writerows(rows)
def analyze(data,source,folder):
    with source.open() as f:
        ref={(r['patient'],r['region']):r for r in csv.DictReader(f)}
    assert len(ref)==148
    result=[];allsets=[];points=[]
    for name in ('VR01','VR06','VR23','VR35'):
        d=data[name]
        cos=struct.unpack('<73984f',base64.b64decode(d['sim']))
        reg=sorted(int(k)for k in d['regions'])
        assert set(code(i)for i in reg)=={s for n,s in ref if n==name}
        assert all(cos[i*272+i]==1 for i in reg)
        assert all(-1<=cos[i*272+j]==cos[j*272+i]<=1 for i,j in combinations(reg,2))
        for t,design in enumerate(designs):
            delta={}
            for i in reg:
                v=d['regions'][str(i)]
                r=ref[name,code(i)]
                assert v[:2]==[int(r['near']),int(r['far'])]
                assert v[2][t]==[float(r[design+'_'+k+'_auc']) for k in ('baseline','with_color')]
                a,b=v[2][t]
                assert abs(float(r[design+'_delta_auc'])-(b-a))<1e-12
                delta[i]=b-a
            pairs=list(combinations(reg,2))
            sims=[cos[i*272+j]for i,j in pairs]
            gaps=[round(abs(delta[i]-delta[j]),12)for i,j in pairs]
            summary=dict(patient=name,design=design,zones=len(reg),pairs=len(pairs),rho_cosine_abs_gap=rho(sims,gaps))
            # Each eligible square acts once as a reference. Other two squares must
            # be on the very same radius around it, in the same window and test.
            groups=defaultdict(list)
            for i in reg:
                for j,k in combinations([q for q in reg if q!=i],2):
                    radius=distance2(i,j)
                    if radius!=distance2(i,k):continue
                    a,b=cos[i*272+j],cos[i*272+k]
                    if a==b:continue
                    if a<b:j,k,a,b=k,j,b,a
                    g,h=abs(delta[i]-delta[j]),abs(delta[i]-delta[k])
                    groups[i,radius].append((g,h))
                    allsets.append(dict(patient=name,design=design,anchor=code(i),more_similar=code(j),less_similar=code(k),
                                        squared_grid_distance=radius,um=math.sqrt(radius)*128,cos_more=a,cos_less=b,
                                        delta_anchor=delta[i],delta_more=delta[j],delta_less=delta[k],gap_more=g,gap_less=h,
                                        reduction=h-g))
            for limit in [0,2]:
                anchors=defaultdict(list)
                count=0
                for (i,radius),values in groups.items():
                    if radius<=limit:continue
                    count+=len(values)
                    anchors[i].append([mean(u) for u in zip(*values)])
                # Average contrasts per radius, then per anchor, then per patient.
                values=[]
                for i,v in anchors.items():
                    a,b=[mean(u)for u in zip(*v)]
                    values.append((a,b))
                    points.append(dict(patient=name,design=design,exclude_touching=int(limit==2),anchor=code(i),
                                       radii=len(v),gap_more=a,gap_less=b,reduction=b-a))
                x,y=[mean(u) for u in zip(*values)] if values else (None,None)
                result.append({**summary,'exclude_touching':int(limit==2),'triples':count,'anchors':len(values),
                               'gap_more':x,'gap_less':y,'reduction':y-x if x is not None else None})
    for t in designs:
        for limit in (0,1):
            rows=[r for r in result if r['design']==t and r['exclude_touching']==limit and r['anchors']]
            assert {r['patient'] for r in rows}=={'VR01','VR06','VR35'}
            result.append(dict(patient='equal_patient_matched',design=t,zones='',pairs='',rho_cosine_abs_gap='',
                               exclude_touching=limit,**{k:sum(r[k] for r in rows) for k in ('triples','anchors')},
                               **{k:mean(r[k]for r in rows) for k in ('gap_more','gap_less','reduction')}))
    folder.mkdir(exist_ok=True,parents=True)
    write(folder/'similarity-summary.csv',result)
    write(folder/'similarity-anchors.csv',points)
    write(folder/'similarity-contrasts.csv',allsets)
    return result
def across(data,comparisons,folder):
    rows=[]
    for block in comparisons:
        p,q=block['p'],block['q']
        assert (p,q) in [('VR01','VR23'),('VR06','VR35')]
        def gains(n):
            return {int(i):s[2][2][1]-s[2][2][0] for i,s in data[n]['regions'].items()}
        x,y=gains(p),gains(q)
        assert sorted(x)==block['i'] and sorted(y)==block['j']
        sims=[];gaps=[]
        for r,i in enumerate(block['i']):
            for c,j in enumerate(block['j']):
                sims.append(block['cos'][r][c]);gaps.append(round(abs(x[i]-y[j]),12))
        rows.append(dict(first=p,second=q,first_n=len(x),second_n=len(y),pairs=len(gaps),
                         design='other_slide',rho_cosine_abs_gap=rho(sims,gaps)))
    write(folder/'similarity-cross.csv',rows)
    return rows

if __name__=='__main__':
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--data',type=Path,default=root/'docs/data/comparison.bin')
    p.add_argument('--regions',type=Path,default=root/'results/verona-regions.csv')
    p.add_argument('--out',type=Path,default=Path('similarity-results'))
    args=p.parse_args()
    buf=args.data.read_bytes()
    obj=json.loads(gzip.decompress(buf) if buf.startswith(b'\x1f\x8b') else buf)
    for r in analyze(obj.get('windows',obj),args.regions,args.out):
        if r['anchors']:
            print(r['patient'],r['design'],r['exclude_touching'],r['anchors'],r['triples'], *(f"{r[k]:.6f}"for k in ('gap_more','gap_less','reduction')))


    if 'cross' in obj:
        print(across(obj['windows'],obj['cross'],args.out))
