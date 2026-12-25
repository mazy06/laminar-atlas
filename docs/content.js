/* Texte des deux langues. Un seul endroit : la coquille n'est pas dupliquée.
   Tous les chiffres proviennent de README.md et sont revérifiés par tools/check.py. */
window.CONTENT = {
  rubrics: [
    {id:'abstract',  fr:'Résumé',     en:'Abstract', ic:'M5 3h9l5 5v13H5zM14 3v5h5M8 13h8M8 17h5'},
    {id:'resultats', fr:'Résultats',  en:'Results', ic:'M3 20h18M7 20v-7m5 7V6m5 14v-4'},
    {id:'limites',   fr:'Limites',    en:'Limitations', ic:'M12 3 2.5 20h19zM12 10v4M12 17h.01'},
    {id:'references',fr:'Références', en:'References', ic:'M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM8 7.5h7M8 11h7'}
  ],
  nav: [
    {id:'abstract',  num:'—',  fr:'Résumé', en:'Abstract', ic:'M5 3h9l5 5v13H5zM14 3v5h5M8 13h8M8 17h5'},
    {id:'question',  num:'1',  fr:'Question et cadre', en:'Question and frame', ic:'M9.1 9a3 3 0 1 1 4.2 2.7c-.8.4-1.3 1.2-1.3 2.1v.5M12 18.5h.01'},
    {id:'methodes',  num:'2',  fr:'Données et méthodes', en:'Data and methods', ic:'M9 3h6M10 3v6l-5.2 9A1 1 0 0 0 5.7 20h12.6a1 1 0 0 0 .9-1.5L14 9V3'},
    {id:'resultats', num:'3',  fr:'Résultats', en:'Results', ic:'M3 20h18M7 20v-7m5 7V6m5 14v-4'},
    {id:'phase-1',   num:'3.1',fr:'Prédiction spatiale', en:'Spatial prediction', ic:'M12 21s7-6.2 7-11a7 7 0 1 0-14 0c0 4.8 7 11 7 11zM12 10h.01'},
    {id:'phase-2',   num:'3.2',fr:'Identité cellulaire', en:'Cell identity', ic:'M8 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7zM16.5 4.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5zM16.5 14a3 3 0 1 0 0 6 3 3 0 0 0 0-6z'},
    {id:'phase-3',   num:'3.3',fr:'Prédire IDO1', en:'Predicting IDO1', ic:'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 12.5h.01'},
    {id:'phase-4',   num:'3.4',fr:'Formate et purines', en:'Formate and purines', ic:'M12 7.5V4M12 20v-3M6.6 9.6 4 8M20 16l-2.6-1.4M6.6 14.4 4 16M20 8l-2.6 1.6M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z'},
    {id:'limites',   num:'4',  fr:'Limites et réserves', en:'Limitations', ic:'M12 3 2.5 20h19zM12 10v4M12 17h.01'},
    {id:'references',num:'5',  fr:'Références', en:'References', ic:'M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM8 7.5h7M8 11h7'},
    {sep:true},
    {href:'coupes/', num:'↗', fr:"Suivi de l'encodage", en:'Encoding monitor', ic:'M3 12h4l3-8 4 16 3-8h4'},
    {href:'etude-v1.html', num:'↗', fr:'Édition archivée', en:'Archived edition', ic:'M3 7h18v4H3zM5 11v9h14v-9M10 15h4'},
    {href:'https://github.com/mazy06/laminar-atlas/blob/main/METHODS.md', num:'↗',
     fr:'Méthodes détaillées', en:'Full methods', ic:'M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5'}
  ],
  fr: {
    lang:'fr', tool:'Jeu de données', contents:'Sommaire', pin:'Épingler le sommaire',
    open:'Ouvrir le sommaire', close:'Fermer',
    eyebrow:'Cancer du pancréas · Étude en quatre phases',
    title:"Laminar peut-il prédire l'expression d'IDO1 dans le cancer du pancréas ?",
    lede:"Peut-on localiser, chez un nouveau patient, les régions où les cellules malignes expriment le plus d'IDO1, à partir des seules autres molécules d'ARN et de leurs positions ?",
    meta:[['Statut',"Phase 2 · encodage des voisinages en cours"],
          ['Cohortes','13 tumeurs CosMx · antécédent sur 5 fenêtres Xenium'],
          ['Voisinages','20 µm, définis par centres'],
          ['Révision','24 décembre 2026']],
    abstractTitle:'Résumé',
    abstract:[
      "Laminar représente chaque transcrit dans le contexte des molécules qui l'entourent. Nous éprouvons ce que ce contexte spatial ajoute au-delà du mélange local de types cellulaires, sur deux tâches mesurables puis sur une troisième encore ouverte.",
      "Sur le classement des cellules tumorales par proximité d'un fibroblaste, l'AUC régionale moyenne passe de 0,588 à 0,703 (gain 0,115) sur 318 régions Xenium. Dans les 13 tumeurs de la cohorte Shiau, IDO1 occupe une part d'ARN plus grande dans les cellules dendritiques activées que dans les cellules malignes. La prédiction d'IDO1 elle-même reste non éprouvée : aucun score n'existe à ce jour."
    ],
    h:{question:'Question et cadre', methodes:'Données et méthodes', resultats:'Résultats',
       limites:'Limites et réserves', references:'Références'},
    question:[
      {p:"La question centrale est de prédiction, non de description : chez un patient laissé de côté, les ARN voisins et leurs positions suffisent-ils à désigner les régions riches en IDO1 ?"},
      {p:"Deux travaux sur le métabolisme du formate la motivent. Newman et ses collègues [1] ont identifié une route du tryptophane vers le formate dans des modèles de cancer du pancréas. Nengroo, Ben-Sahra et leurs collègues [2] ont montré comment un excès de succinate limite la production mitochondriale de formate. Les deux convergent vers une source de carbone pour les purines ; nous ignorons si l'une des routes compense l'autre."},
      {statement:{t:'Ce que cette étude ne fait pas',p:"Elle ne mesure aucun flux métabolique. Le lien avec le formate est une hypothèse de travail, énoncée pour être éprouvée plus tard, et non un résultat."}}
    ],
    methodes:[
      {p:"Les cibles sont choisies par fluorescence, avant tout filtrage sur l’ARN : profils épithéliaux dont le signal PanCK dépasse le troisième quartile du champ, CD3 et CD45 restant en dessous. Sur 746 737 cellules, 83 009 passent ce filtre et 71 851 demeurent admissibles une fois la marge de bord appliquée. Shiau écarte les cellules de moins de 60 transcrits et type les cellules en partie sur l’ARN ; s’appuyer sur ces étiquettes risquerait de réintroduire IDO1 par une voie détournée."},
      {p:"Chaque cellule cible reçoit un voisinage de 20 µm défini par les centres cellulaires, avec une marge de 30 µm au bord du champ. L'ARN d'IDO1, l'ARN non attribué et l'ARN de toute cellule cible sont masqués <b>avant</b> la construction du graphe, de sorte que la cible ne puisse pas se prédire elle-même."},
      {p:"La comparaison oppose deux modèles ajustés sur les mêmes plis : une référence construite sur les comptages d'ARN, et le même modèle enrichi des 1 024 dimensions de Laminar. La validation est croisée, emboîtée, patient par patient — 13 plis externes et 12 plis internes chacun."},
      {p:"La référence spatiale est bâtie sur les comptages géniques par bandes de distance : jusqu’à 10 µm, puis au-delà de 10 et jusqu’à 20 µm. La détection est modélisée par régression logistique à pénalité L2, constante non pénalisée ; la quantité par une régression de Poisson, jugée séparément sur sa déviance. Les fréquences observées sont conservées — les classes ne sont pas rééquilibrées, ce qui fausserait la calibration — et chaque patient pèse autant que les autres."},
      {p:"Le résultat principal se lit au score de Brier, puis en précision moyenne et en AUROC. Le gain de Brier se compte à l’envers des deux autres : référence moins modèle enrichi. Ce n’est pas une proportion de cellules corrigées."},
      {p:"Trois rayons sont prévus sur les mêmes cellules — 10, 20 et 30 µm — et deux expériences : le voisinage seul, puis le voisinage augmenté des ARN de la cellule centrale hors IDO1. Les prélèvements d’un même patient ne sont jamais séparés."},
      {p:"Le protocole complet, les sources de données et les contrôles figurent dans les méthodes détaillées [5]. Le suivi de l'encodage en cours est accessible depuis la barre du haut."}
    ],
    resultats:[
      {p:"Chaque phase porte son statut réel. Deux sont mesurées, une est en préparation, une reste une hypothèse."},
      {table:{caption:"Les quatre phases de l'étude, leur question et l'état des preuves.",
        head:['Phase','Question','Preuve'],
        rows:[
          ['1 · Prédiction spatiale',"Quelles cellules tumorales ont un fibroblaste à proximité ?","<b>Mesuré.</b> Le classement s'améliore dans 256 régions sur 318."],
          ['2 · Identité cellulaire',"Quelles cellules portent IDO1 ?","<b>Observé.</b> Dans les 13 tumeurs, part d'ARN plus grande dans les cellules dendritiques activées."],
          ['3 · Prédire IDO1',"Les autres ARN prédisent-ils IDO1 chez un patient laissé de côté ?","<b>Proposé.</b> Aucun score de prédiction à ce jour."],
          ['4 · Formate et purines',"Ces voisinages localisent-ils des différences d'usage du formate ?","<b>Hypothèse ouverte.</b> Demande des mesures métaboliques appariées."]
        ]}},
      {h3:'Prédiction spatiale',id:'phase-1',tag:['Mesuré','done']},
      {p:"Dans cinq fenêtres Xenium, nous avons comparé des paires de cellules déjà étiquetées tumorales, dont une seule avait un centre de fibroblaste à moins de 20 µm, en demandant laquelle le modèle classe en premier."},
      {p:"L'AUC régionale moyenne passe de <b>0,588 à 0,703</b>, soit un gain de <b>0,115</b>. Le classement s'améliore dans <b>256 régions sur 318</b>, se dégrade dans 54 et reste inchangé dans 8. La comparaison porte sur 12 056 cellules étiquetées tumorales."},
      {statement:{t:'Ce que ce résultat établit',p:"Les trois canaux de couleur ajoutent de l'information de classement à la référence spécifiée, dans ces tissus. L'ARN contribue à la fois aux couleurs et aux étiquettes de type cellulaire."}},
      {h3:'Identité cellulaire et ARN',id:'phase-2',tag:['Observé','done']},
      {p:"Dans les <b>13 tumeurs</b> de la cohorte Shiau [3], IDO1 représente une part d'ARN plus grande dans les cellules dendritiques activées que dans les cellules malignes. Le constat vaut pour les 13 tumeurs, sans exception."},
      {h3:'Prédire IDO1',id:'phase-3',tag:['Proposé',null]},
      {p:"Le filtre d'entrée a passé les contrôles sur extraits et le plan de validation est scellé. <b>Aucun score de prédiction n'existe à ce jour</b> : l'encodage des voisinages est en cours, et la phase statistique ne peut commencer qu'après."},
      {h3:'Formate et purines',id:'phase-4',tag:['Hypothèse ouverte','open']},
      {p:"Éprouver cette quatrième question demande des mesures métaboliques appariées aux mêmes tissus, dont nous ne disposons pas. Elle est énoncée ici pour être tenue ouverte, non pour être conclue."}
    ],
    limites:[
      {p:"La confirmation indépendante de l'identité des fibroblastes, dans le travail Xenium présenté plus haut, manque toujours : l'ARN contribue à la fois aux couleurs de Laminar et aux étiquettes de type cellulaire. Un gain de classement peut donc refléter en partie une circularité."},
      {p:"Le nombre d'itérations sur données réelles, le coût de l'ajustement de Poisson et la durée des huit comparaisons secondaires restent estimés et non mesurés. Les cinq facteurs de pénalité par bloc sont une proposition, pas un résultat."},
      {p:"Le travail Xenium présenté plus haut porte sur une autre cohorte, une autre plateforme et d’autres gènes. Aucun de ses résultats ne transfère mécaniquement à ce protocole."},
      {p:"L’intervalle à 95 % prévu est exploratoire : obtenu par rééchantillonnage apparié des patients, il reste conditionnel aux modèles ajustés et ne couvre pas l’incertitude d’un nouvel apprentissage. L’étendue des retraits successifs est un diagnostic de stabilité, pas un intervalle de confiance."},
      {p:"Trois points restent ouverts, déclarés ici avant les résultats. D’abord la version exacte des poids de Laminar-b employés en local : le corpus annoncé mentionne des données Xenium et Atera, sans les coupes CosMx de Shiau — l’encodeur n’a donc peut-être jamais vu ce type de données. Ensuite un recoupement éventuel des donneurs entre cohortes, que nous n’avons pas vérifié. Enfin le registre avant filtrage d’un prélèvement, U4-a, qui manque."}
    ],
    references:[
      {refs:[
        {t:"Newman AC et coll. Immune-regulated IDO1-dependent tryptophan metabolism is source of one-carbon units for pancreatic cancer and stellate cells. <i>Molecular Cell</i>, 2021;81(11):2290–2302.",h:'https://pubmed.ncbi.nlm.nih.gov/33831358/'},
        {t:"Nengroo MA, Ben-Sahra I et coll. Accumulation of succinate suppresses de novo purine synthesis through succinylation-mediated control of the mitochondrial folate cycle. <i>Molecular Cell</i>, 2025;85(22):4215–4228.",h:'https://pubmed.ncbi.nlm.nih.gov/41161310/'},
        {t:"Shiau C et coll. Spatially resolved analysis of pancreatic cancer identifies therapy-associated remodeling of the tumor microenvironment. <i>Nature Genetics</i>, 2024;56(11):2466–2478.",h:'https://doi.org/10.1038/s41588-024-01890-9'},
        {t:"Laminar — représentation du contexte moléculaire des transcrits.",h:'https://elihei2.github.io/laminar/'},
        {t:"Méthodes et données de la présente étude.",h:'https://github.com/mazy06/laminar-atlas/blob/main/METHODS.md'}
      ]},
      {note:"Les éditions interactives antérieures de cette étude, avec leurs figures et leurs explorateurs de tissus, restent consultables dans l'édition archivée."}
    ],
    origin:{"alt": "Cellule animale en coupe. Les mitochondries orange entourent le noyau.", "title": "Ce qui a conduit à cette question", "link": "Comprendre les articles", "href": "articles.html", "intro": "Le formate fournit du carbone pour fabriquer les purines. Les travaux de Newman motivent notre choix d’IDO1. Ceux de Ben-Sahra posent la question de l’approvisionnement de la cellule quand la mitochondrie fournit moins de formate. Les cartes de Carina Shiau permettent de situer les ARN dans les tumeurs du pancréas. Un travail antérieur sur cinq fenêtres Xenium, portant sur d’autres gènes, a montré que le voisinage pouvait informer un classement : l’AUC régionale moyenne y passe de 0,588 à 0,703. Il répond à une autre question, sur une autre cohorte, et ne préjuge en rien de ce qui suit."},
    phases:[{"tag": "Phase 1", "t": "Fixer les cibles", "s": "Fait · 71 851 cellules admissibles", "h": "#methodes"}, {"tag": "Phase 2", "t": "Encoder les voisinages", "s": "En cours · 71 206 voisinages à 20 µm", "h": "#methodes"}, {"tag": "Phase 3", "t": "Comparer à la référence", "s": "À venir · score de Brier", "h": "#resultats"}, {"tag": "Phase 4", "t": "Éprouver le résultat", "s": "À venir · un patient retiré à la fois", "h": "#limites"}],
    horizon:{t:"L’horizon, hors de portée de cette étude", p:"Même favorable, le résultat ne dira rien de l’activité enzymatique d’IDO1, de la production de formate, ni de la succinylation de SHMT2. Ces mécanismes demandent d’autres mesures que des ARN et leurs positions."},
    people:[{"name": "Issam Ben-Sahra, PhD", "org": "Northwestern University · 2025", "text": "Comment l’excès de succinate freine la production de formate dans la mitochondrie.", "profil": "etude-v1.html#chercheur", "href": "etude-v1.html#s5", "read": "Nengroo et al. ↗", "img": "portraits/ben-sahra.jpg", "mono": null}, {"name": "Alice Newman, PhD", "org": "University of Glasgow · 2021", "text": "Comment une cellule cancéreuse du pancréas peut fournir du formate à une cellule stellaire.", "profil": "etude-v1.html#newman", "href": "etude-v1.html#newman-etude", "read": "Newman et al. ↗", "img": null, "mono": "AN"}, {"name": "Carina Shiau", "org": "Massachusetts General Hospital · 2024", "text": "Comment les cartes de 13 tumeurs du pancréas éclairent les relations entre les cellules cancéreuses et leurs voisines.", "profil": "etude-v1.html#carina-shiau", "href": "etude-v1.html#shiau", "read": "Shiau et al. ↗", "img": null, "mono": "CS"}],
    ends:[{t:'Jeu de données · coupes',h:'coupes/'},{t:'Édition archivée',h:'etude-v1.html'},
          {t:'Dépôt GitHub',h:'https://github.com/mazy06/laminar-atlas'}]
  },
  en: {
    lang:'en', tool:'Dataset', contents:'Contents', pin:'Pin the contents',
    open:'Open the contents', close:'Close',
    eyebrow:'Pancreatic cancer · A four-phase study',
    title:'Can Laminar predict IDO1 expression in pancreatic cancer?',
    lede:'Can we locate the regions where malignant cells express the most IDO1 in a new patient, using only the other RNA molecules and their positions?',
    meta:[['Status','Phase 2 · neighbourhood encoding under way'],
          ['Cohorts','13 CosMx tumours · antecedent on 5 Xenium windows'],
          ['Neighbourhoods','20 µm, defined by centres'],
          ['Revised','24 December 2026']],
    abstractTitle:'Abstract',
    abstract:[
      'Laminar represents each transcript in the context of the molecules around it. We test what that spatial context adds beyond the local mix of cell types, on two measurable tasks and then on a third that remains open.',
      'On ranking tumour cells by fibroblast proximity, mean regional AUC rises from 0.588 to 0.703 (gain 0.115) across 318 Xenium regions. In the 13 tumours of the Shiau cohort, IDO1 accounts for a greater share of RNA in activated dendritic cells than in malignant cells. Prediction of IDO1 itself remains untested: no score exists to date.'
    ],
    h:{question:'Question and frame', methodes:'Data and methods', resultats:'Results',
       limites:'Limitations', references:'References'},
    question:[
      {p:'The central question is one of prediction, not description: in a held-out patient, do the neighbouring RNAs and their positions suffice to point out the regions rich in IDO1?'},
      {p:'Two studies of formate metabolism motivate it. Newman and colleagues [1] identified a route from tryptophan to formate in pancreatic cancer models. Nengroo, Ben-Sahra and colleagues [2] showed how excess succinate limits mitochondrial formate production. Both converge on a carbon source for purines; we do not know whether one route compensates for the other.'},
      {statement:{t:'What this study does not do',p:'It measures no metabolic flux. The link to formate is a working hypothesis, stated so that it can be tested later, not a result.'}}
    ],
    methodes:[
      {p:'Targets are chosen by fluorescence, before any filtering on RNA: epithelial profiles whose PanCK signal exceeds the field’s third quartile, with CD3 and CD45 below it. Of 746,737 cells, 83,009 pass this filter and 71,851 remain admissible once the edge margin is applied. Shiau discards cells with fewer than 60 transcripts and types cells partly on RNA; leaning on those labels would risk letting IDO1 back in by a side door.'},
      {p:'Each target cell receives a 20 µm neighbourhood defined by cell centres, with a 30 µm margin from the field edge. IDO1 RNA, unassigned RNA and the RNA of every target cell are masked <b>before</b> the graph is built, so that a target cannot predict itself.'},
      {p:'The comparison sets two models fitted on the same folds against each other: a reference built on RNA counts, and the same model enriched with the 1,024 Laminar dimensions. Validation is nested and cross-validated patient by patient — 13 outer folds, each with 12 inner folds.'},
      {p:'The spatial reference is built on gene counts by distance band: up to 10 µm, then beyond 10 and up to 20 µm. Detection is modelled by logistic regression with an L2 penalty and an unpenalised intercept; quantity by a Poisson regression judged separately on its deviance. Observed frequencies are kept — classes are not rebalanced, which would distort calibration — and every patient carries the same weight.'},
      {p:'The headline result is read as a Brier score, then as average precision and AUROC. The Brier gain counts the other way round from those two: reference minus enriched model. It is not a proportion of cells put right.'},
      {p:'Three radii are planned on the same cells — 10, 20 and 30 µm — and two experiments: the neighbourhood alone, then the neighbourhood together with the central cell’s RNA other than IDO1. Samples from one patient are never split apart.'},
      {p:'The full protocol, data sources and controls are in the detailed methods [5]. The monitor for the encoding now under way is reachable from the top bar.'}
    ],
    resultats:[
      {p:'Each phase carries its real status. Two are measured, one is in preparation, one remains a hypothesis.'},
      {table:{caption:'The four phases of the study, their question and the state of the evidence.',
        head:['Phase','Question','Evidence'],
        rows:[
          ['1 · Spatial prediction','Which tumour cells have a nearby fibroblast?','<b>Measured.</b> The ranking improved in 256 of 318 regions.'],
          ['2 · Cell identity','Which cells carry IDO1?','<b>Observed.</b> In all 13 tumours, a greater share of RNA in activated dendritic cells.'],
          ['3 · Predicting IDO1','Do other RNAs predict IDO1 in a held-out patient?','<b>Proposed.</b> No prediction score to date.'],
          ['4 · Formate and purines','Do these neighbourhoods locate differences in formate use?','<b>Open hypothesis.</b> Requires matched metabolic measurements.']
        ]}},
      {h3:'Spatial prediction',id:'phase-1',tag:['Measured','done']},
      {p:'In five Xenium windows we compared pairs of cells already labelled as tumour cells, only one of which had a fibroblast centre within 20 µm, asking which one the model ranks first.'},
      {p:'Mean regional AUC rises from <b>0.588 to 0.703</b>, a gain of <b>0.115</b>. The ranking improved in <b>256 of 318 regions</b>, fell in 54 and was unchanged in 8. The comparison covers 12,056 tumour-labelled cells.'},
      {statement:{t:'What this result establishes',p:'The three colour channels add ranking information to the specified reference, in these tissues. RNA contributes both to the colours and to the cell-type labels.'}},
      {h3:'Cell identity and RNA',id:'phase-2',tag:['Observed','done']},
      {p:'In the <b>13 tumours</b> of the Shiau cohort [3], IDO1 represents a greater share of RNA in activated dendritic cells than in malignant cells. This holds for all 13 tumours, without exception.'},
      {h3:'Predicting IDO1',id:'phase-3',tag:['Proposed',null]},
      {p:'The input filter passed its checks on excerpts and the validation plan is sealed. <b>No prediction score exists to date</b>: the encoding of neighbourhoods is still running, and the statistical phase can only begin afterwards.'},
      {h3:'Formate and purines',id:'phase-4',tag:['Open hypothesis','open']},
      {p:'Testing this fourth question requires metabolic measurements matched to the same tissues, which we do not have. It is stated here to be kept open, not to be settled.'}
    ],
    limites:[
      {p:'Independent confirmation of fibroblast identity, in the Xenium work presented above, is still missing: RNA contributes both to the Laminar colours and to the cell-type labels. A ranking gain may therefore reflect circularity in part.'},
      {p:'The iteration count on real data, the cost of the Poisson fit and the duration of the eight secondary comparisons remain estimated, not measured. The five per-block penalty factors are a proposal, not a result.'},
      {p:'The Xenium work presented above rests on a different cohort, a different platform and different genes. None of its results transfers mechanically to this protocol.'},
      {p:'The planned 95% interval is exploratory: obtained by paired resampling of patients, it stays conditional on the fitted models and does not cover the uncertainty of a fresh training run. The spread across successive withdrawals is a diagnostic of stability, not a confidence interval.'},
      {p:'Three points remain open, declared here before the results. First, the exact version of the Laminar-b weights used locally: the declared corpus lists Xenium and Atera data, without the CosMx sections of Shiau — so the encoder may never have seen this kind of data. Second, a possible overlap of donors between cohorts, which we have not checked. And last, the pre-filtering registry of one sample, U4-a, which is missing.'}
    ],
    references:[
      {refs:[
        {t:'Newman AC et al. Immune-regulated IDO1-dependent tryptophan metabolism is source of one-carbon units for pancreatic cancer and stellate cells. <i>Molecular Cell</i>, 2021;81(11):2290–2302.',h:'https://pubmed.ncbi.nlm.nih.gov/33831358/'},
        {t:'Nengroo MA, Ben-Sahra I et al. Accumulation of succinate suppresses de novo purine synthesis through succinylation-mediated control of the mitochondrial folate cycle. <i>Molecular Cell</i>, 2025;85(22):4215–4228.',h:'https://pubmed.ncbi.nlm.nih.gov/41161310/'},
        {t:'Shiau C et al. Spatially resolved analysis of pancreatic cancer identifies therapy-associated remodeling of the tumor microenvironment. <i>Nature Genetics</i>, 2024;56(11):2466–2478.',h:'https://doi.org/10.1038/s41588-024-01890-9'},
        {t:'Laminar — representing the molecular context of transcripts.',h:'https://elihei2.github.io/laminar/'},
        {t:'Methods and data for the present study.',h:'https://github.com/mazy06/laminar-atlas/blob/main/METHODS.md'}
      ]},
      {note:'The earlier interactive editions of this study, with their figures and tissue explorers, remain available in the archived edition.'}
    ],
    origin:{"alt": "Cross section of an animal cell. Orange mitochondria surround the nucleus.", "title": "What led to this question", "link": "Explore the papers", "href": "articles.html", "intro": "Formate supplies carbon for purine synthesis. Newman’s work motivated our choice of IDO1. Ben-Sahra’s work raises the question of how cells obtain carbon when mitochondria supply less formate. Carina Shiau’s maps locate RNA molecules in pancreatic tumors. Earlier work on five Xenium windows, on other genes, showed that the neighbourhood can inform a ranking: mean regional AUC there rises from 0.588 to 0.703. It answers a different question, on a different cohort, and settles nothing about what follows."},
    phases:[{"tag": "Phase 1", "t": "Fix the targets", "s": "Done · 71,851 admissible cells", "h": "#methodes"}, {"tag": "Phase 2", "t": "Encode the neighbourhoods", "s": "Under way · 71,206 neighbourhoods at 20 µm", "h": "#methodes"}, {"tag": "Phase 3", "t": "Compare with the reference", "s": "To come · Brier score", "h": "#resultats"}, {"tag": "Phase 4", "t": "Test the result", "s": "To come · one patient withheld at a time", "h": "#limites"}],
    horizon:{t:'The horizon, beyond the reach of this study', p:'Even a favourable result will say nothing about the enzymatic activity of IDO1, about formate production, or about the succinylation of SHMT2. Those mechanisms call for measurements other than RNA and its positions.'},
    people:[{"name": "Issam Ben-Sahra, PhD", "org": "Northwestern University · 2025", "text": "How excess succinate limits the supply of formate from mitochondria.", "profil": "etude-v1.html#chercheur", "href": "etude-v1.html#s5", "read": "Nengroo et al. ↗", "img": "portraits/ben-sahra.jpg", "mono": null}, {"name": "Alice Newman, PhD", "org": "University of Glasgow · 2021", "text": "How a pancreatic cancer cell can supply formate to a neighboring stellate cell.", "profil": "etude-v1.html#newman", "href": "etude-v1.html#newman-etude", "read": "Newman et al. ↗", "img": null, "mono": "AN"}, {"name": "Carina Shiau", "org": "Massachusetts General Hospital · 2024", "text": "How maps of 13 pancreatic tumors reveal the relationships between cancer cells and their neighbors.", "profil": "etude-v1.html#carina-shiau", "href": "etude-v1.html#shiau", "read": "Shiau et al. ↗", "img": null, "mono": "CS"}],
    ends:[{t:'Dataset · sections',h:'coupes/'},{t:'Archived edition',h:'etude-v1.html'},
          {t:'GitHub repository',h:'https://github.com/mazy06/laminar-atlas'}]
  }
};
