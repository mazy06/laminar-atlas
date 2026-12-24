"""Follow-up checks, chosen after the exploratory type and context summaries."""
from summaries import read,metrics,KEY,FIELD,immune,BAD
from context import rho
import polars as pl,numpy as np,pandas as pd
def compare(name,df,flag1,flag0):
    # Compare groups inside the same fields. For both, weight fields by group 1 RNA.
    parts=[]
    for mask in [flag1,flag0]:
        p=df.filter(mask).group_by(FIELD).agg(pl.len().alias('cells'),pl.col('IDO1','rna960','neg19').sum(),(pl.col('IDO1')>=1).sum().alias('ge1'),(pl.col('IDO1')>=2).sum().alias('ge2')).to_pandas()
        parts.append(p)
    full=parts[0].groupby('tumour').cells.sum()
    together=parts[0].merge(parts[1],on=FIELD,suffixes=('_A','_B'),validate='1:1')
    result=[]
    for u,x in together.groupby('tumour'):
        rec={'comparison':name,'tumour':u,'fields':len(x),'A_all_fields':full[u]}
        weights=x.rna960_A/x.rna960_A.sum()
        for side in ['A','B']:
            col=lambda v:x[v+'_'+side]
            rec.update({side+'_'+v:col(v).sum() for v in ['cells','IDO1','rna960','neg19','ge1','ge2']})
            for k,values in [('rate',1e5*col('IDO1')/col('rna960')),('neg',1e5*col('neg19')/19/col('rna960')),('pct1',100*col('ge1')/col('cells')),('pct2',100*col('ge2')/col('cells'))]:
                rec[side+'_'+k]=np.average(values,weights=weights)
        rec['fold']=rec['A_rate']/rec['B_rate'] if rec['B_rate'] else np.nan
        result.append(rec)
    return result
def run():
    a=read()
    t=pd.read_csv('types.csv')
    dc=pl.col('kind')=='Dendritic (activated)'
    allcmp=compare('DC_vs_Malignant',a,dc,pl.col('mal'))
    allcmp+=compare('DC_vs_other_immune',a,dc,pl.col('immune')&~dc)
    allcmp+=compare('DC_vs_conventional_DC',a,dc,pl.col('kind')=='Dendritic (conventional)')
    # Select by within-field fluorescence intensity and co-detection only. No authors' annotations.
    f=['sample_id','fov']
    b=a.with_columns(*[pl.col('Mean.'+m).quantile(.75,interpolation='linear').over(f).alias(m+'_q') for m in ['CD45','CD3','PanCK']])
    gated=b.filter((pl.col('Mean.CD45')>pl.col('CD45_q'))&(pl.col('Mean.CD3')<=pl.col('CD3_q'))&(pl.col('Mean.PanCK')<=pl.col('PanCK_q')))
    pos=(pl.col('LAMP3')>0)&(pl.col('CCR7')>0)
    neg=(pl.col('LAMP3')==0)&(pl.col('CCR7')==0)
    allcmp+=compare('CD45hi_LAMP3_CCR7_vs_neither',gated,pos,neg)
    allcmp+=compare('CD45hi_LAMP3_vs_none',gated,pl.col('LAMP3')>0,pl.col('LAMP3')==0)
    # PanCK rule with no RNA class for U5
    ck=b.filter((pl.col('Mean.PanCK')>pl.col('PanCK_q'))&(pl.col('Mean.CD3')<=pl.col('CD3_q'))&(pl.col('Mean.CD45')<=pl.col('CD45_q')))
    metrics(ck,KEY).write_csv('panck.csv')
    c=pd.DataFrame(allcmp)
    c.to_csv('same_fields.csv',index=False)
    print(c.groupby('comparison').agg(n=('tumour','size'),A=('A_cells','sum'),min_A=('A_cells','min'),positive=('fold',lambda x:sum(x>1)),med=('fold','median')).round(2).to_string())
    # Diagnostic checks for immune IFNG and controls.
    imm=metrics(a.filter(pl.col('immune')),KEY).to_pandas()
    d=pd.read_csv('context_tumours.csv').set_index('tumour')
    probes=[k for k in a.columns if k.startswith('NegPrb')]
    q=a.filter(pl.col('immune')).group_by('tumour').agg(pl.col(*probes).sum(),(pl.col('IFNG')>0).sum().alias('if_pos'),(pl.col('IFNG')>=2).sum().alias('if_pos2')).to_pandas().set_index('tumour')
    d['IFNG_100cells']=100*d.imm_IFNG/d.immune_cells
    d['IFNG_pct1']=100*q.if_pos/d.immune_cells
    d['IFNG_pct2']=100*q.if_pos2/d.immune_cells
    d['IDO1_100cells']=100*d.IDO1/d.cells
    d['immune_IFNG_over_mean_probe']=d.IFNG_rate/d.imm_neg
    d['mal_IDO1_over_mean_probe']=d.IDO1_rate/d.neg_rate
    d['probe_rank']=1+q[probes].gt(d.imm_IFNG,axis=0).sum(axis=1)
    scores=[]
    for group,z in [('all',d),('noU5',d.drop('U5'))]:
        for first,second in [('IFNG_rate','IDO1_rate'),('IFNG_rate','imm_neg'),('imm_neg','IDO1_rate'),('neg_rate','IDO1_rate'),('IFNG_100cells','IDO1_100cells'),('IFNG_pct1','pct1'),('IFNG_pct2','pct2'),('immune_IFNG_over_mean_probe','mal_IDO1_over_mean_probe'),('immune_IFNG_over_mean_probe','IDO1_rate'),('IFNG_rate','mal_IDO1_over_mean_probe')]:
            scores.append(dict(group=group,x=first,y=second,rho=rho(z[first],z[second])))
        for p in probes:
            scores.append(dict(group=group,x=p,y='IDO1_rate',rho=rho(1e5*q.loc[z.index,p]/z.immune_RNA,z.IDO1_rate)))
    d.reset_index().to_csv('technical.csv',index=False)
    sc=pd.DataFrame(scores);sc.to_csv('diagnostics.csv',index=False)
    print(sc[~sc.x.str.startswith('Neg')].pivot(index=['x','y'],columns='group',values='rho').round(3))
    # No correction is inferred from dividing by the control probes.
    for group,df in sc[sc.x.str.startswith('Neg')].groupby('group'):print(group,df.rho.median(),df.rho.min(),df.rho.max())
    print('independent phenotype CK',pd.read_csv('panck.csv').sort_values('IDO1_rate',ascending=False)[['tumour','cells','IDO1_rate','pct1','pct2']].head(4).round(2).to_string(index=False))
if __name__=='__main__':run()
