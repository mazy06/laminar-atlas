from pathlib import Path
import pandas as pd,numpy as np
from scipy.stats import rankdata,binomtest
from itertools import permutations
F=['tumour','sample_id','fov']
features=['IFNG_rate','STAT1_rate','CXCL9_rate','CXCL10_rate','immune_pct']
outcomes=['IDO1_rate','pct1','pct2']
def ranks(y):return (rankdata(y)*2-(len(y)+1)).astype('int64')
def rho(x,y):
    ok=np.isfinite(x)&np.isfinite(y)
    if ok.sum()<3:return np.nan
    a,b=ranks(np.asarray(x)[ok]),ranks(np.asarray(y)[ok])
    den=np.sqrt((a@a)*(b@b))
    return float((a@b)/den) if den else np.nan
def exact(x,y,groups):
    # Enumerate assignments conditional on treatment (T6 is the sole CRTL case).
    a,b=ranks(x),ranks(y)
    products=np.array([0],dtype=np.int64)
    for k in sorted(set(groups)):
        idx=np.where(groups==k)[0]
        part=np.array(list(permutations(a[idx])),dtype='int64') @ b[idx]
        products=(products[:,None]+part[None,:]).ravel()
    # Centre at the exact permutation mean since treatment remains fixed.
    threshold=abs(float(a@b)-products.mean())
    return float(np.mean(np.abs(products-products.mean())>=threshold-1e-10)),len(products)
def holm(p):
    p=np.asarray(p);order=p.argsort()
    result=np.empty(len(p))
    result[order]=np.minimum(1,np.maximum.accumulate(p[order]*np.arange(len(p),0,-1)))
    return result
def load(level):
    def group(name):return pd.read_csv(name+'_'+level+'.csv').set_index({'tumours':['tumour'],'samples':F[:2],'fields':F}[level])
    x=group('mal');i=group('immune');n=group('nonmal')
    z=x[['treatment_status','cells','rna960','IDO1','IDO1_rate','pct1','pct2','depth','neg_rate']].copy()
    z[['immune_cells','immune_RNA','imm_neg','imm_depth','imm_IDO1','imm_IDO1_rate','imm_IFNG']]=i[['cells','rna960','neg_rate','depth','IDO1','IDO1_rate','IFNG']]
    z['nonmal_cells']=n.cells
    for g in ['IFNG','STAT1','CXCL9','CXCL10']:
        z[g+'_rate']=i[g+'_rate']
        z[g+'_mal_rate']=x[g+'_rate']
        z[g+'_nonmal_rate']=n[g+'_rate']
    z['immune_pct']=100*i.cells/n.cells
    z=z.reset_index()
    return z
def main():
    a=load('tumours');b=load('fields');c=load('samples')
    assert len(a)==13 and len(c)==16
    for z,label in [(a,'tumours'),(b,'fields'),(c,'samples')]:z.to_csv('context_'+label+'.csv',index=False)
    result=[];deletions=[]
    for group,w in [('all',a),('noU5',a[a.tumour!='U5'])]:
        for feat in features+['imm_neg','neg_rate','depth','imm_depth','imm_IDO1_rate','IFNG_nonmal_rate','STAT1_nonmal_rate','CXCL9_nonmal_rate','CXCL10_nonmal_rate']:
            for target in outcomes:
                x,y=w[feat],w[target];assert x.notna().all() and y.notna().all()
                r=rho(x,y)
                loo=[]
                for donor in w.tumour:
                    t=w[w.tumour!=donor];val=rho(t[feat],t[target]);loo.append(val)
                    deletions.append(dict(group=group,feature=feat,target=target,removed=donor,n=len(t),rho=val))
                p,perm=exact(x,y,w.treatment_status.values) if target=='IDO1_rate' and feat in features else (np.nan,0)
                u=w[w.treatment_status=='Untreated'];tr=w[w.treatment_status!='Untreated']
                result.append(dict(group=group,n=len(w),target=target,feature=feat,rho=r,loo_min=min(loo),loo_max=max(loo),rho_U=rho(u[feat],u[target]),n_U=len(u),rho_T=rho(tr[feat],tr[target]),n_T=len(tr),rho_CRT=rho(tr.loc[tr.tumour!='T6',feat],tr.loc[tr.tumour!='T6',target]),permutations=perm,p_exact=p))
    res=pd.DataFrame(result);sel=res.p_exact.notna();assert sel.sum()==10
    res.loc[sel,'p_holm']=holm(res.loc[sel,'p_exact'])
    res.to_csv('between.csv',index=False);pd.DataFrame(deletions).to_csv('leave_one_out.csv',index=False)
    print(res[sel][['group','feature','rho','loo_min','loo_max','rho_U','rho_T','p_exact','p_holm']].round(4).to_string(index=False))
    within=[]
    for k in [20,1]:
        t=b[(b.cells>=k)&(b.immune_cells>=k)]
        for (u,s),df in t.groupby(['tumour','sample_id']):
            if len(df)<5:continue
            for key in features+['imm_neg','depth','neg_rate','imm_IDO1_rate']:
                for target in outcomes:
                    within.append(dict(tumour=u,sample_id=s,cut=k,feature=key,target=target,n_fields=len(df),rho=rho(df[key],df[target])))
    q=pd.DataFrame(within);q.to_csv('within_samples.csv',index=False)
    q=q.groupby(['cut','feature','target','tumour'],as_index=False).agg(rho=('rho','median'),n_fields=('n_fields','sum'))
    q.to_csv('within_tumours.csv',index=False)
    out=[]
    for group,t in [('all',q),('noU5',q[q.tumour!='U5'])]:
        for (k,key,target),df in t.groupby(['cut','feature','target']):
            d=df.rho.dropna();nonzero=(d!=0).sum()
            out.append(dict(group=group,cut=k,feature=key,target=target,n=len(d),positive=(d>0).sum(),negative=(d<0).sum(),median=d.median(),q25=d.quantile(.25),q75=d.quantile(.75),sign_p=binomtest((d>0).sum(),nonzero).pvalue if nonzero else np.nan))
    out=pd.DataFrame(out);out.to_csv('within_summary.csv',index=False)
    print(out.query('cut==20 and target=="IDO1_rate" and group=="all"')[['feature','n','positive','median','q25','q75']].round(3).to_string(index=False))
if __name__=='__main__':main()
