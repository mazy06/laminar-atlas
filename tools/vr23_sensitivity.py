"""Exploratory regional checks. Requires NumPy and the profile tables."""
import csv
import numpy as np
import json
from vr23_context import PATIENTS, ROOT, as_csv, cells, zone, eligible
from verona_check import features, check_patient, contrasts, packed


def verify_profiles():
    codes = json.loads((ROOT/'results/verona-profile-codes.json').read_text(encoding='utf-8'))
    data = {p:features(p, codes[p]) for p in PATIENTS}
    audit = packed('study')['audit']
    for mode in ('spatial','externe'):
        for p in PATIENTS:
            source = audit['results']['graph_'+mode][p]
            areas = audit['tiles'][mode][p]
            regions = [dict(zone=k,proches=v['graph'][1],eloignees=v['graph'][2],gain=v['graph'][0])
                       for k,v in areas.items() if 'graph' in v]
            evidence = dict(anchors=source['anchors'],near=source['near'],zones=regions,croise=source['contrast'])
            splits = check_patient(p, data, mode, evidence)
            print(p,mode,len(regions),'regions. Gap',round(float(contrasts(splits)['ecart']),6))



def diagnostic():
    result = []
    with (ROOT/'results/verona-profile-regions.csv').open(encoding='utf-8') as f:
        regions = list(csv.DictReader(f))
    codes = json.loads((ROOT/'results/verona-profile-codes.json').read_text(encoding='utf-8'))
    for patient in PATIENTS:
        case = cells(patient)
        pts = [(round(x*10),round(y*10)) for x,y in zip(case['x'],case['y'])]
        names = [case['lk'][i] for i in case['li']]
        initial = ''.join({'Fibroblasts':'F','Tumor Cells':'T','CFTR- Tumor Cells':'T'}.get(t,'O') for t in names)
        hybrid = ''.join('T' if n=='Ductal' and p=='T' else r for r,n,p in zip(initial,names,codes[patient]))
        added = sum(min(v)>=5 for v in eligible(pts,hybrid,initial).values())
        print(patient, 'regions adding only profile tumor cells originally labeled ductal',added)
        by_zone = {}
        for (x,y),t in zip(pts,case['t']):
            by_zone.setdefault(zone(x,y),[]).append(t)
        rows=[r for r in regions if r['patient']==patient]
        def values(key):
            return np.array([float(r[key]) for r in rows])
        near, far = values('near'), values('far')
        x=np.array([ord(r['region'][0])-65 for r in rows])
        y=np.array([int(r['region'][1:])-1 for r in rows])
        blocks=x//4 + 4*(y//4)
        counts=[np.median(by_zone[r['region']]) for r in rows]
        covariates = np.column_stack([np.ones(len(rows)),np.log(near+far),near/(near+far),
                                      np.log(values('all_cells')),np.log1p(counts),x,y])
        for marker in ('transfer_T_fraction','profile_cytotoxic_T_fraction'):
            design=np.column_stack([covariates,values(marker)*10])
            for metric in ('profile_gain','profile_other_patients_gain'):
                gain=values(metric)
                def slope(mask):
                    beta,_,rank,_=np.linalg.lstsq(design[mask],gain[mask],rcond=None)
                    assert rank==design.shape[1]
                    return float(beta[-1])
                full=slope(np.ones(len(gain),bool))
                removed=[slope(blocks!=b) for b in np.unique(blocks)]
                result.append(dict(patient=patient,ductal_addback_regions=added,cell_fraction=marker,metric=metric,
                                   n=len(rows),slope_per_10pp=full,spatial_blocks=len(removed),
                                   leave_block_min=min(removed),leave_block_max=max(removed)))
    return as_csv(result)


if __name__ == '__main__':
    verify_profiles()
    (ROOT/'results/verona-t-cell-adjusted.csv').write_text(diagnostic(),encoding='utf-8')
