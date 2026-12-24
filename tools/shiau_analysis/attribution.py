"""Arithmetic attribution, per-type and per-field stability. These are descriptive comparisons."""
import pandas as pd,numpy as np
from summaries import BAD
def run():
    x=pd.read_csv('types.csv')
    a=x[~x.kind.isin(BAD)]
    u=a[a.tumour=='U5'].set_index('kind')
    f=pd.read_csv('mal_fields.csv')
    sub=pd.read_csv('subtypes.csv')
    d=pd.read_csv('mal_tumours.csv').set_index('tumour')
    s=pd.read_csv('sample_types.csv')
    conf=pd.read_csv('samples.csv')
    c=s.merge(conf[['sample_id','panel']],on='sample_id',validate='m:1')
    stages=[];parts=[]
    for group,filter0 in [('all_other',a.tumour!='U5'),('untreated_other',(a.tumour!='U5')&(a.treatment_status=='Untreated'))]:
        r=a[filter0]
        rates=r.groupby('kind').IDO1_rate.mean()
        ref=r.groupby('tumour')[['rna960','IDO1','cells']].sum()
        # Aggregate reference tumour rates equally, then use U5 RNA allocation by type.
        theo=(u.rna960*rates.reindex(u.index)/100000)
        assert theo.notna().all()
        contributions=u[['rna960','cells','IDO1','IDO1_rate']].copy()
        contributions['ref_rate']=rates;contributions['reference']=group
        contributions['expected']=theo;contributions['difference']=u.IDO1-theo
        parts.append(contributions.reset_index())
        expected_all=(ref.IDO1/ref.rna960).mean()*u.rna960.sum()
        stages.append(dict(reference=group,n=len(ref),u5cells=u.cells.sum(),u5common=u.rna960.sum(),observed=u.IDO1.sum(),
            mean_counts=ref.IDO1.mean(),mean_total_rna=ref.rna960.mean(),expected_volume=expected_all,
            expected_volume_and_mix=theo.sum(),mal_expected=theo['Malignant'],mal_observed=u.loc['Malignant','IDO1'],
            share_malignant_excess=(u.loc['Malignant','IDO1']-theo['Malignant'])/(u.IDO1.sum()-theo.sum())))
    pd.concat(parts).to_csv('type_contributions.csv',index=False)
    pd.DataFrame(stages).to_csv('decomposition.csv',index=False)
    print(pd.DataFrame(stages).round(2).to_string(index=False))
    result=[]
    for t,df in f.groupby('tumour'):
        val=1e5*(df.IDO1.sum()-df.IDO1)/(df.rna960.sum()-df.rna960)
        b=sub[(sub.kind=='Malignant')&(sub.tumour==t)&(sub['sub']=='BSL')]
        b=b.iloc[0] if len(b) else None
        result.append(dict(tumour=t,fields=len(df),min_cells=df.cells.min(),max_cell_count=df.cells.max(),n_mal=df.cells.sum(),IDO1=df.IDO1.sum(),
         top_field_pct=df.IDO1.max()*100/df.IDO1.sum(),min_rate=df.IDO1_rate.min(),max_rate=df.IDO1_rate.max(),median_field=df.IDO1_rate.median(),
         rate=1e5*df.IDO1.sum()/df.rna960.sum(),leave_field_min=val.min(),leave_field_max=val.max(),BSL_rate=b.IDO1_rate if b is not None else np.nan,
         BSL_cells=b.cells if b is not None else 0,BSL_pct=100*b.cells/df.cells.sum() if b is not None else 0))
    df=pd.DataFrame(result);df.to_csv('mal_robustness.csv',index=False)
    print(df.query('tumour in ["U5","U7"]').round(2).to_string(index=False))
    print(c.query('panel==990 and treatment_status=="Untreated" and kind=="Malignant"')[['sample_id','cells','IDO1_rate','neg_rate']].round(2).to_string(index=False))
    cols=[]
    for name,q in [('all',a),('noU5',a.query('tumour!="U5"'))]:
        for kind,g in q.groupby('kind'):
            cols.append(dict(group=name,kind=kind,tumours=len(g),cells=g.cells.sum(),min_cells=g.cells.min(),IDO1=g.IDO1.sum(),ge1=g.ge1.sum(),ge2=g.ge2.sum(),
              median=g.IDO1_rate.median(),q25=g.IDO1_rate.quantile(.25),q75=g.IDO1_rate.quantile(.75),
              med_pct1=g.pct1.median(),med_pct2=g.pct2.median(),pooled=1e5*g.IDO1.sum()/g.rna960.sum()))
    pd.DataFrame(cols).to_csv('type_summary.csv',index=False)
    y=x[x.kind=='Dendritic (activated)'].set_index('tumour')
    ratio=y.IDO1_rate/d.IDO1_rate
    paired=pd.DataFrame(dict(DC=y.IDO1_rate,Malignant=d.IDO1_rate,fold=ratio,diff_pct1=y.pct1-d.pct1,diff_pct2=y.pct2-d.pct2,neg_fold=y.neg_rate/d.neg_rate))
    paired.to_csv('paired_dc.csv');print('DC',y.cells.sum(),y.IDO1.sum(),ratio.median(),ratio.drop('U5').median(),d.IDO1_rate.median(),d.IDO1_rate.drop('U5').median())
    print('paired medians after a single deletion',min(ratio.drop(k).median() for k in ratio.index),max(ratio.drop(k).median() for k in ratio.index))
    print('malignant share U5',d.loc['U5','IDO1']/76598,'of typed',d.loc['U5','IDO1']/u.IDO1.sum())
    print('BSL',df.sort_values('BSL_rate',ascending=False)[['tumour','BSL_cells','BSL_rate','BSL_pct']].round(2).head(6).to_string(index=False))
if __name__=='__main__':run()
