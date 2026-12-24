"""Independent recount using pandas and scipy, and descriptive sensitivity by treatment."""
import pandas as pd
import numpy as np
from scipy.stats import spearmanr
from scipy.spatial.distance import cdist
from itertools import product
from pathlib import Path
C=['tumour','sample_id','fov','cell_ID','annotation_majortypes','rna960','assigned_RNA','IDO1','IFNG','CXCL9','CXCL10','STAT1','neg19','CenterX_local_px','CenterY_local_px']
D=pd.read_parquet('analysis_input.parquet',columns=C).rename(columns={'annotation_majortypes':'kind'})
assert not D.duplicated(C[1:4]).any() and len(D)==717493
assert tuple(D[C[5:8]].sum())==(318112538,321219682,147226)
assert len(D.groupby(C[1:3]))==309
count=lambda x:x.groupby('tumour')[C[5:13]].sum()
u=D.query('tumour=="U5"')
assert u.IDO1.sum()==76598 and u.query('kind=="Noise"').IDO1.sum()==16765
d=D[~D.kind.isin(['Noise','uninformative_EVEN'])]
assert len(d)==682620 and d.IDO1.sum()==127401
immune=d[~d.kind.isin(['CAF','ductal','Endothelial','Endocrine','Schwann/nerve','Smooth muscle','Pericyte','Malignant'])]
assert immune.kind.nunique()==12
i=count(immune);m=count(d[d.kind=='Malignant']);dc=count(d[d.kind=='Dendritic (activated)'])
assert m.IDO1.sum()==82559 and dc.IDO1.sum()==2051
close=np.testing.assert_allclose
fold=(dc.IDO1/dc.rna960)/(m.IDO1/m.rna960)
close(fold,pd.read_csv('paired_dc.csv').set_index('tumour').loc[fold.index,'fold'])
assert (fold>1).all()
close([fold.median(),fold.drop('U5').median()],[9.618585735,10.065248046])
tab=d.groupby(['kind','tumour'])[['rna960','IDO1']].sum().unstack()
expec=(tab.IDO1/tab.rna960).drop(columns='U5').mean(axis=1)*tab.rna960.U5
excess=tab.IDO1.U5-expec
dec=pd.read_csv('decomposition.csv').iloc[0]
close([expec.sum(),excess.Malignant/excess.sum()],[dec.expected_volume_and_mix,dec.share_malignant_excess])
assert tab.IDO1.U5.sum()==59625
q=pd.read_csv('context_tumours.csv').set_index('tumour').sort_index()
close(q.IDO1_rate,1e5*m.IDO1/m.rna960)
close(q.imm_neg,1e5*i.neg19/i.rna960/19)
close(q.immune_pct,100*immune.groupby('tumour').size()/d[d.kind!='Malignant'].groupby('tumour').size())
for gene in ['IFNG','STAT1','CXCL9','CXCL10']:
    close(q[gene+'_rate'],1e5*i[gene]/i.rna960)
pt=pd.read_csv('between.csv').dropna(subset=['p_holm'])
assert len(pt)==10 and pt.p_holm.min()>.20
rows=[]
for _,z in pt.iterrows():
    s=q if z.group=='all' else q.drop('U5')
    assert len(s)==z.n and z.permutations==(604800 if z.group=='all' else 86400)
    for strata,key,a in [('all','rho',s),('U','rho_U',s.filter(regex='^U',axis=0)),('T','rho_T',s.filter(regex='^T',axis=0)),('CRT','rho_CRT',s.filter(regex='^T[1-5]$',axis=0))]:
        rho=lambda b:spearmanr(b[z.feature],b.IDO1_rate).statistic
        v=rho(a)
        close(v,z[key],atol=1e-12)
        loo=[rho(a.drop(j)) for j in a.index]
        if strata=='all':close([min(loo),max(loo)],[z.loo_min,z.loo_max],atol=1e-12)
        xx=i.loc[a.index]
        x=xx[z.feature[:-5]]/a.immune_cells if z.feature.endswith('_rate') else a.immune_pct
        y=a.IDO1/a.cells
        rows.append(dict(group=z.group,stratum=strata,feature=z.feature,n=len(a),rho=v,loo_min=min(loo),loo_max=max(loo),rho_cell=spearmanr(x,y).statistic))
out=pd.DataFrame(rows)
out.to_csv('strata_sensitivity.csv',index=False)
print(out.query("stratum=='U'").round(3).to_string(index=False))
# Check one field per tumour with a direct distance matrix instead of a tree.
fields=pd.read_csv('local_fields.csv').query("radius==20 and neighbour=='immune'")
assert len(fields)==291 and fields[['sample_id','fov']].drop_duplicates().shape[0]==291
for _,z in fields.sort_values('near_n').drop_duplicates('tumour').iterrows():
    f=d[(d.sample_id==z.sample_id)&(d.fov==z.fov)]
    a=f[f.kind=='Malignant']
    b=f[f.kind.isin(immune.kind.unique())]
    p=a[C[-2:]].values*.18
    use=(p>=20).all(axis=1)&(p<=[964.96,636.64]).all(axis=1)
    near=cdist(p,b[C[-2:]].values*.18).min(axis=1)<=20+1e-10
    for side,sel in [('near',near),('far',~near)]:
        w=a[use&sel]
        assert len(w)==z[side+'_n']
        close(1e5*w.IDO1.sum()/w.rna960.sum(),z[side+'_rate'])
t=fields.assign(delta=fields.near_rate-fields.far_rate).groupby('tumour').delta.mean()
close([t.mean(),t.drop('U5').mean()],[.87542891926,.842007220844])
print('All checks passed. Expected IDO1 by type, share, and difference',expec.sum(),excess.Malignant/excess.sum(),excess.sum())
