"""Retrospective blind region ranking. Recompute with NumPy. No annotation in tile_features."""
import csv
from pathlib import Path
from statistics import mean
import numpy as np
from tissue import cells
from verona_check import logistic, SLIDE

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'results'
PATIENTS = tuple(SLIDE)
GRID = [f'{chr(65+i%16)}{i//16+1:02d}' for i in range(272)]
RULES = ('density', 'spread', 'counts', 'rgb')
BUDGETS = (27, 68, 136)
BLOCK = np.array([i%16//4 + 4*(i//64) for i in range(272)])


def tile_features(x, y, t, c):
    """One row per complete 128 µm tile. Do not select any cells by type."""
    x,y = np.rint(np.array([x,y])*10).astype(np.int64)
    logt = np.log1p(t)
    rgb = np.array([list(bytes.fromhex(code)) for code in c],dtype=float)/255
    tile = np.where((x>=0)&(x<20480)&(y>=0)&(y<21760),x//1280 + y//1280*16,-1)
    assert tile.max()<len(GRID)
    result = np.zeros((272,11))
    for j in range(len(GRID)):
        idx = np.flatnonzero(tile==j)
        if not len(idx):
            continue
        a,b = np.triu_indices(len(idx),1)
        p,q=idx[a],idx[b]
        distance=(x[p]-x[q])**2+(y[p]-y[q])**2
        diff=((rgb[p]-rgb[q])**2).sum(axis=1)
        def rms(mask):
            return np.sqrt(diff[mask].mean()) if mask.any() else 0.
        result[j] = [np.log1p(len(idx)),logt[idx].mean(),logt[idx].std(),
                     *rgb[idx].mean(axis=0),*rgb[idx].std(axis=0),
                     rms(distance<=200**2),rms((distance>200**2)&(distance<=600**2))]
    assert round(np.expm1(result[:,0]).sum()) == (tile>=0).sum()
    return result


def read(name):
    with (OUT/name).open(encoding='utf-8') as f:
        return list(csv.DictReader(f))


def outcomes():
    source=read('regions.csv')
    main=read('verona-regions.csv')
    alt=read('verona-profile-regions.csv')
    def target(rows,patient,column):
        lookup={r['region']:float(r[column]) for r in rows if r.get('patient',r.get('section'))==patient}
        assert set(lookup)<=set(GRID)
        return np.array([lookup.get(z,np.nan) for z in GRID])
    return dict(patient={p:target(main,p,'other_patients_delta_auc') for p in PATIENTS},
                slide={p:target(main,p,'other_slide_delta_auc') for p in PATIENTS},
                profile={p:target(alt,p,'profile_other_patients_gain') for p in PATIENTS},
                spatial={p:target(source,p,'delta_auc') for p in (*PATIENTS,'10x')})


def order(scores):
    """Break ties for a fixed-size review list by row, then column."""
    return np.argsort(-scores,kind='stable').argsort()+1


def predict(test,train):
    # This function gets only X for the unseen window, never its eligibility or labels.
    scores={'density':test[:,0], 'spread':np.linalg.norm(test[:,6:9],axis=1)}
    if train:
        a=np.vstack([item[0] for item in train])
        b=np.concatenate([item[1] for item in train])
        keep=np.isfinite(b)
        for key,n in [('counts',3),('rgb',11)]:
            scores[key]=logistic(a[keep,:n],b[keep]>0,test[:,:n])
    assert all(len(v)==272 and np.isfinite(v).all() for v in scores.values())
    return scores


def rank_auc(s,delta):
    d=s[delta>0,None]-s[None,delta<=0]
    return (np.mean((d>0)+.5*(d==0)) if d.size else None), d.size


def test(s,y,k):
    ranks=order(s)
    chosen=ranks<=k
    good=np.isfinite(y)
    winners=y>0
    known=good&chosen
    auc,pairs=rank_auc(s,y)
    # Sensitivity to one 512 µm block, without changing fitted scores.
    drops=[rank_auc(s[BLOCK!=b],y[BLOCK!=b])[0] for b in np.unique(BLOCK[good])]
    valid=[v for v in drops if v is not None]
    pos=int((chosen&winners).sum())
    return dict(budget=k,measurable=good.sum(),all_gains=winners.sum(),rank_auc=auc,comparable_pairs=pairs,
                selected_measurable=known.sum(),gains=pos,losses=(chosen&(y<0)).sum(),ties=(chosen&(y==0)).sum(),
                unscorable=(~good&chosen).sum(),random_gains=winners.sum()*k/len(s),
                mean_delta=y[good].mean(),selected_delta=y[known].mean() if known.any() else None,
                block_min=min(valid,default=None),block_max=max(valid,default=None),valid_blocks=len(valid),
                occupied_blocks=len(drops))


def save(name,rows):
    def fmt(x):
        if isinstance(x,(float,np.floating)):
            return format(x,'.14g') if np.isfinite(x) else ''
        return x
    with (OUT/name).open('w',encoding='utf-8',newline='') as f:
        w=csv.DictWriter(f,fieldnames=rows[0].keys(),lineterminator='\n')
        w.writeheader()
        for row in rows:
            w.writerow({k:fmt(x) for k,x in row.items()})


def run():
    features={}
    for patient in (*PATIENTS,'10x'):
        layer=cells(patient)
        features[patient]=tile_features(*(layer[k] for k in ('x','y','t','c')))
        # Independent check against the layer in µm and its physical cell counts.
        hist,_,_=np.histogram2d(layer['y'],layer['x'],bins=(np.arange(19)*128,np.arange(18)*128))
        np.testing.assert_array_equal(np.rint(np.expm1(features[patient][:,0])),hist[:17,:16].ravel())
    truth=outcomes()
    forecasts={}
    for held in ('patient','slide'):
        for p in PATIENTS:
            training=[q for q in PATIENTS if p!=q and (held=='patient' or SLIDE[p]!=SLIDE[q])]
            assert len(training)==(3 if held=='patient' else 2) and p not in training
            forecasts[held,p]=predict(features[p],[(features[q],truth['spatial'][q]) for q in training])
    forecasts['source','10x']=predict(features['10x'],[])
    # Up to here no target gain or eligibility has been passed to a test-window predictor.
    tiles,report=[],[]
    for p in (*PATIENTS,'10x'):
        scores=forecasts['patient' if p!='10x' else 'source',p]
        ranks={k:order(v) for k,v in scores.items()}
        if p!='10x':
            ranks.update({'slide_'+k:order(forecasts['slide',p][k]) for k in ('counts','rgb')})
        for i,z in enumerate(GRID):
            tiles.append(dict(patient=p,region=z,cells=round(np.expm1(features[p][i,0])),
                         rgb_spread=scores['spread'][i],
                         **{k+'_rank':ranks[k][i] if k in ranks else '' for k in (*RULES,'slide_counts','slide_rgb')},
                         **{h+'_delta':d[p][i] if p in d else '' for h,d in truth.items()}))
    for mode,cases in truth.items():
        for p,y in cases.items():
            family='source' if p=='10x' else 'slide' if mode=='slide' else 'patient'
            for method,s in forecasts[family,p].items():
                for k in BUDGETS:
                    result=test(s,y,k)
                    assert sum(result[key] for key in ('gains','ties','losses','unscorable'))==k
                    report.append(dict(test=mode,patient=p,rule=method,**result))
    save('blind-grid.csv',tiles)
    save('blind-tests.csv',report)
    for mode in truth:
        for method in RULES:
            r=[item for item in report if item['test']==mode and item['rule']==method and item['patient']!='10x' and item['budget']==68]
            macro=mean(v['rank_auc'] for v in r)
            weighted=np.average([v['rank_auc'] for v in r],weights=[v['comparable_pairs'] for v in r])
            print(mode,method,'AUC',round(macro,3),round(weighted,3),[round(float(v['rank_auc']),3) for v in r],
                  'gains / measurable', sum(v['gains'] for v in r),sum(v['selected_measurable'] for v in r),'vs',sum(v['random_gains'] for v in r))
    print('10x',[(v['rule'],v['rank_auc'],v['gains'],v['selected_measurable']) for v in report if v['budget']==68 and v['patient']=='10x'])


if __name__=='__main__':
    run()
