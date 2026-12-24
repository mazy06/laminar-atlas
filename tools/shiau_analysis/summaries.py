from pathlib import Path
import numpy as np, polars as pl
G=['IDO1','IFNG','STAT1','CXCL9','CXCL10','CD274']
immune=['B','CD4+ T','CD8+ T','Dendritic (activated)','Dendritic (conventional)','Dendritic (plasmacytoid)','Macrophage','Mast','Natural killer','Neutrophil','Plasma','Treg']
untyped=['Noise','uninformative_EVEN']
BAD=['Noise','uninformative_EVEN']
KEY=['tumour','treatment_status']
FIELD=KEY+['sample_id','fov']
def read():
    a=pl.read_parquet('analysis_input.parquet').rename({'annotation_majortypes':'kind','annotation_subtypes':'sub'})
    assert a.height==717493 and a.n_unique(subset=['sample_id','fov','cell_ID'])==a.height
    assert a.filter(pl.col('kind').is_in(BAD)).height==34873
    assert a['IDO1'].sum()==147226 and a['rna960'].sum()==318112538
    a=a.with_columns(pl.col('kind').is_in(immune).alias('immune'),(pl.col('kind')=='Malignant').alias('mal'),(~pl.col('kind').is_in(BAD)).alias('typed'))
    return a
def metrics(a,group):
    r=a.group_by(group).agg(
      pl.len().alias('cells'),pl.struct(['sample_id','fov']).n_unique().alias('fields'),pl.col('rna960','assigned_RNA','neg19',*G).sum(),
      (pl.col('IDO1')>=1).sum().alias('ge1'),(pl.col('IDO1')>=2).sum().alias('ge2'),
      pl.col('rna960').median().alias('median_RNA'),pl.col('Area').median().alias('median_area'),
      pl.col('Mean.CD3').median().alias('median_CD3'),pl.col('Mean.CD45').median().alias('median_CD45'),
      pl.col('Mean.PanCK').median().alias('median_PanCK'))
    return r.with_columns(*[(pl.col(k)*100000.0/pl.col('rna960')).alias(k+'_rate')for k in G],
      (pl.col('neg19')*(100000./19)/pl.col('rna960')).alias('neg_rate'),(pl.col('rna960')/pl.col('cells')).alias('depth'),
      *[(100.*pl.col('ge'+i)/pl.col('cells')).alias('pct'+i) for i in ['1','2']]).sort(group)
def main():
    a=read()
    assert a['sample_id'].n_unique()==16 and a['tumour'].n_unique()==13
    for name,group in [('tumours',KEY),('samples',KEY+['sample_id','panel']),('types',KEY+['kind']),('subtypes',KEY+['kind','sub']),('sample_types',KEY+['sample_id','kind']),('field_types',FIELD+['kind']),('fields',FIELD)]:
        metrics(a,group).write_csv(name+'.csv')
    for name,mask in [('mal',pl.col('mal')),('immune',pl.col('immune')),('typed',pl.col('typed')),('nonmal',pl.col('typed')&~pl.col('mal'))]:
        for level,group in [('tumours',KEY),('fields',FIELD),('samples',KEY+['sample_id'])]:
            metrics(a.filter(mask),group).write_csv(name+'_'+level+'.csv')
    neg=[k for k in a.columns if k.startswith('NegPrb')]
    assert len(neg)==19
    for name,dat in [('all',a),('mal',a.filter(pl.col('mal')))]:
        dat.group_by(KEY).agg(pl.col(*neg,'IDO1','rna960').sum()).sort(KEY).write_csv('probes_'+name+'.csv')
    print(metrics(a,KEY).select('tumour','cells','rna960','depth','IDO1','IDO1_rate','neg_rate','pct1','pct2').rows())
if __name__=='__main__':main()
