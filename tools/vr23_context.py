"""Reconstruct the VR23 sampling frame and compare RNA-derived labels and locations."""
from collections import Counter, defaultdict
import csv
import io
import json
from itertools import combinations
from math import comb, isclose
from statistics import mean, median

from figure import ROOT
from tissue import WIDTH, HEIGHT, cells, packed

PATIENTS = ('VR01','VR06','VR23','VR35')
METHODS = ('transfer','profile')


def zone(x,y):
    return chr(65+x//1280)+f'{1+y//1280:02d}'


def eligible(points, target, neighbors):
    """Count eligible regions. A fibroblast cannot also serve as its own target."""
    buckets = defaultdict(list)
    for (x,y),role in zip(points,neighbors):
        if role=='F':
            buckets[x//200,y//200].append((x,y))
    counts = defaultdict(lambda: [0,0])
    for (x,y),role,other in zip(points,target,neighbors):
        if role!='T' or other=='F' or not (600<=x<WIDTH*10-600 and 600<=y<HEIGHT*10-600):
            continue
        close = any((x-a)**2+(y-b)**2 <= 200**2
                    for i in range(x//200-1,x//200+2) for j in range(y//200-1,y//200+2)
                    for a,b in buckets.get((i,j),()))
        counts[zone(x,y)][0 if close else 1] += 1
    return counts


def as_csv(rows):
    out = io.StringIO()
    writer = csv.DictWriter(out,fieldnames=rows[0],lineterminator='\n')
    writer.writeheader()
    writer.writerows(rows)
    return out.getvalue()


def quartile_change(rows, covariate, score):
    # Quartiles are computed within patient. Keep ties at the two cutoffs.
    ordered = sorted(row[covariate] for row in rows)
    k = (len(ordered)-1)//4
    low, high = ordered[k], ordered[-k-1]
    assert high>low
    a = [r[score] for r in rows if r[covariate]<=low]
    b = [r[score] for r in rows if r[covariate]>=high]
    return len(a),len(b),mean(a),mean(b),mean(b)-mean(a)


def context():
    codes = json.loads((ROOT/'results/verona-profile-codes.json').read_text(encoding='utf-8'))
    study = packed('study')
    audit = study['audit']
    tables, sensitivity, regions, local = [], [], [], []
    for p in PATIENTS:
        layer = cells(p)
        pts = [(round(10*x),round(10*y)) for x,y in zip(layer['x'],layer['y'])]
        names = [layer['lk'][i] for i in layer['li']]
        labels = {'transfer': ''.join({'Tumor Cells':'T','CFTR- Tumor Cells':'T','Fibroblasts':'F',
                                      'T Cells':'C'}.get(v,'O') for v in names),
                  'profile':codes[p]}
        assert len(pts)==len(codes[p])==layer['n']
        qc = audit['qc'][p]
        for ch, key in [('T','tumor'),('F','caf')]:
            a,b = [{i for i,t in enumerate(k) if t==ch} for k in labels.values()]
            assert [len(a),len(b),len(a&b),len(a|b)]==qc[key]
        tiles = audit['tiles']['spatial'][p]
        other = audit['tiles']['externe'][p]
        for tumor in METHODS:
            for fibro in METHODS:
                c = eligible(pts,labels[tumor],labels[fibro])
                possible = {k:v for k,v in c.items() if sum(v)>=10}
                scored = {k:v for k,v in possible.items() if min(v)>=5}
                sensitivity.append(dict(patient=p,tumor_rule=tumor,fibroblast_rule=fibro,
                    eligible_targets=sum(map(sum,c.values())),at_least_ten=len(possible),
                    too_few_near=sum(v[0]<5 for v in possible.values()),
                    too_few_far=sum(v[1]<5 for v in possible.values()),scored=len(scored)))
                if tumor==fibro:
                    rule = 'transfer' if tumor=='transfer' else 'graph'
                    assert scored=={k:v[rule][1:] for k,v in tiles.items() if rule in v}
        total = Counter(zone(x,y) for x,y in pts)
        t_cells = {m:Counter(zone(x,y) for (x,y),r in zip(pts,labels[m]) if r=='C') for m in METHODS}
        window = dict(patient=p,cells=len(pts),median_transcripts=median(layer['t']),
                      transferred_tumor=qc['tumor'][0],profile_tumor=qc['tumor'][1],both_tumor=qc['tumor'][2],
                      ductal_to_profile_tumor=sum(n=='Ductal' and t=='T' for n,t in zip(names,codes[p])),
                      transferred_fibroblasts=qc['caf'][0],profile_caf=qc['caf'][1],
                      transferred_T_cells=labels['transfer'].count('C'),profile_cytotoxic_T=codes[p].count('C'),
                      shared_targets=qc['anchors'],changed_proximity=qc['changed'])
        tables.append(window)
        sample = []
        for z, data in sorted(tiles.items()):
            if 'graph' not in data:
                continue
            gain,n,f = data['graph']
            row = dict(patient=p,region=z,near=n,far=f,profile_gain=gain,profile_other_patients_gain=other[z]['graph'][0],
                       transfer_gain=data['transfer'][0] if 'transfer' in data else '',
                       all_cells=total[z],transfer_T_fraction=t_cells['transfer'][z]/total[z],
                       profile_cytotoxic_T_fraction=t_cells['profile'][z]/total[z])
            sample.append(row)
        regions.extend(sample)
        assert isclose(mean(r['profile_gain'] for r in sample),audit['results']['graph_spatial'][p]['gain'])
        for marker in ('transfer_T_fraction','profile_cytotoxic_T_fraction'):
            for metric in ('profile_gain','profile_other_patients_gain'):
                l,h,a,b,d = quartile_change(sample,marker,metric)
                local.append(dict(patient=p,cell_fraction=marker,metric=metric,low_n=l,high_n=h,
                                  low_gain=a,high_gain=b,high_minus_low=d))
    assert len(regions)==537
    return {'verona-composition.csv':as_csv(tables),'verona-eligibility.csv':as_csv(sensitivity),
            'verona-profile-regions.csv':as_csv(regions),'verona-t-cell-check.csv':as_csv(local)}


def location_check():
    """Compare the original locations to all four-location means under the profile rule."""
    from bisect import bisect_right
    study = packed('study')['audit']
    out = []
    for mode,name in [('spatial','within_patient'),('externe','other_patients')]:
        tiles = study['tiles'][mode]['VR23']
        values = [v['graph'][0] for v in tiles.values() if 'graph' in v]
        common = [v['graph'][0] for v in tiles.values() if 'transfer' in v and 'graph' in v]
        extra = [v['graph'][0] for v in tiles.values() if 'transfer' not in v and 'graph' in v]
        assert (len(values),len(common),len(extra))==(147,4,143)
        assert isclose(mean(common),study['results']['matched_graph_'+mode]['VR23']['gain'])
        # Sort the individual gains and count the admissible fourth indices for each triple.
        v = sorted(values)
        target = sum(common)
        count = sum(bisect_right(v,target+4e-12-v[i]-v[j]-v[k],k+1)-(k+1)
                    for i,j,k in combinations(range(len(values)-1),3))
        n = comb(len(values),4)
        out.append(dict(training=name,original_four_gain=mean(common),additional_143_gain=mean(extra),
                        all_147_gain=mean(values),quartets=n,at_or_below=count,fraction=count/n))
    return as_csv(out)


if __name__ == '__main__':
    files = context()
    files['vr23-locations.csv'] = location_check()
    for name,value in files.items():
        (ROOT/'results'/name).write_text(value,encoding='utf-8')
