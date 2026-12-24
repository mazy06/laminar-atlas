"""Read the same cell footprints and coordinates as Figure 15C in the guide."""
import base64
import gzip
import html
import json
import math
import re
import struct
import zlib
from functools import lru_cache
from pathlib import Path

SITE = Path(__file__).resolve().parents[1] / 'docs'
WIDTH, HEIGHT = 2048, 2184


def packed(name):
    with gzip.open(SITE / 'data' / (name + '.bin'), 'rt', encoding='utf-8') as f:
        return json.load(f)


def cells(section):
    page = (SITE / 'guide' / (section + '-en.txt')).read_text(encoding='utf-8')
    data = page.split('const DATA = ', 1)[1].split(';\n', 1)[0]
    blocks = {**packed('common'), **packed(section)}
    data = re.sub(r'@@BLOC([0-9a-f]{16})@@', lambda m: blocks[m[1]], data)
    return json.JSONDecoder().raw_decode(html.unescape(data))[0]['sections']['pl']['layers']['cells']


def region_map():
    text = (SITE / 'guide/10x-en.txt').read_text(encoding='utf-8')
    start = text.split('const updateGainMap=(()=>{', 1)[1].split('const maps=', 1)[1]
    maps = json.JSONDecoder().raw_decode(start)[0]
    return next(m for m in maps if m['axis'] == 0 and m['gap'] == 128)


def region_scores():
    return region_map()['rows']


def _footprint(rows, xs, ys, shade):
    """Fill a polygon at its cell center plus the half-micron vertex offsets."""
    left = max(0, math.ceil(min(ys) - .5))
    stop = min(HEIGHT, math.ceil(max(ys) - .5))
    crossing = [[] for _ in range(stop - left)]
    for j in range(len(xs)):
        x0, y0, x1, y1 = xs[j-1], ys[j-1], xs[j], ys[j]
        if y0 == y1:
            continue
        if y0 > y1:
            x0, y0, x1, y1 = x1, y1, x0, y0
        slope = (x1 - x0) / (y1 - y0)
        for y in range(max(left, math.ceil(y0 - .5)), min(stop, math.ceil(y1 - .5))):
            crossing[y-left].append(x0 + (y + .5 - y0) * slope)
    for j, points in enumerate(crossing):
        points.sort()
        for start, end in zip(points[::2], points[1::2]):
            a, b = max(0, math.ceil(start - .5)), min(WIDTH, math.ceil(end - .5))
            if b > a:
                rows[left+j][a:b] = shade * (b-a)


def _chunk(name, data):
    return struct.pack('>I', len(data)) + name + data + struct.pack('>I', zlib.crc32(name + data))


@lru_cache(maxsize=1)
def section_background():
    """Rasterize all 51,671 cell footprints in the overview's grayscale palette."""
    sample = cells('10x')
    assert sample['n'] == 51671
    rows = [bytearray(WIDTH) for _ in range(HEIGHT)]
    for x, y, p, color in zip(sample['x'], sample['y'], sample['p'], sample['c']):
        red, green, blue = bytes.fromhex(color)
        shade = math.floor(58.5 + .61 * (.30*red + .59*green + .11*blue))
        if p and len(p) >= 6:
            xs = [x + a/2 for a in p[::2]]
            ys = [y + b/2 for b in p[1::2]]
        else:
            xs = [x + 5.5*math.cos(k*math.pi/12) for k in range(24)]
            ys = [y + 5.5*math.sin(k*math.pi/12) for k in range(24)]
        _footprint(rows, xs, ys, bytes([shade]))
    palette = bytes((17, 23, 33)) + b''.join(bytes([v, min(v+3,255), min(v+8,255)]) for v in range(1,256))
    pixels = b''.join(b'\0' + row for row in rows)
    png = (b'\x89PNG\r\n\x1a\n' + _chunk(b'IHDR', struct.pack('>IIBBBBB', WIDTH, HEIGHT, 8, 3, 0, 0, 0))
           + _chunk(b'PLTE', palette) + _chunk(b'IDAT', zlib.compress(pixels, 7)) + _chunk(b'IEND', b''))
    return base64.b64encode(png).decode('ascii')
