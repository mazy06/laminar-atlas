"""Spatial sensitivity. Circular distances within each field, never across fields or samples."""
from summaries import read,FIELD
from context import holm
from scipy.spatial import cKDTree
from scipy.stats import binomtest
import numpy as np,pandas as pd,polars as pl
def run():
    a=read()
    rows=[]
    for d in a.partition_by(['sample_id','fov']):
        tumour,st,sample,f=[d[k][0] for k in FIELD]
        xy=d.select(['CenterX_local_px','CenterY_local_px']).to_numpy().astype('float64')*.18
        assert np.all(xy>=0) and np.all(xy<[984.96,656.64])
        mal=d['mal'].to_numpy()
        if not mal.any():continue
        pos=xy[mal]
        margin=np.minimum(pos,np.array([984.96,656.64])-pos).min(axis=1)
        vals=np.stack([d[k].to_numpy()[mal] for k in ['IDO1','rna960','neg19','Mean.CD3','Mean.CD45']],axis=1).astype('int64')
        for label,flag in [('immune',d['immune'].to_numpy()),('CD8',d['kind'].eq('CD8+ T').to_numpy())]:
            if not np.any(flag):continue
            ds=cKDTree(xy[flag]).query(pos,k=1,workers=1)[0]
            for r in [10,20,30]:
                near=ds<=r+1e-10
                edge=margin>=r-1e-10
                if min((near&edge).sum(),((~near)&edge).sum())<5:continue
                rec=dict(tumour=tumour,treatment_status=st,sample_id=sample,fov=f,neighbour=label,radius=r)
                for tag,where in [('near',near&edge),('far',(~near)&edge)]:
                    z=vals[where];ido,rna,neg,cd3,cd45=z.sum(axis=0)
                    assert rna>0
                    rec.update({tag+'_'+k:v for k,v in dict(n=len(z),RNA=rna,IDO1=ido,neg=neg,ge1=(z[:,0]>=1).sum(),ge2=(z[:,0]>=2).sum(),rate=1e5*ido/rna,negative_rate=1e5*neg/rna/19,pct1=100*(z[:,0]>=1).mean(),pct2=100*(z[:,0]>=2).mean(),depth=rna/len(z)).items()})
                for k in ['rate','negative_rate','depth','pct1','pct2']:rec['diff_'+k]=rec['near_'+k]-rec['far_'+k]
                rows.append(rec)
    df=pd.DataFrame(rows)
    df.to_csv('local_fields.csv',index=False)
    cols=['diff_rate','diff_negative_rate','diff_depth','diff_pct1','diff_pct2']
    for k in ['rate','pct1','pct2','negative_rate','depth']:cols.extend(['near_'+k,'far_'+k])
    g=df.groupby(['neighbour','radius','tumour','treatment_status'])
    t=g[cols].mean().join(g[['near_n','far_n']].sum()).join(g.size().rename('fields')).reset_index()
    t.to_csv('local_tumours.csv',index=False)
    out=[]
    for group,data in [('all',t),('noU5',t[t.tumour!='U5'])]:
        for (nei,r),z in data.groupby(['neighbour','radius']):
            for col in ['rate','pct1','pct2','negative_rate','depth']:
                v=z['diff_'+col].to_numpy()
                piv=len(v);assert piv>1
                cuts=(v.sum()-v)/(piv-1)
                out.append(dict(group=group,neighbour=nei,radius=r,metric=col,n=piv,fields=z.fields.sum(),positive=sum(v>0),negative=sum(v<0),mean=v.mean(),median=np.median(v),q25=np.quantile(v,.25),q75=np.quantile(v,.75),loo_min=cuts.min(),loo_max=cuts.max(),near=z['near_'+col].mean(),far=z['far_'+col].mean(),p_sign=binomtest(sum(v>0),sum(v!=0)).pvalue))
    q=pd.DataFrame(out)
    q.to_csv('local_summary.csv',index=False)
    print(q.query('radius==20')[['group','neighbour','metric','n','fields','positive','mean','median','loo_min','loo_max']].round(3).to_string(index=False))
if __name__=='__main__':run()
