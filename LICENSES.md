# Licences, chemin par chemin

Ce dépôt n'a pas une licence mais plusieurs, parce qu'il réunit du code original,
des textes, et des tables dérivées de sept jeux de données tiers qui ont chacun
leurs conditions. [METHODS.md](METHODS.md#sources-and-attribution) décrit la
provenance de chaque source ; ce document dit, pour chaque chemin, ce qu'un tiers
a le droit d'en faire.

**Le point à retenir avant toute réutilisation.** L'encodeur employé, Laminar-b,
est distribué sous une licence **non commerciale**. Tout ce qui porte ses couleurs,
ses vecteurs ou leurs projections en dépend. Un usage commercial de ces fichiers
demande l'accord des auteurs du modèle, pas le nôtre.

**Deux dépôts.** Le travail se fait dans un dépôt privé ; ce qui est publié l'est
dans le dépôt qui sert le site. Les chemins `manuscrit/` et `depot/protocole-ido1/`
cités ci-dessous appartiennent au dépôt de travail : le plan d'analyse est déposé
séparément, avec son propre identifiant, et les licences annoncées ici valent pour
lui aussi.

**Ce document n'est pas un avis juridique.** Il dit sous quelles conditions nous
avons reçu chaque source et sous quelles conditions nous publions nos propres
contributions. Il n'interprète pas jusqu'où la restriction non commerciale d'un
modèle s'étend aux mesures calculées avec lui : là où la question se pose, elle est
signalée plutôt que tranchée.

## Nos propres contributions

| Chemin | Contenu | Licence |
|---|---|---|
| `tools/`, `docs/*.js`, `depot/protocole-ido1/**/*.py` | Code original | [MIT](LICENSE) |
| `*.md` à la racine, `manuscrit/` | Documentation, normes, plan de l'article | CC BY 4.0 |
| `docs/content.js`, `docs/articles-content.js` | Textes de l'étude, fr et en | CC BY 4.0 |
| `depot/protocole-ido1/**/*.md`, `*.json` de protocole | Protocole scellé et amendements | CC BY 4.0, et voir le `LISEZMOI.md` du paquet |

## Tables et données dérivées

| Chemin | Dérivé de | Conditions |
|---|---|---|
| `results/*.csv`, `results/study.json` | Données 10x et Verona (CC BY 4.0), GEO GSE310352, et **les couleurs Laminar-b** | Nos mesures sous CC BY 4.0, avec attribution des sources amont. Ces scores sont calculés **avec** un modèle non commercial : signalé, non tranché |
| `results/shiau/` | Données Shiau et coll. (CC BY 4.0), Mendeley et Zenodo | CC BY 4.0, attribution à Carina Shiau et coll. |
| `results/verona-profile-codes.json` | Données de Vérone (CC BY 4.0) | CC BY 4.0. Aucun identifiant cellulaire d'origine |
| `docs/data/*.bin` | Couches cellulaires, scores régionaux, **et cosinus des vecteurs Laminar-b** (`comparison.bin`) | Dépendance directe au modèle : **non commercial** |
| `docs/rna-v1/`, `docs/rna-cosmx/`, `docs/champs/`, `docs/atlas/` | Positions de transcrits mesurées, couleurs du champ de tissu | Positions sous la licence de leur source ; les couleurs dépendent du modèle : **non commercial** |
| `docs/coupes/` | Vignettes, fenêtres Xenium, amas CosMx | Idem : une vue en couleur Laminar dépend du modèle |
| `assets/*.svg`, figures du README | Contours cellulaires mesurés et couleurs Laminar | Nos figures sous CC BY 4.0 ; celles qui montrent les couleurs dépendent du modèle |

## Sources tierces, telles que reçues

| Source | Licence reçue | Ce qu'elle impose |
|---|---|---|
| [Laminar-b](https://huggingface.co/Elihei/laminar-b) | **CC BY-NC 4.0** | Attribution, **pas d'usage commercial**. Les poids ne sont pas redistribués ici |
| [10x Genomics, pancréas Xenium](https://www.10xgenomics.com/datasets/pancreatic-cancer-with-xenium-human-multi-tissue-and-cancer-panel-1-standard) | CC BY 4.0 | Attribution |
| [Université de Vérone, Zenodo](https://zenodo.org/records/17177555) | CC BY 4.0 | Attribution à Vincenzo Corbo et Diego Rosa |
| [Shiau et coll.](https://doi.org/10.17632/kx6b69n3cb.1) | CC BY 4.0 | Attribution |
| [GEO GSE310352](https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE310352) | Conditions du dépôt GEO | Attribution de l'article associé |
| [PanNuke](https://huggingface.co/datasets/MedOtter/PanNuke) | **CC BY-NC-SA 4.0** | Attribution, pas d'usage commercial, **et partage à l'identique** : tout dérivé se partage sous la même licence |
| [Immunofluorescence multiplexe, Zenodo](https://zenodo.org/records/17969216) | CC BY 4.0 | Attribution à Jonathan Nowak, données accompagnant Perez et coll. |
| [Bioicons](https://bioicons.com/) | CC BY 3.0 (Servier Medical Art) et CC0 | Attribution pour la part Servier |

## Deux cas qui ne sont pas sous licence libre

**`docs/portraits/ben-sahra.jpg`** est un portrait crédité à Northwestern
University. Il est employé à titre éditorial pour accompagner la description d'un
travail publié. **Aucune licence n'est accordée dessus** : un tiers qui réutilise
ce dépôt doit retirer ce fichier ou obtenir son propre accord.

**`docs/cellule.webp`** a été produit par un générateur d'images. Nous le publions
avec le reste du site, sans prétendre à une licence libre sur une image dont le
statut dépend des conditions du générateur employé.

## Points à confirmer par l'investigateur

1. **La part PanNuke.** [METHODS.md](METHODS.md#sources-and-attribution) annonce
   que les contours nucléaires dérivés de PanNuke sont partagés sous
   CC BY-NC-SA 4.0. Aucun fichier correspondant n'a pu être identifié dans
   l'édition actuelle du site : la mention vise sans doute l'analyse histologique
   de l'édition archivée. Si de tels contours sont encore publiés, le chemin doit
   figurer dans la table ci-dessus, car le **partage à l'identique** de cette
   licence est plus contraignant que tout le reste de ce document.
2. **Le choix de MIT pour le code.** C'est le choix fait par défaut, parce qu'il
   est simple, compatible avec les licences CC des données et sans clause de
   brevet. Apache-2.0 conviendrait si une protection explicite contre les brevets
   paraissait utile. Le titulaire inscrit dans [LICENSE](LICENSE) est le nom
   d'auteur des commits de ce dépôt : à corriger si une institution doit y figurer,
   ou si le travail relève d'un contrat qui en dispose autrement.
3. **La portée de la restriction non commerciale.** Les lignes marquées
   « signalé, non tranché » ci-dessus demandent une réponse avant toute
   réutilisation commerciale, par les auteurs du modèle ou par un juriste. Rien
   dans ce dépôt ne la fournit.
