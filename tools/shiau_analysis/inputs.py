"""Build the analysis file from the verified Shiau v1 cell table and original H5AD."""
from pathlib import Path
import numpy as np, polars as pl, h5py, hashlib, csv
from scipy.sparse import csr_matrix
import sys
sha='7c65c0719d4242dcb4cc6e6d2d5798c4ad7bed64008ac66e791395251f3a4157'
def load(root):
    h5=root/'raw_meta_data_final.h5ad'
    with h5.open('rb') as f:assert hashlib.file_digest(f,'sha256').hexdigest()==sha
    d=pl.read_parquet(root/'shiau_cells.parquet').sort('matrix_row')
    assert d.height==717493 and np.array_equal(d['matrix_row'].to_numpy(),np.arange(d.height))
    assert d.n_unique(subset=['sample_id','fov','cell_ID'])==d.height
    cols=['tumour','treatment_status','sample_id','fov','cell_ID','annotation_majortypes','annotation_subtypes','IDO1','ACTA2','IFNG','STAT1','CXCL9','CXCL10','CD274','assigned_RNA','CenterX_local_px','CenterY_local_px','Mean.PanCK','Mean.CD3','Mean.CD45','Area']
    data=[]
    with h5py.File(h5) as h:
        x=h['X'];g=h['var/gene'].asstr()[:].tolist()
        types=h['var/__categories/probe_type'].asstr()[:][h['var/probe_type'][:]]
        base=np.where(types=='Base')[0];neg=np.where(types=='Negprob')[0];extra=np.where(types=='Spike-in')[0]
        assert [len(base),len(neg),len(extra)]==[960,19,30]
        assert np.array_equal(h['obs/_index'].asstr()[:],d['cell_label'].to_numpy())
        additional=['LAMP3','CCR7','CD83','HLA-DRA','ITGAX']
        targets=['IDO1','ACTA2','IFNG','STAT1','CXCL9','CXCL10','CD274']
        assert all(g.index(t) in base for t in targets+additional)
        controls=[g[i]for i in neg]
        for df in d.partition_by("sample_id",maintain_order=True):
            start=int(df['matrix_row'][0]);end=start+df.height
            assert df['matrix_row'][-1]==end-1
            q=x['indptr'][start:end+1];sl=slice(q[0],q[-1])
            v=x['data'][sl];i=x['indices'][sl]
            assert np.all(np.isin(i[np.isnan(v)],extra))
            panel=960 if np.isnan(v).any() else 990
            assert np.isnan(v).sum()==(990-panel)*len(df)
            v[np.isnan(v)]=0
            m=csr_matrix((v.astype('int32'),i,q-q[0]),shape=(df.height,len(g)))
            c=np.asarray(m[:,base].sum(1)).ravel()
            e=np.asarray(m[:,extra].sum(1)).ravel()
            n=m[:,neg].toarray()
            assert np.array_equal(c+e,df['assigned_RNA'].to_numpy())
            assert np.array_equal(m[:,[g.index(t) for t in targets]].toarray(),df.select(targets).to_numpy())
            markers=m[:,[g.index(t) for t in additional]].toarray()
            data.append(df.select(cols).with_columns(*[pl.Series(k,markers[:,j]) for j,k in enumerate(additional)],pl.Series('rna960',c),pl.Series('neg19',n.sum(1)),pl.lit(panel).alias('panel'),*[pl.Series(k,n[:,j]) for j,k in enumerate(controls)]))
    a=pl.concat(data)
    assert a['IDO1'].sum()==147226 and a['neg19'].sum()==680600 and a['assigned_RNA'].sum()==321219682
    print(a.shape,a['rna960'].sum(),a['rna960'].min(),a['rna960'].max())
    a.write_parquet('analysis_input.parquet',compression='zstd')
if __name__=='__main__':load(Path(sys.argv[1]) if len(sys.argv)>1 else Path('..'))
