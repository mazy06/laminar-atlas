"""Refit the Verona comparison from the guide's cell layers. Requires NumPy."""
from collections import defaultdict
from itertools import combinations_with_replacement
from math import isclose

import numpy as np

from tissue import cells, packed, WIDTH, HEIGHT

# In the Verona release VR01 and VR23 share one slide, VR06 and VR35 the other.
SLIDE = {'VR01': 0, 'VR06': 1, 'VR23': 0, 'VR35': 1}
MODELS = ('couronne', 'rvb', 'ref', 'complet')
SPLITS = 200


def quadratic(z):
    products = [z[:, a] * z[:, b] for a, b in combinations_with_replacement(range(z.shape[1]), 2)]
    return np.column_stack([z, *products])


def features(patient, profile_codes=None):
    layer = cells(patient)
    xy = np.column_stack([layer['x'], layer['y']])
    tags = np.asarray(layer['li'])
    if profile_codes is not None:
        # Keep the original design-matrix slots for the profile-based analysis.
        slots = {'T':4, 'F':6, 'D':5, 'I':3, 'M':0, 'C':9, 'A':13, 'E':2, 'U':16}
        tags = np.array([slots[c] for c in profile_codes])
        assert len(tags)==len(xy)
    names = layer['lk']
    tumor = np.isin(tags, [names.index('Tumor Cells'), names.index('CFTR- Tumor Cells')])
    fibro = tags == names.index('Fibroblasts')
    inside = ((xy >= 60) & (xy < np.array([WIDTH, HEIGHT])-60)).all(axis=1)
    ids = np.flatnonzero(tumor & inside)
    # Coordinates are stored to 0.1 µm. Integer distances keep 20 and 60 µm exact.
    ticks = np.rint(xy * 10).astype(np.int64)
    bins = ticks // 640
    buckets = defaultdict(list)
    for i, key in enumerate(bins):
        buckets[tuple(key)].append(i)
    close = np.zeros(len(ids), dtype=bool)
    ring = np.zeros((len(ids), len(names)), dtype=int)
    for j, i in enumerate(ids):
        x, y = bins[i]
        neighbors = np.array([v for a in range(x-1, x+2) for b in range(y-1, y+2)
                              for v in buckets[a, b]])
        d2 = ((ticks[neighbors]-ticks[i])**2).sum(axis=1)
        close[j] = fibro[neighbors[d2 <= 200**2]].any()
        types = tags[neighbors[(d2 > 200**2) & (d2 <= 600**2)]]
        ring[j] = np.bincount(types, minlength=len(names))
    total = ring.sum(axis=1)
    assert names[-1] == '—' and len(names) == 17
    # Unassigned cells enter the denominator, with no separate predictor.
    mix = np.column_stack([np.log1p(total), ring[:, :-1]/np.maximum(total[:, None], 1)])
    subtype = tags[ids] == names.index('CFTR- Tumor Cells')
    rgb = np.array([list(bytes.fromhex(layer['c'][i])) for i in ids], dtype=float)
    color = quadratic(rgb/255)
    core = np.column_stack([quadratic(xy[ids]/[WIDTH, HEIGHT]), ~subtype,
                            np.log1p(np.asarray(layer['t'])[ids])])
    base = np.column_stack([core, mix])
    return xy[ids], close, subtype, (mix, color, base, np.column_stack([base, color]))


def logistic(x, y, test):
    """Class-balanced logistic regression, with training-only standardization."""
    m, s = x.mean(axis=0), x.std(axis=0)
    s[s < 1e-8] = 1
    design = np.column_stack([np.ones(len(y)), (x-m)/s])
    weight = .5 / np.where(y, y.mean(), 1-y.mean())
    beta = np.zeros(design.shape[1])
    penalty = np.eye(len(beta))*5
    penalty[0, 0] = 0
    for _ in range(40):
        prob = 1/(1+np.exp(-np.clip(design@beta, -32, 32)))
        hessian = (design.T*(weight*prob*(1-prob)))@design + penalty
        step = np.linalg.solve(hessian, design.T@((prob-y)*weight) + penalty@beta)
        beta -= step
        if max(abs(step)) < 1e-7:
            return ((test-m)/s*beta[1:]).sum(axis=1) + beta[0]
    raise ArithmeticError('No convergence')


def predictions(data, patient, mode):
    xy, near, _, matrices = data[patient]
    output = np.full((len(near), 4), np.nan)
    if mode == 'spatial':
        x = xy[:, 0]
        for left in range(0, WIDTH, 512):
            train = (x < left-128) | (x >= left+512+128)
            test = (x >= left) & (x < left+512)
            for i, mat in enumerate(matrices):
                output[test, i] = logistic(mat[train], near[train], mat[test])
    else:
        others = [p for p in data if p != patient and (mode=='externe' or SLIDE[p]!=SLIDE[patient])]
        assert len(others) == (3 if mode=='externe' else 2)
        y = np.concatenate([data[p][1] for p in others])
        for i, mat in enumerate(matrices):
            output[:, i] = logistic(np.vstack([data[p][3][i] for p in others]), y, mat)
    assert np.isfinite(output).all()
    return output


def auc(scores, near, far):
    diff = scores[near[..., :, None]] - scores[far[..., None, :]]
    return ((diff > 0) + .5*(diff == 0)).mean(axis=(-3, -2))


def contrasts(cases):
    ranking, gain = np.stack(cases, axis=1).transpose(2, 0, 1)
    low, high = np.quantile(ranking, [.25, .75], axis=1, keepdims=True)
    valid = (high-low > 1e-12).ravel()
    def group(mask):
        return (gain[valid]*mask[valid]).sum(axis=1)/mask[valid].sum(axis=1)
    a, b = group(ranking <= low), group(ranking >= high)
    return dict(bas=a.mean(), haut=b.mean(), ecart=(b-a).mean(),
                positif=((b-a)>1e-12).mean(), valides=valid.sum())


def compare(measured, expected):
    for key, v in measured.items():
        assert isclose(v, expected[key], abs_tol=1e-12), (key, v, expected[key])


def check_patient(patient, data, mode, evidence):
    xy, near, subtype, _ = data[patient]
    prediction = predictions(data, patient, mode)
    ref = {r['zone']: r for r in evidence['zones']}
    assert evidence['anchors'] == len(near) and evidence['near'] == int(near.sum())
    tx, ty = (xy // 128).astype(int).T
    blocks = (xy[:, 0]//64)*100 + (xy[:, 1]//64)*2 + subtype
    cases = []
    for tile in range(16*17):
        mask = tx + 16*ty == tile
        pos, neg = np.flatnonzero(mask & near), np.flatnonzero(mask & ~near)
        if min(len(pos), len(neg)) < 5:
            continue
        key = f'{chr(65+tile%16)}{1+tile//16:02d}'
        row = ref.pop(key)
        assert (len(pos),len(neg)) == (row['proches'],row['eloignees'])
        scores = auc(prediction, pos, neg)
        if 'ref' in row:
            compare(dict(zip(MODELS, scores), avantage=scores[1]-scores[0], gain=scores[3]-scores[2]), row)
        else:
            # Profile maps store regional gains, not all four regional scores.
            compare({'gain':scores[3]-scores[2]}, row)
        # Reproduce the original split stream after the 999 within-block color shuffles.
        rng = np.random.default_rng(2161504 + 1000*int(patient[-2:]) + tile)
        for n in np.unique(blocks[mask], return_counts=True)[1]:
            if n > 1:
                rng.random((999, n))
        def split(indices):
            order = rng.random((SPLITS,len(indices))).argsort(axis=1)
            return np.split(indices[order], [len(indices)//2], axis=1)
        pa, pb = split(pos)
        na, nb = split(neg)
        a, b = auc(prediction, pa, na), auc(prediction, pb, nb)
        def cross(rank, test):
            return np.column_stack([rank[:,1]-rank[:,0], test[:,3]-test[:,2]])
        cases.append(np.vstack([cross(a,b), cross(b,a)]))
    assert not ref
    compare(contrasts(cases), evidence['croise']['avantage'])
    return cases


def verify():
    data = {p:features(p) for p in SLIDE}
    guide = packed('study')['analyses']
    for mode in ('spatial','externe','lame'):
        expected = guide[mode]
        cases = {p:check_patient(p, data, mode, expected['cas'][p]) for p in SLIDE}
        all_regions = sum(cases.values(), [])
        assert len(all_regions) == 148
        result = contrasts(all_regions)
        compare(result, expected['croise']['avantage'])
        for p in SLIDE:
            subset = [z for q in SLIDE if q != p for z in cases[q]]
            compare(contrasts(subset), expected['sans'][p]['avantage'])
        print(mode, '148 regions. Top minus bottom', round(result['ecart'], 6),
              {p:round(float(contrasts(cases[p])['ecart']), 6) for p in cases})
    print('Four models, three validation designs and all split summaries match the guide.')


if __name__ == '__main__':
    verify()
