"""Cross-check every published score against the guide and verify every view."""
import base64
import gzip
import zlib
import hashlib
import json
import re
from math import isclose
from statistics import mean

from blind_summary import summary as blind_summary
from blind_tour import blind_tours
from research import build as research_data
from banner import banners
from figure import ROOT, SECTIONS, draw, load
from study import figures
from mobile import alternatives
from region_tour import tours
from pair_tour import pair_tours
from section_tour import section_tours
from verona_tour import verona_tours
from vr23_context import context, location_check
from vr23_tour import vr23_tours

SITE = ROOT / 'docs'
BLOCK = re.compile(r'@@BLOC([0-9a-f]{16})@@')


def read_data(name):
    with gzip.open(SITE / 'data' / (name + '.bin'), 'rt', encoding='utf-8') as f:
        return json.load(f)


def guide(section, lang):
    return (SITE / 'guide' / f'{section}-{lang}.txt').read_text(encoding='utf-8')


def check_chart(name, generated):
    published = (ROOT / 'assets' / name).read_text(encoding='utf-8')
    if name.startswith(('regions', 'section-tour', 'verona-tour', 'vr23', 'blind')):
        # Compare actual pixels, even if different zlib builds encode the PNGs differently.
        def unpack(svg):
            parts = svg.split('data:image/png;base64,')
            if name.startswith('blind'):
                assert len(parts)==(9 if 'tour' in name else 5) and svg.count('id="pick-')==272
            elif name.startswith('vr23'):
                assert len(parts)==2 and svg.count('id="same-')==4 and svg.count('id="added-')==143
            elif name.startswith('verona-tour'):
                assert len(parts)==5 and svg.count('id="VR')==148
            else:
                assert len(parts)==2 and svg.count('fill-opacity="0.72549"') == 170
            result = [parts[0]]
            for payload in parts[1:]:
                encoded, tail = payload.split('"', 1)
                png = base64.b64decode(encoded, validate=True)
                palette, image = png.split(b'IDAT', 1)
                result.append((palette[:-4], zlib.decompress(image[:-16]), tail))
            return result
        assert unpack(published) == unpack(generated), name
    else:
        assert published == generated, name


def check_views():
    module = (SITE / 'guide/research.txt').read_text(encoding='utf-8')
    assert module.count('__ATLAS_RESULTS__') == 1
    assert '<details' not in module
    assert all(name in module for name in ('aucPlot', 'swarm', 'cmPlot', 'pair-matrices'))
    assert not re.search(r'<iframe\b|(?:href|src)=[\x22\x27][^\x22\x27:/]+\.html', module, re.I)
    assert read_data('research') == research_data(), 'Run python3 tools/research.py'
    print('Interactive maps, pair grids and data exports match the published evidence.')
    common = read_data('common')
    used = set()
    for section in SECTIONS:
        blocks = {**common, **read_data(section)}
        for key, raw in blocks.items():
            assert hashlib.sha256(raw.encode()).hexdigest()[:16] == key, key
        for lang in ('en', 'fr'):
            markup = guide('start', lang) + guide(section, lang)
            assert markup.count('"__ETUDE_COMMUNE__"') == 1
            assert f'<html lang="{lang}"' in markup
            assert markup.count('class="scope-control"') == 1
            assert 'href="#s14" data-tab="laminar"' in markup
            for anchor in ('shiau', 'shiau-charts', 'phase-2', 'phase-3', 'debut', 'chercheur', 'articles', 'newman', 'newman-etude', 'newman-preuves',
                           'newman-limites', 'animation-newman', 'nwPlay', 's1', 's14', 'perspectives', 'vrStudy',
                           's5', 's7', 'animation-sirt5', 'atlas', 'gain', 'diagnostic', 'generalisation',
                           'verone', 'annotations', 'cosmx80', 'conclusion', 'sources',
                           'study-scale', 'rank-pairs-slot', 'study-explorer-slot', 'verona-pattern-slot',
                           'vr23-slot', 'study-next', 'study-conclusion'):
                assert f'id="{anchor}"' in markup, (section, lang, anchor)
            assert markup.count('<span>Phase ') == 4
            assert markup.index('id="shiau"') < markup.index('id="phase-3"') < markup.index('id="perspectives"') < markup.index('id="conclusion"')
            assert markup.count('class="paper-portrait"') == 3
            assert markup.count('id="people-track"') == markup.count('id="carina-shiau"') == 1
            assert all(f'data-person="{name}"' in markup for name in ('Issam Ben-Sahra','Alice Newman','Carina Shiau'))
            assert '39227743' in markup and 'href="#carina-shiau"' in markup
            assert markup.count('data-nw-index=') == 4
            assert 'Alice Clare Newman' in markup and 'PMC8189438/#fig5' in markup
            assert '<details' not in markup
            assert 'id="confusions"' in markup
            # Verify the interactive confusion matrix against the section's raw counts.
            analysis = json.JSONDecoder().raw_decode(markup.split('\n const R=')[-1])[0]
            assert sorted(m['size'] for m in analysis['erreurs']) == [8, 16, 32, 64, 128]
            for m in analysis['erreurs']:
                for key in ('all', 'core', 'mixed', 'tf'):
                    counts = m[key]
                    assert sum(map(sum, counts)) == sum(sum(row[:16]) for row in counts[:16])
                all_bins = m['all']
                assert m['n'] == sum(map(sum, all_bins))
                assert isclose(sum(row[i] for i, row in enumerate(all_bins)) / m['n'], m['acc'], abs_tol=1e-8)
            keys = set(BLOCK.findall(markup))
            assert keys and keys <= blocks.keys(), (section, lang, keys - blocks.keys())
            used.update(keys)
    assert common.keys() <= used
    assert (SITE / 'etude-v1.html').read_text(encoding='utf-8').count('<!-- OFFLINE_PACKAGE -->') == 1
    print('All ten section and language combinations resolve.')


def scores_10x(lang):
    data = guide('10x', lang).split('const updateGainMap=(()=>{', 1)[1].split('const maps=', 1)[1]
    maps = json.JSONDecoder().raw_decode(data)[0]
    return next(m['rows'] for m in maps if m['axis'] == 0 and m['gap'] == 128)


def check_scores():
    study = read_data('study')
    groups = load()
    assert set(groups) == set(SECTIONS)
    original = scores_10x('en')
    assert original == scores_10x('fr')
    counts = []
    for section in SECTIONS:
        rows = groups[section]
        reference = original if section == '10x' else study['analyses']['spatial']['cas'][section]['zones']
        by_id = {r['zone']: r for r in reference}
        assert len(rows) == len(reference) == len(by_id)
        assert {r['region'] for r in rows} == set(by_id)
        for row in rows:
            source = by_id[row['region']]
            assert int(row['near']) == source['proches'] >= 5
            assert int(row['far']) == source['eloignees'] >= 5
            a, b = row['auc_baseline'], row['auc_with_color']
            assert 0 <= a <= 1 and 0 <= b <= 1
            assert a == source.get('auc_ref', source.get('ref'))
            assert b == source.get('auc_avec_couleur', source.get('complet'))
            assert isclose(b - a, row['delta_auc'], abs_tol=1e-12)
        counts.append(len(rows))
        n = sum(r['delta_auc'] > 0 for r in rows)
        avg = mean(r['delta_auc'] for r in rows)
        print(f'{section:5} {n:3}/{len(rows):3} improved    mean change {avg:+.4f}')
    assert counts == [170, 29, 71, 4, 44]
    regions = [row for rows in groups.values() for row in rows]
    improved = sum(row['delta_auc'] > 0 for row in regions)
    declined = sum(row['delta_auc'] < 0 for row in regions)
    assert (improved, declined, len(regions) - improved - declined) == (256, 54, 8)
    baseline = mean(row['auc_baseline'] for row in regions)
    color = mean(row['auc_with_color'] for row in regions)
    for lang in ('fr', 'en'):
        start = guide('start', lang)
        finding = start.split('<p class="finding">', 1)[1].split('</p>', 1)[0]
        assert list(map(int, re.findall(r'\d+', finding))) == [
            improved, len(regions), round(color * 100), 100, round(baseline * 100)
        ]
        result = start.split('<p class="trial-result">', 1)[1].split('</p>', 1)[0]
        assert all(f'{value:.3f}' in result.replace(',', '.') for value in (baseline, color))
    print('Both study introductions match the regional AUC scores.')
    assert len(study['cosmx80']['cases']) == 80
    assert sum(map(len, study['cosmx80']['cases'].values())) == 297
    check_chart('regions.svg', draw(groups))
    print('All 318 regional scores and the README figure match the guide.')


if __name__ == '__main__':
    from shiau import check as check_shiau
    check_shiau()
    check_views()
    check_scores()
    from check_cosmx import check as check_cosmx
    check_cosmx()
    print('CosMx RNA counts checked for 80 fields, 297 regions, six marker and threshold combinations and 19 probes.')
    readme = (ROOT / 'README.md').read_text(encoding='utf-8')
    for name, rendered in banners().items():
        assert f'/assets/{name}"' in readme
        check_chart(name, rendered)
    print('Both animated banners match the 10x cell data and regional scores.')
    for name, rendered in tours().items():
        assert f'/assets/{name}"' in readme
        check_chart(name, rendered)
    print('Both regional animations match the 170 scores and D05 cell links.')
    for name, rendered in pair_tours().items():
        assert f'/assets/{name}"' in readme
        check_chart(name, rendered)
    print('D04 and D05 animations match the ring averages and all 989 pair comparisons.')
    section_charts, section_csv = section_tours()
    for name, rendered in section_charts.items():
        assert f'/assets/{name}"' in readme
        check_chart(name, rendered)
    assert (ROOT / 'results/10x-color-vs-ring.csv').read_text(encoding='utf-8') == section_csv
    assert 'results/10x-color-vs-ring.csv' in readme
    print('All 170 regions, 16 exceptions and the split-cell summaries match both guide editions.')
    verona_charts, verona_csvs = verona_tours()
    for name, rendered in verona_charts.items():
        assert f'/assets/{name}"' in readme
        check_chart(name, rendered)
    for name, csv_text in verona_csvs.items():
        assert f'results/{name}' in readme
        assert (ROOT / 'results' / name).read_text(encoding='utf-8') == csv_text
    print('Four Verona maps, three training designs and 148 regional comparisons match the guide.')
    for name,value in {**context(),'vr23-locations.csv':location_check()}.items():
        assert (ROOT/'results'/name).read_text(encoding='utf-8') == value
    for name,rendered in vr23_tours().items():
        assert f'/assets/{name}"' in readme
        check_chart(name, rendered)
    print('VR23 eligibility, profiles, four original locations and 143 additional regions verified.')
    assert (ROOT/'results/blind-yield.csv').read_text(encoding='utf-8') == blind_summary()
    for name,rendered in blind_tours().items():
        assert f'/assets/{name}"' in readme
        check_chart(name, rendered)
    print('Blind review verified for 1,088 Verona and 272 separate 10x squares, all controls and four SVGs.')
    wide = figures()
    for name, rendered in {**wide, **alternatives(wide)}.items():
        check_chart(name, rendered)
    print('Study graphics and mobile alternatives match the supplied data.')
