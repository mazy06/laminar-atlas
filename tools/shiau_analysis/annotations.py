"""Read the released authors' annotations and create an analysis table, without distance/outcome tests."""
import h5py,numpy as np,polars as pl
from scipy.sparse import csr_matrix
from extract import H5,sha,SHA
from pathlib import Path
import json,re
FOCUS='IDO1 ACTA2 COL1A1 COL1A2 COL3A1 DCN LUM PDGFRA EPCAM KRT8 KRT18 KRT19 KRT7 PTPRC CD3D CD3E CD3G RGS5 PECAM1 IFNG STAT1 CXCL9 CXCL10 CD274'.split()
KEY=['sample_id','fov','cell_ID']
def labels(o,k):
    idx=o[k][:]
    assert idx.min()>=0 and idx.max()<len(o['__categories'][k])
    return np.asarray(o['__categories'][k].asstr()[:],dtype='U')[idx]
def var(h):
    genes=h['var/gene'].asstr()[:].tolist()
    assert len(genes)==len(set(genes))==1009 and set(FOCUS)<=set(genes)
    return genes,labels(h['var'],'probe_type')
def matrix(h,start,end):
    x=h['X'];ind=x['indptr'][start:end+1];sl=slice(ind[0],ind[-1])
    v=x['data'][sl];i=x['indices'][sl]
    assert x.attrs['encoding-type']=='csr_matrix' and len(ind)==end-start+1
    m=csr_matrix((v,i,ind-ind[0]),shape=(end-start,len(h['var/gene'])))
    if not m.has_sorted_indices:m.sort_indices()
    assert m.has_canonical_format
    return m
def main():
    assert sha(H5)==SHA
    h=h5py.File(H5)
    o=h['obs']
    genes,types=var(h)
    assert np.all(types[[genes.index(t) for t in FOCUS]]=='Base')
    rows=pl.DataFrame({k:labels(o,k) for k in ['sample_id','annotation_majortypes','annotation_subtypes','treatment_status']})
    rows=rows.with_columns(pl.Series('cell_label',o['_index'].asstr()[:].tolist()),pl.Series('matrix_row',np.arange(rows.height)),
        *[pl.Series(k,o[k][:]) for k in ['fov','CenterX_local_px','CenterY_local_px','CenterX_global_px','CenterY_global_px','Area','Width','Height','Mean.PanCK','Mean.CD3','Mean.CD45']])
    assert rows.height==717493 and rows['cell_label'].n_unique()==rows.height
    fields=pl.col('cell_label').str.split_exact('_',3)
    rows=rows.with_columns(pl.col('sample_id').str.extract(r'^([TU]\d+)-',1).alias('tumour'),
        fields.struct.field('field_3').cast(pl.Int32).alias('cell_ID'),
        fields.struct.field('field_2').cast(pl.Int32).alias('id_fov'),
        fields.struct.field('field_1').cast(pl.Int32).alias('batch'))
    assert rows['cell_label'].str.contains(r'^c_\d+_\d+_\d+$').all()
    assert (rows['fov']==rows['id_fov']).all() and rows['cell_ID'].min()>0
    assert rows.n_unique(subset=KEY)==rows.height and rows['tumour'].n_unique()==13
    assert rows.n_unique(subset=['batch','sample_id'])==rows['batch'].n_unique()==rows['sample_id'].n_unique()==16
    assert rows.n_unique(subset=['sample_id','fov'])==309 and rows.n_unique(subset=['tumour','treatment_status'])==13
    assert rows.select(pl.col('^Center.*$').is_finite().all()).row(0)==(True,)*4
    rows=rows.drop(['id_fov','batch'])
    totals=[];sub=[];panel={}
    for group in rows.partition_by('sample_id',maintain_order=True):
        sample=group['sample_id'][0]
        lo=int(group['matrix_row'][0]);hi=lo+group.height
        assert int(group['matrix_row'][-1])==hi-1
        m=matrix(h,lo,hi)
        missing=np.isnan(m.data)
        miss=np.bincount(m.indices[missing],minlength=len(genes))
        assert not miss[types!='Spike-in'].any()
        assert np.all((miss==0)|(miss==group.height))
        panel[sample]=int(np.sum((miss==0)&(types!='Negprob')))
        m.data[missing]=0
        assert np.isfinite(m.data).all() and m.data.min()>=0 and np.all(m.data==np.floor(m.data))
        count=np.asarray(m@(types!='Negprob').astype('int64')).astype(np.int32)
        totals.append(count)
        small=m[:,[genes.index(t) for t in FOCUS]].toarray()
        sub.append(small.astype(np.int32))
        print(sample,group.height,panel[sample],min(count),sum(map(int,count)),flush=True)
    s=np.concatenate(sub)
    rows=rows.with_columns(pl.Series('assigned_RNA',np.concatenate(totals)),*[pl.Series(k,s[:,j]) for j,k in enumerate(FOCUS)])
    rows.write_parquet('shiau_cells.parquet',compression='zstd')
    Path('panels.json').write_text(json.dumps(panel,indent=2))
    print(rows.shape,rows['assigned_RNA'].sum(),rows['IDO1'].sum(),(rows['IDO1']>0).sum(),(rows['IDO1']>1).sum())
    h.close()
if __name__=='__main__':main()
