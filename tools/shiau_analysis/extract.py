"""Retrieve only the H5AD member of the public Mendeley release. No images."""
from pathlib import Path
import os,hashlib,zipfile,io,subprocess,shutil
URL='https://data.mendeley.com/public-api/zip/kx6b69n3cb/download/1'
START,SIZE=6101394929,6378219909
NAME='PDAC-SMI and co-culture dataset/SMI/raw_meta_data_final.h5ad'
H5=Path('raw_meta_data_final.h5ad')
SHA='7c65c0719d4242dcb4cc6e6d2d5798c4ad7bed64008ac66e791395251f3a4157'
def sha(f):
    with open(f,'rb') as fd:return hashlib.file_digest(fd,'sha256').hexdigest()
class Tail(io.BufferedReader):
    def seek(self,offset,whence=0):
        pos=super().seek(offset-START if whence==0 else offset,whence)
        return pos+START
    def tell(self):
        return super().tell()+START
def main():
    if not H5.exists():
        chunk=Path('annot.zip.part')
        if not chunk.exists() or chunk.stat().st_size!=SIZE-START:
            subprocess.run(['curl','-fsSL','--proto','=https','--range',f'{START}-{SIZE-1}','--max-filesize',str(SIZE-START),'--limit-rate','7M','--retry','2','-o',str(chunk),URL],check=True)
        assert chunk.stat().st_size==SIZE-START
        dst=H5.with_suffix('.h5ad.tmp')
        with Tail(io.FileIO(chunk,'rb')) as stream,zipfile.ZipFile(stream) as z:
            meta=z.getinfo(NAME)
            assert meta.header_offset==START and meta.file_size==300718306
            with z.open(meta) as a,dst.open('wb') as b:shutil.copyfileobj(a,b,1024*1024)
        assert sha(dst)==SHA
        dst.replace(H5)
    assert sha(H5)==SHA
    print(H5,SHA)
if __name__=='__main__':main()
