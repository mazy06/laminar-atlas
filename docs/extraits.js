/* Produit par tools/extraits.py — ne pas modifier à la main.
   Chaque extrait est découpé dans sa source ; check_site.py refait le
   découpage et échoue si ce fichier a dérivé. */
window.EXTRAITS = {
 "auc-regionale": {
  "a": 25,
  "code": "\"\"\"Recalcule l'AUC régionale citée en phase 1, depuis la table publiée.\n\n    pip install pandas\n    python3 auc_regionale.py\n\nLa table couvre les cinq fenêtres Xenium, une ligne par région. Aucun accès au\ndépôt privé : l'adresse ci-dessous est publique.\n\nJumeau français de regional_auc.py. Même calcul, mêmes chiffres ; seule la\nformulation change, pour que chaque page montre le script dans sa langue.\n\"\"\"\nimport pandas as pd\n\nTABLE = 'https://raw.githubusercontent.com/mazy06/laminar-atlas/main/results/regions.csv'\n\nr = pd.read_csv(TABLE)\navant, apres = r.auc_baseline.mean(), r.auc_with_color.mean()\nmieux, pires = (r.delta_auc > 0).sum(), (r.delta_auc < 0).sum()\n\nprint(f'AUC régionale moyenne : {avant:.3f} -> {apres:.3f}  (gain {apres - avant:.3f})')\nprint(f'Classement : {mieux} régions meilleures sur {len(r)}, '\n      f'{pires} moins bonnes, {len(r) - mieux - pires} inchangées')\n\n# AUC régionale moyenne : 0.588 -> 0.703  (gain 0.115)\n# Classement : 256 régions meilleures sur 318, 54 moins bonnes, 8 inchangées",
  "de": 1,
  "empreinte": "284ea53faf2013ef",
  "fichier": "tools/reproduire/auc_regionale.py",
  "id": "auc-regionale",
  "langage": "python",
  "note": {
   "en": "The script runs as it stands: it reads the published table and recomputes the two AUCs quoted. It needs only pandas.",
   "fr": "Le script tourne tel quel : il lit la table publiée et recalcule les deux AUC citées. Il n'a besoin que de pandas."
  }
 },
 "auc-regionale-en": {
  "a": 25,
  "code": "\"\"\"Recomputes the regional AUC quoted in phase 1, from the published table.\n\n    pip install pandas\n    python3 regional_auc.py\n\nThe table covers the five Xenium windows, one row per region. No access to the\nprivate repository is needed: the address below is public.\n\nEnglish twin of auc_regionale.py. Same computation, same figures; only the\nwording differs, so that each page shows the script in its own language.\n\"\"\"\nimport pandas as pd\n\nTABLE = 'https://raw.githubusercontent.com/mazy06/laminar-atlas/main/results/regions.csv'\n\nr = pd.read_csv(TABLE)\nbefore, after = r.auc_baseline.mean(), r.auc_with_color.mean()\nbetter, worse = (r.delta_auc > 0).sum(), (r.delta_auc < 0).sum()\n\nprint(f'Mean regional AUC: {before:.3f} -> {after:.3f}  (gain {after - before:.3f})')\nprint(f'Ranking: {better} regions better out of {len(r)}, '\n      f'{worse} worse, {len(r) - better - worse} unchanged')\n\n# Mean regional AUC: 0.588 -> 0.703  (gain 0.115)\n# Ranking: 256 regions better out of 318, 54 worse, 8 unchanged",
  "de": 1,
  "empreinte": "ec51d4ec2dd28e82",
  "fichier": "tools/reproduire/regional_auc.py",
  "id": "auc-regionale-en",
  "langage": "python",
  "note": {
   "en": "The script runs as it stands: it reads the published table and recomputes the two AUCs quoted. It needs only pandas.",
   "fr": "Le script tourne tel quel : il lit la table publiée et recalcule les deux AUC citées. Il n'a besoin que de pandas."
  }
 },
 "bootstrap": {
  "a": 44,
  "code": "# A patient carries every cell and both paired predictions into each draw.\n# Within-patient scores are sufficient statistics for either weighting.\nn=np.array([a['n'] for _,a in pairs],float)\ndelta=np.array([a['scores'][measure]['gain'] for _,a in pairs])\nrequire(B>0 and np.isfinite(delta).all(),'Gain ou bootstrap')\ndraws=np.random.default_rng(seed).integers(len(ids),size=(B,len(ids)))\nfor kind,w in [('patient',np.ones_like(n)),('cell',n)]:\n    value=float(np.average(delta,weights=w))\n    lo=hi=None\n    if len(ids)>1:\n        vals=(delta*w)[draws].sum(axis=1)/w[draws].sum(axis=1)\n        lo,hi=np.quantile(vals,[.025,.975]).tolist()",
  "de": 33,
  "empreinte": "12da7cba184a0af4",
  "fichier": "depot/protocole-ido1/prediction_ido1/bilan.py",
  "id": "bootstrap",
  "langage": "python",
  "note": {
   "en": "The draw is over patients, not cells: `draws` indexes patients, and both weightings are resampled together.",
   "fr": "Le tirage porte sur les patients, pas sur les cellules : `draws` indexe des patients, et les deux pondérations sont rééchantillonnées ensemble."
  }
 },
 "brier-deviance": {
  "a": 60,
  "code": "def loss(y,p,task):\n    if task=='detection':return float(np.mean((p-y)**2))\n    return float(mean_poisson_deviance(y,p))",
  "de": 58,
  "empreinte": "4a919d0789021976",
  "fichier": "depot/protocole-ido1/prediction_ido1/modeles.py",
  "id": "brier-deviance",
  "langage": "python",
  "note": {
   "en": "Both losses in one function: mean squared error for detection, Poisson deviance for quantity.",
   "fr": "Les deux pertes, dans la même fonction : l'écart quadratique moyen pour la détection, la déviance de Poisson pour la quantité."
  }
 },
 "deviance-garde": {
  "a": 15,
  "code": "if task=='detection':\n    y=(y>0).astype(int)\n    require(((pred>=0)&(pred<=1)).all(),'Probabilité invalide')\n    metrics={'Brier':lambda y,p:loss(y,p,task),'AP':average_precision_score,'AUROC':roc_auc_score}\nelse:\n    require((pred>0).all() and task=='count','Comptage moyen invalide')\n    metrics={'deviance':lambda y,p:loss(y,p,task)}",
  "de": 9,
  "empreinte": "12da7cba184a0af4",
  "fichier": "depot/protocole-ido1/prediction_ido1/bilan.py",
  "id": "deviance-garde",
  "langage": "python",
  "note": {
   "en": "The guard requiring a strictly positive mean before any deviance, and a probability in [0, 1] before any Brier score.",
   "fr": "La garde qui impose une moyenne strictement positive avant toute déviance, et une probabilité entre 0 et 1 avant tout Brier."
  }
 },
 "gain-sens": {
  "a": 24,
  "code": "for name,fn in metrics.items():\n    rank=name in ('AP','AUROC')\n    if rank and np.unique(y).size==1:\n        out['scores'][name]=None;continue\n    ref,added=[float(fn(y,p)) for p in pred.T]\n    gain=(added-ref) if rank else (ref-added)",
  "de": 19,
  "empreinte": "12da7cba184a0af4",
  "fichier": "depot/protocole-ido1/prediction_ido1/bilan.py",
  "id": "gain-sens",
  "langage": "python",
  "note": {
   "en": "The direction of the gain, written once: a ranking rises, a loss falls. An undefined metric is None and never becomes zero.",
   "fr": "Le sens du gain, écrit une seule fois : un classement monte, une perte baisse. Une métrique indéfinie vaut None et ne devient pas zéro."
  }
 },
 "penalite-equivalente": {
  "a": 63,
  "code": "def effective(lam, factor):\n    return dict(counts=float(lam), laminar=float(lam / factor ** 2))",
  "de": 62,
  "empreinte": "6c840e1849d491dc",
  "fichier": "depot/protocole-ido1/prediction_ido1/penalite_bloc.py",
  "id": "penalite-equivalente",
  "langage": "python",
  "note": {
   "en": "The penalty each block sees. Scaling the Laminar block by s is the same as dividing its penalty by s².",
   "fr": "La pénalité vue par chaque bloc. Mettre le bloc Laminar à l'échelle s revient à diviser sa pénalité par s²."
  }
 },
 "ponderation": {
  "a": 40,
  "code": "for kind,w in [('patient',np.ones_like(n)),('cell',n)]:\n    value=float(np.average(delta,weights=w))",
  "de": 39,
  "empreinte": "12da7cba184a0af4",
  "fichier": "depot/protocole-ido1/prediction_ido1/bilan.py",
  "id": "ponderation",
  "langage": "python",
  "note": {
   "en": "Both weightings are computed side by side on the same gains: equal weight per patient, then equal weight per cell.",
   "fr": "Les deux pondérations sont calculées côte à côte, sur les mêmes gains : poids égal par patient, puis poids égal par cellule."
  }
 }
};
