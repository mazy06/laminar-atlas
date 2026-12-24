"""Paired descriptive checks. No p-values for a contrast selected after reviewing the data."""
import pandas as pd
import numpy as np
x=pd.read_csv('types.csv')
a=x[x.kind=='Dendritic (activated)'].set_index('tumour')
b=x[x.kind=='Malignant'].set_index('tumour')
assert (a.neg19>0).all() and (b.neg19>0).all()
s=pd.read_csv('same_fields.csv')
r=pd.DataFrame(index=a.index)
for den in ['rna960','cells','neg19']:
    r[den]=(a.IDO1/a[den])/(b.IDO1/b[den])
for col in ['pct1','pct2']:
    r[col]=a[col]-b[col]
for k in s.comparison.unique():
    r[k]=s[s.comparison==k].set_index('tumour').fold
r.to_csv('paired_sensitivities.csv')
rows=[]
for label,z in [('all',r),('noU5',r.drop('U5'))]:
    for k in z.columns:
        v=z[k].dropna()
        null=0 if k in ['pct1','pct2'] else 1
        loo=[v.drop(t).median() for t in v.index]
        rows.append(dict(group=label,measure=k,n=len(v),higher=int((v>null).sum()),median=v.median(),loo_min=min(loo),loo_max=max(loo),null_value=null))
out=pd.DataFrame(rows)
out.to_csv('stability.csv',index=False)
print(out.round(3).to_string(index=False))
assert (r.rna960>1).all() and r.index[r.cells<1].tolist()==['U7']
