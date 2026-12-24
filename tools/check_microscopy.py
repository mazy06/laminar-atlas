"""Verify the transcript tiles and both moving-window displays without a model."""
import base64
import gzip
import hashlib
import json
import struct
from pathlib import Path

SITE = Path(__file__).resolve().parents[1] / 'docs'
SECTIONS = ('10x', 'VR01', 'VR06', 'VR23', 'VR35')


def check_windows(index, grid):
    """Repeat the spatial sums independently with a summed-area table."""
    w, h = 256, index['height']
    prefix = [[0] * (w + 1) for _ in range(h + 1)]
    for y, row in enumerate(grid):
        running = 0
        for x, count in enumerate(row):
            running += count
            prefix[y + 1][x + 1] = prefix[y][x + 1] + running
    mask = base64.b64decode(index['mask'], validate=True)
    assert mask == bytes(n > 0 for row in grid for n in row)
    for size in (16, 32):
        rgb, counts = (base64.b64decode(s, validate=True) for s in index['layers'][str(size)])
        r = size // 16
        assert len(rgb) == (w + 1) * (h + 1) * 3
        assert len(counts) == (w + 1) * (h + 1) * 2
        for y in range(h + 1):
            top, bottom = prefix[max(y-r, 0)], prefix[min(y+r, h)]
            for x in range(w + 1):
                a, b = max(0, x-r), min(w, x+r)
                expected = bottom[b] - bottom[a] - top[b] + top[a]
                k = y * (w + 1) + x
                assert struct.unpack_from('<H', counts, 2*k)[0] == expected, (size, x, y)
                if not expected:
                    assert rgb[3*k:3*k+3] == bytes(3)


def check_section(name):
    with gzip.open(SITE / 'data' / f'detail-{name}.bin', 'rt', encoding='utf-8') as f:
        index = json.load(f)
    assert index['id'] == name and len(index['sizes']) == 288
    digest = hashlib.sha256()
    grid = [[0] * 256 for _ in range(index['height'])]
    all_counts = [0] * len(index['labels'])
    kept_counts = all_counts.copy()
    ngenes = len(index['genes'])
    controls = set(index['controls'])
    for i, count in enumerate(index['sizes']):
        if not count:
            continue
        data = (SITE / 'rna-v1' / name / f'{i}.js').read_bytes()
        digest.update(data)
        start = f'window.rnaV1("{name}",{i},"'.encode()
        assert data.startswith(start) and data.endswith(b'");\n')
        raw = gzip.decompress(base64.b64decode(data[len(start):-4], validate=True))
        assert struct.unpack_from('<4sII', raw) == (b'RN01', i, count)
        assert len(raw) == 1548 + 5*count
        lengths = struct.unpack_from('<256H', raw, 12)
        colors = struct.unpack_from('<256I', raw, 524)
        assert sum(lengths) == count
        labels = iter(struct.iter_unpack('<H', raw[1548:1548+count*2]))
        for j, n in enumerate(lengths):
            kept = 0
            for _ in range(n):
                meta = next(labels)[0]
                gene, group = meta & 1023, (meta >> 10) & 31
                assert gene < ngenes
                all_counts[group] += 1
                if meta < 32768:
                    assert gene not in controls
                    kept_counts[group] += 1
                    kept += 1
            assert bool(colors[j]) == bool(kept)
            if kept:
                grid[(i//16)*16 + j//16][(i%16)*16 + j%16] = kept
    assert digest.hexdigest() == index['sha256']
    assert all_counts == index['counts'] and sum(all_counts) == index['total']
    assert kept_counts == index['retained'] and sum(kept_counts) == index['encoded']
    check_windows(index, grid)
    print(name, sum(kept_counts), 'encoded of', sum(all_counts), 'detections')
    return sum(kept_counts), sum(all_counts)


if __name__ == '__main__':
    totals = [check_section(name) for name in SECTIONS]
    assert tuple(map(sum, zip(*totals))) == (21132618, 24434232)
    print('All tile checksums, counts, support masks and moving-window counts match.')
