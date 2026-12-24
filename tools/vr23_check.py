"""Enumerate four-region subsets from the other patients. Run with NumPy."""
import csv
from itertools import combinations, islice
from math import comb

import numpy as np

from figure import ROOT
from verona_check import SLIDE, check_patient, contrasts, features, packed


def extreme_gap(samples, indices):
    """For four observations the extreme quarters select the extrema, including ties."""
    ranks = samples[:, :, 0]
    gains = samples[:, :, 1]
    # Match the linear quantile interpolation in verona_check.contrasts, including
    # differences of AUCs that are equal only up to floating-point rounding.
    a,b,c,d = [ranks[indices[:, j]] for j in range(4)]
    u,v = np.minimum(a,b), np.maximum(a,b)
    w,z = np.minimum(c,d), np.maximum(c,d)
    first, last = np.minimum(u,w), np.maximum(v,z)
    middle1, middle2 = np.maximum(u,w), np.minimum(v,z)
    second, third = np.minimum(middle1,middle2), np.maximum(middle1,middle2)
    lo = second - (second-first)*.25
    hi = third + (last-third)*.25
    low_sum = np.zeros_like(lo)
    high_sum = np.zeros_like(hi)
    low_n = np.zeros(lo.shape, dtype=np.uint8)
    high_n = np.zeros(hi.shape, dtype=np.uint8)
    for j in range(4):
        x = ranks[indices[:, j]]
        y = gains[indices[:, j]]
        lower, upper = x <= lo, x >= hi
        low_sum += y*lower
        high_sum += y*upper
        low_n += lower
        high_n += upper
    diff = high_sum/high_n - low_sum/low_n
    # Match the original validity check on the two quartile cutoffs.
    valid = hi-lo > 1e-12
    assert valid.any(axis=1).all()
    return (diff*valid).sum(axis=1)/valid.sum(axis=1)


def quartets(rows, cross):
    """Keep predictions and split assignments fixed. Recompute the rank cutoffs per subset."""
    n = len(rows)
    counts = np.array([[r['proches'],r['eloignees']] for r in rows])
    gains = np.array([r['gain'] for r in rows])
    storage = np.empty((comb(n,4),4))
    it = combinations(range(n),4)
    start = 0
    while batch := list(islice(it,512)):
        ids = np.asarray(batch)
        values = storage[start:start+len(ids)]
        values[:, :2] = counts[ids].sum(axis=1)
        values[:, 2] = gains[ids].mean(axis=1)
        values[:, 3] = extreme_gap(cross,ids)
        if start%32768 == 0:
            ref = contrasts(list(cross[ids[0]]))['ecart']
            assert abs(values[0,3]-ref)<1e-12, (values[0,3],ref)
        start += len(ids)
    assert start == len(storage)
    return storage


def report():
    evidence = packed('study')['analyses']
    data = {p:features(p) for p in SLIDE}
    rows = []
    for mode,name in [('spatial','within_patient'),('externe','other_patients')]:
        study = evidence[mode]['cas']
        for p in ['VR23','VR01','VR06','VR35']:
            case = study[p]
            cross = np.stack(check_patient(p,data,mode,case))
            # check_patient iterates eligible squares in row-major order.
            zones = sorted(case['zones'],key=lambda r:(int(r['zone'][1:]),r['zone'][0]))
            assert len(cross)==len(zones)
            q = quartets(zones,cross)
            if p=='VR23':
                near,far,ref_gain,ref_gap = q[0]
                assert (near,far)==(40,24)
                assert abs(ref_gap-case['croise']['avantage']['ecart'])<1e-12
                continue
            assert len(q)==comb(len(zones),4)
            for subset, keep in [('all',np.ones(len(q),dtype=bool)),
                                 ('64_cells',q[:,0]+q[:,1]==near+far),
                                 ('40_near_24_far',(q[:,0]==near)&(q[:,1]==far))]:
                v = q[keep]
                for col,label,ref in [(2,'mean_gain',ref_gain),(3,'quarter_gap',ref_gap)]:
                    a = v[:,col]
                    count = int((a<=ref+1e-12).sum())
                    out = [name,p,subset,label,len(a),ref,count,count/len(a),
                           *np.quantile(a,[.025,.5,.975]),int((a< -1e-12).sum())]
                    rows.append(out)
                    if subset!='40_near_24_far':
                        print(name,p,subset,label,len(a),round(ref,5),count,round(count/len(a),5),
                              'range',*[round(float(x),4)for x in out[8:11]],flush=True)
    return rows


if __name__ == '__main__':
    rows = report()
    with (ROOT / 'results/vr23-four-regions.csv').open('w',newline='',encoding='utf-8') as file:
        writer=csv.writer(file,lineterminator='\n')
        writer.writerow(['training','patient','subset','metric','quartets','VR23','at_or_below_VR23',
                         'fraction_at_or_below_VR23','q025','median','q975','negative'])
        writer.writerows(rows)
