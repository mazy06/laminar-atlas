"""Recalcule l'AUC régionale citée en phase 1, depuis la table publiée.

    pip install pandas
    python3 auc_regionale.py

La table couvre les cinq fenêtres Xenium, une ligne par région. Aucun accès au
dépôt privé : l'adresse ci-dessous est publique.

Jumeau français de regional_auc.py. Même calcul, mêmes chiffres ; seule la
formulation change, pour que chaque page montre le script dans sa langue.
"""
import pandas as pd

TABLE = 'https://raw.githubusercontent.com/mazy06/laminar-atlas/main/results/regions.csv'

r = pd.read_csv(TABLE)
avant, apres = r.auc_baseline.mean(), r.auc_with_color.mean()
mieux, pires = (r.delta_auc > 0).sum(), (r.delta_auc < 0).sum()

print(f'AUC régionale moyenne : {avant:.3f} -> {apres:.3f}  (gain {apres - avant:.3f})')
print(f'Classement : {mieux} régions meilleures sur {len(r)}, '
      f'{pires} moins bonnes, {len(r) - mieux - pires} inchangées')

# AUC régionale moyenne : 0.588 -> 0.703  (gain 0.115)
# Classement : 256 régions meilleures sur 318, 54 moins bonnes, 8 inchangées
