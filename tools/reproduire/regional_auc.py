"""Recomputes the regional AUC quoted in phase 1, from the published table.

    pip install pandas
    python3 regional_auc.py

The table covers the five Xenium windows, one row per region. No access to the
private repository is needed: the address below is public.

English twin of auc_regionale.py. Same computation, same figures; only the
wording differs, so that each page shows the script in its own language.
"""
import pandas as pd

TABLE = 'https://raw.githubusercontent.com/mazy06/laminar-atlas/main/results/regions.csv'

r = pd.read_csv(TABLE)
before, after = r.auc_baseline.mean(), r.auc_with_color.mean()
better, worse = (r.delta_auc > 0).sum(), (r.delta_auc < 0).sum()

print(f'Mean regional AUC: {before:.3f} -> {after:.3f}  (gain {after - before:.3f})')
print(f'Ranking: {better} regions better out of {len(r)}, '
      f'{worse} worse, {len(r) - better - worse} unchanged')

# Mean regional AUC: 0.588 -> 0.703  (gain 0.115)
# Ranking: 256 regions better out of 318, 54 worse, 8 unchanged
