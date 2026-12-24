"""Bundle the five sections and both languages with on-demand RNA tiles."""
import base64
import gzip
import json
import hashlib
import shutil
from zipfile import ZipFile, ZIP_DEFLATED
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SITE = ROOT / 'docs'


def build():
    package = {}
    files = sorted((SITE / 'guide').glob('*.txt')) + sorted((SITE / 'data').glob('*.bin'))
    for path in files:
        data = path.read_bytes()
        if path.suffix == '.txt':
            data = gzip.compress(data, compresslevel=6, mtime=0)
        package[path.relative_to(SITE).as_posix()] = base64.b64encode(data).decode('ascii')
    template = (SITE / 'etude-v1.html').read_text(encoding='utf-8')
    tag = '<script id="offline" type="application/json">' + json.dumps(package) + '</script>'
    html = template.replace('<!-- OFFLINE_PACKAGE -->', tag)
    result = ROOT / 'dist' / 'succinylation-atlas.html'
    result.parent.mkdir(exist_ok=True)
    # Keep tile reads lazy in file-based browsers. Only the guide and the
    # tiles referenced by its five manifests belong in the portable archive.
    paths = []
    for name in ('10x', 'VR01', 'VR06', 'VR23', 'VR35'):
        with gzip.open(SITE / 'data' / f'detail-{name}.bin', 'rt', encoding='utf-8') as f:
            manifest = json.load(f)
        digest = hashlib.sha256()
        for i, count in enumerate(manifest['sizes']):
            if not count:
                continue
            relative = Path('rna-v1') / name / f'{i}.js'
            data = (SITE / relative).read_bytes()
            digest.update(data)
            destination = result.parent / relative
            destination.parent.mkdir(exist_ok=True, parents=True)
            if not destination.exists() or destination.read_bytes() != data:
                shutil.copyfile(SITE / relative, destination)
            paths.append(relative)
        if digest.hexdigest() != manifest['sha256']:
            raise ValueError(f'RNA tiles differ from the index for {name}')
    result.write_text(html, encoding='utf-8')
    archive = result.with_suffix('.zip')
    with ZipFile(archive, 'w', compression=ZIP_DEFLATED, compresslevel=1) as bundle:
        bundle.write(result, result.name)
        for path in paths:
            bundle.write(result.parent / path, path.as_posix())
    print(archive.name, len(paths), 'tiles')
    print(result.name, result.stat().st_size, 'bytes')


if __name__ == '__main__':
    build()
