"""Verify the four published regressions on the cell layers, without running Laminar.

Run from the repository with NumPy installed. These checks cover regional AUCs,
not the upstream RNA encoding, segmentation or original tissue annotation.
"""
import csv
import io
from statistics import mean
import sys
import numpy as np
from pathlib import Path

from itertools import combinations_with_replacement

root = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(root / "tools"))
from tissue import cells


def rows(name):
    with (root / "results" / (name + ".csv")).open(
        encoding="utf-8", newline=""
    ) as file:
        return list(csv.DictReader(file))


def poly(U):
    return np.column_stack(
        [U]
        + [
            U[:, i] * U[:, j]
            for i, j in combinations_with_replacement(range(U.shape[1]), 2)
        ]
    )


def prep(k):
    d = cells(k)
    names = d["lk"]
    p = np.c_[d["x"], d["y"]]
    l = np.asarray(d["li"])
    f = l == names.index("Fibroblasts")
    sub = l == names.index("Tumor Cells")
    mask = (
        (sub | (l == names.index("CFTR- Tumor Cells")))
        & (p >= 60).all(1)
        & (p < np.array([1988, 2124])).all(1)
    )
    ids = np.flatnonzero(mask)
    rgb = np.array([list(bytes.fromhex(d["c"][i])) for i in ids])
    order = p[:, 0].argsort()
    a = p[order, 0]
    A = np.zeros((len(ids), len(names)))
    target = np.zeros(len(ids), bool)
    pi = np.rint(10 * p).astype(int)
    rounddiff = 0
    for j, i in enumerate(ids):
        lo, hi = np.searchsorted(a, p[i, 0] + np.array([-60.1, 60.1]))
        nb = order[lo:hi]
        dd = np.square(p[nb] - p[i]).sum(1)
        integer = np.square(pi[nb] - pi[i]).sum(1)
        rounddiff += int(
            np.any((dd <= 400) & f[nb]) != np.any((integer <= 40000) & f[nb])
        )
        dd = dd if k == "10x" else integer / 100
        target[j] = np.any((dd <= 400) & f[nb])
        A[j] = np.bincount(l[nb[(dd > 400) & (dd <= 3600)]], minlength=len(names))
    count = A.sum(1)
    ring = np.c_[np.log1p(count), A[:, :16] / np.maximum(count[:, None], 1)]
    core = np.c_[
        poly(p[mask] / [2048, 2184]), sub[mask], np.log1p(np.asarray(d["t"])[mask])
    ]
    C = poly(rgb / 255.0)
    print(
        "Source",
        k,
        len(ids),
        sum(target),
        "threshold differences",
        rounddiff,
        flush=True,
    )
    return p[mask], target, [ring, C, np.c_[core, ring], np.c_[core, ring, C]]


def model(A, y, B):
    m = A.mean(0)
    sd = A.std(0)
    sd[sd < 1.0e-8] = 1
    X = np.c_[np.ones(len(y)), (A - m) / sd]
    cost = 0.5 / np.where(y, y.mean(), 1 - y.mean())
    pen = np.diag([0] + [5] * A.shape[1])
    beta = np.zeros(X.shape[1])
    for _ in range(60):
        mu = 1 / (1 + np.exp(np.clip(-X @ beta, -32, 32)))
        g = X.T @ (cost * (y - mu)) - pen @ beta
        inf = X.T @ ((cost * mu * (1 - mu))[:, None] * X) + pen
        update = np.linalg.solve(inf, g)
        beta += update
        if max(abs(update)) < 1e-8:
            break
    else:
        raise ValueError("convergence")
    return (B - m) / sd @ beta[1:] + beta[0]


def auc(a, b):
    z = np.sort(b, axis=0)
    return [
        (
            np.searchsorted(z[:, i], x, "left") + np.searchsorted(z[:, i], x, "right")
        ).mean()
        / (2 * len(b))
        for i, x in enumerate(a.T)
    ]


data = {k: prep(k) for k in ["10x", "VR01", "VR06", "VR23", "VR35"]}
sections = {a["section"] + a["region"]: a for a in rows("regions")}
control = {r["region"]: r for r in rows("10x-color-vs-ring")}
vr = {r["patient"] + r["region"]: r for r in rows("verona-regions")}
if not __debug__:
    raise RuntimeError("Run without -O so validation checks remain enabled")
for name, index, size in (
    ("regions", sections, 318),
    ("10x-color-vs-ring", control, 170),
    ("verona-regions", vr, 148),
):
    assert len(rows(name)) == len(index) == size, name
for r in sections.values():
    assert (
        abs(
            float(r["auc_with_color"])
            - float(r["auc_baseline"])
            - float(r["delta_auc"])
        )
        < 1e-12
    )
verified = {}
for scenario in ("within_patient", "other_patients", "other_slide"):
    summaries = []
    fail = []
    keys = set()
    for pat, (coords, y, mats) in data.items():
        if pat == "10x" and scenario != "within_patient":
            continue
        pred = np.full((len(y), 4), np.nan)
        if scenario == "within_patient":
            for i in [0, 512, 1024, 1536]:
                x = coords[:, 0]
                tr = (x < i - 128) | (x >= i + 640)
                te = (x >= i) & (x < i + 512)
                for j, M in enumerate(mats):
                    pred[te, j] = model(M[tr], y[tr], M[te])
        else:
            keep = [
                u
                for u in list(data)[1:]
                if u != pat
                and (
                    scenario == "other_patients"
                    or (u in ("VR01", "VR23")) != (pat in ("VR01", "VR23"))
                )
            ]
            for j, M in enumerate(mats):
                pred[:, j] = model(
                    np.vstack([data[u][2][j] for u in keep]),
                    np.hstack([data[u][1] for u in keep]),
                    M,
                )
        assert np.isfinite(pred).all()
        ix, iy = (coords // 128).astype(int).T
        for i, t in set(zip(ix, iy)):
            sel = (ix == i) & (iy == t)
            p = pred[sel & y]
            q = pred[sel & ~y]
            if min(len(p), len(q)) < 5:
                continue
            code = chr(65 + i) + str(t + 1).zfill(2)
            k = pat + code
            keys.add(k)
            row = sections[k]
            assert len(p) == int(row["near"]) and len(q) == int(row["far"])
            found = auc(p, q)
            if pat == "10x":
                e = [
                    control[code][f]
                    for f in [
                        "ring_only_auc",
                        "color_only_auc",
                        "auc_baseline",
                        "auc_with_color",
                    ]
                ]
            else:
                e = [
                    vr[k][scenario + "_" + f]
                    for f in ["ring_auc", "color_auc", "baseline_auc", "with_color_auc"]
                ]
            if scenario == "within_patient":
                assert np.allclose(
                    np.array(e[2:], float),
                    np.array([row["auc_baseline"], row["auc_with_color"]], float),
                    atol=1e-11,
                    rtol=0,
                )
            if not np.allclose(found, np.array(e, float), atol=1e-11, rtol=0):
                fail.append((k, found, e))
            summaries.append(found)
            verified[scenario, pat, code] = found
    print(
        "Validation",
        scenario,
        len(summaries),
        np.mean(summaries, axis=0),
        len(fail),
        fail[:1],
        flush=True,
    )
    assert not fail and keys == (
        set(sections) if scenario == "within_patient" else set(vr)
    )


def summary():
    text = io.StringIO()
    out = csv.writer(text, lineterminator="\n")
    out.writerow(
        [
            "design",
            "scope",
            "regions",
            "gain",
            "loss",
            "tie",
            "ring_auc",
            "color_auc",
            "baseline_auc",
            "with_color_auc",
            "mean_delta",
            "equal_section_delta",
        ]
    )
    for scenario in ("within_patient", "other_patients", "other_slide"):
        patients = list(data) if scenario == "within_patient" else list(data)[1:]
        for group, keys in (
            [(p, [p]) for p in patients]
            + ([("Xenium", patients)] if len(patients) == 5 else [])
            + [("Verona", list(data)[1:])]
        ):
            # Only aggregate once the independent fits agree. Preserve the CSV values
            # to avoid turning a tied regional AUC into a gain through rounding.
            scores = []
            for pat in keys:
                vals = []
                for design, k, code in verified:
                    if design != scenario or pat != k:
                        continue
                    if k == "10x":
                        vals.append(
                            [
                                float(control[code][f])
                                for f in (
                                    "ring_only_auc",
                                    "color_only_auc",
                                    "auc_baseline",
                                    "auc_with_color",
                                )
                            ]
                        )
                    else:
                        vals.append(
                            [
                                float(vr[k + code][scenario + "_" + f])
                                for f in (
                                    "ring_auc",
                                    "color_auc",
                                    "baseline_auc",
                                    "with_color_auc",
                                )
                            ]
                        )
                scores.append(np.asarray(vals))
            a = np.vstack(scores)
            d = a[:, 3] - a[:, 2]
            row = [
                *a.mean(axis=0),
                d.mean(),
                mean((v[:, 3] - v[:, 2]).mean() for v in scores),
            ]
            out.writerow(
                [
                    scenario,
                    group,
                    len(d),
                    sum(d > 0),
                    sum(d < 0),
                    sum(d == 0),
                    *[f"{x:.10f}" for x in row],
                ]
            )
    return text.getvalue()


table = root / "results" / "xenium-summary.csv"
if "--write" in sys.argv:
    table.write_text(summary(), encoding="utf-8")
elif table.read_text(encoding="utf-8") != summary():
    raise ValueError("The derived summary differs from the verified regional scores")
print("Summary verified", table.name)
