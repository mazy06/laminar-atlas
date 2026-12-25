"""Compléments en français. Chaque chiffre vient du texte intégral de la publication citée."""
from .figures import barres, cycle, pas, sources, traceurs, transport

N25 = 'https://pmc.ncbi.nlm.nih.gov/articles/PMC12616479/'
N21 = 'https://pmc.ncbi.nlm.nih.gov/articles/PMC8189438/'
S24 = 'https://pmc.ncbi.nlm.nih.gov/articles/PMC11816915/'
CHOISIR = 'Choisir une étape'


def ouvre(ident, numero, titre):
    return (f'<section id="{ident}" aria-labelledby="t-{ident}"><p class="aj-marque">Complément</p>'
            f'<div class="chapter"><span class="step">{numero}</span>'
            f'<h2 id="t-{ident}" tabindex="-1">{titre}</h2></div>')


def source(url, ou):
    return (f'<p class="nw-cite"><a href="{url}" target="_blank" rel="noopener noreferrer">{ou} ↗</a></p></section>')


F_CYCLE = pas('fig-cycle', 'C1', {
    'choisir': CHOISIR, 'titre': 'Quelles enzymes du cycle comptent pour les purines ?',
    'alt': 'Les huit enzymes du cycle de Krebs testées une à une. Seule la perte de SDHA ou de FH réduit nettement la synthèse des purines.',
    'langue': 'fr', 'cycle': ('Cycle', 'de Krebs'), 'purines': 'Purines',
    'etats': ('Synthèse active', 'Pas de forte baisse', 'Forte baisse', 'Forte baisse'),
    'etapes': ('Intact', 'Six enzymes', 'SDHA', 'FH'),
    'notes': (
        ('Le point de départ', 'L’équipe retire une enzyme à la fois dans des cellules HeLa. Elle mesure ensuite la quantité de carbone 14 de la glycine qui rejoint l’ARN, un reflet de la synthèse des purines.'),
        ('Retirer CS, ACO2, IDH3α, OGDH, SUCLG1 ou MDH2', 'Ces six suppressions n’entraînent pas de baisse marquée. Un cycle perturbé ne suffit donc pas à expliquer l’effet.'),
        ('Retirer SDHA', 'Le succinate s’accumule, le fumarate et l’aspartate diminuent, et la synthèse des purines chute. Un apport de formate la rétablit.'),
        ('Retirer FH', 'La synthèse chute aussi, mais pour une autre raison : le fumarate accumulé freine l’enzyme ADSL, plus loin dans la voie. Le formate n’y change rien.')),
    'legende': 'Le niveau des purines est schématique : il indique le sens de l’effet, pas sa valeur. D’après les figures 3B, 3C, 4E à 4G, S4H et S4I de l’article.'}, cycle)

F_TRACEURS = pas('fig-traceurs', 'C2', {
    'choisir': 'Choisir un traceur', 'titre': 'Ce que chaque traceur marque dans une purine',
    'alt': 'Noyau purique. Selon le traceur, ce sont deux azotes, trois atomes de la glycine, deux carbones de la sérine ou les cinq carbones de l’hypoxanthine qui portent la marque.',
    'langue': 'fr', 'sdh': 'SDH bloquée',
    'masses': (('M+2', '↓ Baisse'), ('M+3', '↓ Baisse'), ('M+2', '↓ Baisse'), ('M+5', '↑ Hausse')),
    'etapes': ('Glutamine', 'Glycine', 'Sérine', 'Hypoxanthine'),
    'notes': (
        ('Glutamine marquée à l’azote 15', 'Elle apporte N3 et N9. L’IMP gagne deux unités de masse. Ce signal baisse quand la SDH manque, alors que les pyrimidines UMP et CMP continuent d’incorporer l’azote.'),
        ('Glycine marquée au carbone 13 et à l’azote 15', 'Elle entre d’un bloc et apporte C4, C5 et N7, soit trois unités. Le signal baisse dans les cellules et dans des tumeurs CT-26 chez la souris.'),
        ('Sérine marquée sur son troisième carbone', 'Ce carbone passe par SHMT2 et le formate, puis occupe C2 et C8. Le signal baisse : c’est l’étape que les auteurs relient à la succinylation de SHMT2.'),
        ('Hypoxanthine marquée sur ses cinq carbones', 'C’est une purine déjà construite, que la cellule récupère. Son utilisation augmente quand la SDH manque : la voie de sauvetage prend le relais.')),
    'legende': 'M+2 signifie que la molécule pèse deux unités de plus que sa forme ordinaire. Les positions reprennent la figure 08. La masse M+5 est déduite du traceur employé ; l’article rapporte la hausse de l’AMP et du GMP marqués. D’après les figures 2B à 2H, 4C, 4D, 5A et 5B.'}, traceurs)

F_SOURCES = pas('fig-sources', 'C4', {
    'choisir': 'Choisir une condition', 'titre': 'Fermer une source de carbone, puis les deux',
    'alt': 'La sérine et le tryptophane fournissent tous deux des unités à un carbone. La prolifération ne ralentit fortement que si les deux sources sont fermées.',
    'langue': 'fr', 'ouverte': 'Ouverte', 'fermee': 'Fermée', 'serine': 'Sérine', 'milieu': 'du milieu', 'trp': 'Tryptophane', 'via': 'via IDO1', 'sortie': 'Prolifération',
    'etats': ('Normale', 'Peu changée', 'Peu changée', 'Très ralentie'),
    'etapes': ('Témoin', 'Sans sérine', 'IDO1 inhibée', 'Les deux'),
    'notes': (
        ('Deux sources ouvertes', 'Des cellules tumorales de souris modifiées pour produire IDO1 disposent de sérine et de tryptophane. Les deux peuvent fournir des unités à un carbone (1 C).'),
        ('Sans sérine dans le milieu', 'La prolifération change peu. La part du tryptophane dans la sérine et les purines de la cellule augmente, à condition qu’IDO1 soit active.'),
        ('Avec l’épacadostat, un inhibiteur d’IDO1', 'La prolifération change peu : la sérine du milieu suffit.'),
        ('Sans sérine et avec l’épacadostat', 'La prolifération ralentit fortement. Chez la souris, l’association freine aussi la tumeur, mais l’effet est nettement moins marqué qu’en culture.')),
    'legende': 'Les flux sont schématiques. D’après les figures 4C à 4F de l’article. L’essai chez la souris emploie des animaux immunodéprimés, pour isoler l’effet métabolique de l’effet immunitaire de l’inhibiteur.'}, sources)

F_FORMATE = barres('fig-formate', 'C3', {
    'titre': 'Formate libéré par les cellules cancéreuses',
    'lignes': (('HPAF-II', 13.3, 16.1, '13,3 sur 29,4'), ('CFPAC-1', 8.5, 5.8, '8,5 sur 14,3')),
    'echelle': (30, 10), 'mesure': ('Formate issu du tryptophane', 'En femtomoles par cellule et par heure'),
    'note': 'La partie grise représente les autres sources, jusqu’au total libéré.',
    'legende': 'En femtomoles par cellule et par heure, sous interféron gamma, dans un milieu cinq fois plus riche en sérine qu’en tryptophane (0,4 mM contre 0,08 mM). La part « autres sources » est la différence entre le total et la part du tryptophane. D’après le texte et la figure S5A de l’article.'})

F_SCOTIA = pas('fig-scotia', 'C5', {
    'choisir': CHOISIR, 'titre': 'Comment SCOTIA estime un dialogue entre cellules',
    'alt': 'Un amas de fibroblastes et deux amas de cellules malignes. Seul l’amas malin situé à moins de 50 micromètres est retenu, puis des liens d’épaisseur variable relient les cellules qui portent le ligand et le récepteur.',
    'langue': 'fr', 'caf': 'CAF', 'mal': 'Malignes', 'pres': '< 50 µm', 'loin': '> 50 µm',
    'etapes': ('Regrouper', 'Voisiner', 'Exprimer', 'Relier'),
    'notes': (
        ('Des cellules aux amas', 'Dans chaque champ, les cellules d’un même type sont regroupées selon leur position. Ici, des fibroblastes associés au cancer (CAF) et deux amas de cellules malignes.'),
        ('Garder les amas voisins', 'Deux amas sont comparés seulement si leurs cellules les plus proches sont à moins de 50 µm. L’amas de droite est écarté.'),
        ('Repérer le ligand et le récepteur', 'Le modèle lit l’ARN du ligand dans les cellules émettrices et celui du récepteur dans les cellules cibles. Un point doré marque les cellules qui expriment leur gène.'),
        ('Transporter au moindre coût', 'Le transport optimal relie les cellules en tenant compte à la fois de la distance et de l’expression. Un lien épais indique un score élevé. Le calcul est refait sur 50 tirages où l’expression est mélangée, pour écarter les liens dus au hasard.')),
    'legende': 'Positions et épaisseurs inventées pour l’exemple. D’après la figure 4A et la section Méthodes de l’article. SCOTIA signifie <i>spatially constrained optimal transport interaction analysis</i>.'}, transport)

F_PAIRES = barres('fig-paires', 'C6', {
    'titre': 'Les 84 paires ligand–récepteur qui diffèrent entre les deux groupes',
    'lignes': (('Tumeurs traitées', 24, 0, '24 paires'), ('Tumeurs non traitées', 60, 0, '60 paires, dont 34 liées aux intégrines et 7 à WNT')),
    'echelle': (60, 20), 'mesure': ('Paires enrichies', 'Des CAF vers les cellules malignes'),
    'legende': 'Paires où un ligand des CAF et un récepteur des cellules malignes sont significativement enrichis dans un groupe. D’après les figures 5A et 5B de l’article.'})

AJOUTS = {
    's10': ouvre('nengroo-origine', 'C1', 'Comment l’équipe est arrivée à la SDH')
    + '<p>L’étude ne part pas du succinate. Elle part d’une carte de dépendances : dans plus de 700 lignées cancéreuses, quels gènes deviennent indispensables en même temps ? Les gènes de la SDH s’y regroupent avec <strong>GART</strong> et <strong>UMPS</strong>, deux enzymes qui fabriquent les nucléotides. NDUFS1, un gène d’un autre complexe de la chaîne respiratoire, forme une branche à part.</p>'
    '<p>Un second indice vient d’un criblage CRISPR portant sur 232 gènes du métabolisme. Pendant 21 jours, des cellules poussent avec ou sans un inhibiteur de la SDH, l’acide 3-nitropropionique. Sous inhibiteur, elles dépendent davantage des gènes de synthèse des purines, dont PFAS et GMPS.</p>'
    '<p>Restait à savoir si toute panne du cycle de Krebs produit cet effet. L’équipe a retiré huit enzymes, une par une.</p>'
    + F_CYCLE + source(N25, 'Figures 1A à 1H et 3A à 3G dans l’article')
    + ouvre('nengroo-traceurs', 'C2', 'Lire un traçage isotopique')
    + '<p>Mesurer la quantité d’une molécule ne dit pas à quelle vitesse la cellule la fabrique. Un réservoir peut rester plein parce que l’entrée et la sortie ont ralenti ensemble. Le traçage lève l’ambiguïté : on fournit un nutriment alourdi et l’on cherche sa trace dans le produit. L’équipe a croisé quatre traceurs, qui éclairent chacun une partie différente de la purine.</p>'
    + F_TRACEURS
    + '<p>Les pyrimidines demandent une nuance. UMP et CMP restent presque stables, mais les formes destinées à l’ADN, <strong>dUMP</strong> et <strong>dTMP</strong>, chutent nettement. Les auteurs y voient la trace du même manque de carbone, puisque la fabrication du thymidylate en dépend aussi.</p>'
    + source(N25, 'Figures 2A à 2H, S1F à S1I et 4C à 4D dans l’article'),

    's12': ouvre('nengroo-chiffres', 'C3', 'Ce qu’il faut savoir de l’essai chez la souris')
    + '<p>L’essai compare quatre groupes de six souris porteuses de tumeurs CT-26 : témoin, acide 3-nitropropionique (30 mg/kg), 6-mercaptopurine (15 mg/kg), et les deux. En culture, l’équipe a choisi des doses volontairement faibles. À dose maximale, le blocage de la SDH aurait masqué l’effet de l’association.</p>'
    '<dl class="nw-evidence"><div><dt>Le formate suffit-il à relancer la croissance ?</dt><dd><b>Sauvetage par les métabolites · figures S4J à S4L</b>Non. Il rétablit la synthèse des purines, pas la croissance. Il faut lui associer du pyruvate, qui rétablit le citrate, précurseur des lipides. Les auteurs y voient un manque du côté de la synthèse des lipides.</dd></div>'
    '<div><dt>La toxicité a-t-elle été évaluée ?</dt><dd><b>Suivi des animaux · figures S5D à S5F</b>En partie : poids, réponse à la douleur et une enzyme du foie, sans signe d’alerte. Le cœur, les reins et le sang n’ont pas été étudiés de façon systématique. La SDH est indispensable aux organes qui consomment beaucoup d’énergie.</dd></div>'
    '<div><dt>Pourquoi des tumeurs à SDH mutée existent-elles ?</dt><dd><b>Discussion</b>C’est un paradoxe que les auteurs relèvent : la perte de la SDH freine les cellules, mais elle est associée à certains cancers. Ils proposent une adaptation à long terme, qui passerait par l’épigénétique, HIF1-α ou le sauvetage des purines. Cette explication n’est pas testée dans l’étude.</dd></div></dl>'
    + source(N25, 'Figure 5 et section des limites dans l’article'),

    'newman-preuves': ouvre('newman-contexte', 'C4', 'Quand une cellule cancéreuse exprime-t-elle IDO1 ?')
    + '<p>IDO1 n’est pas un trait fixe de la cellule. Les mêmes cellules tumorales l’expriment ou non selon leur environnement. C’est un point essentiel pour qui cherche à la prédire à partir du voisinage.</p>'
    '<table class="simple"><thead><tr><th scope="col">Environnement</th><th scope="col">IDO1</th></tr></thead><tbody>'
    '<tr><th scope="row">Culture ordinaire</th><td data-label="IDO1">Très faible ou indétectable</td></tr>'
    '<tr><th scope="row">Culture avec interféron gamma</th><td data-label="IDO1"><b class="teal">Forte hausse</b></td></tr>'
    '<tr><th scope="row">Culture en trois dimensions, sans support</th><td data-label="IDO1">Hausse plus modérée, par la voie JAK/STAT3</td></tr>'
    '<tr><th scope="row">Souris immunodéprimées</th><td data-label="IDO1">Absente ou très faible</td></tr>'
    '<tr><th scope="row">Souris au système immunitaire intact</th><td data-label="IDO1"><b class="teal">Forte dans plusieurs tumeurs</b>, variable d’une tumeur à l’autre</td></tr></tbody></table>'
    '<p>Dans les tumeurs de souris examinées, IDO1 est plus abondante dans les cellules cancéreuses que dans le stroma. Des images publiques de tumeurs humaines vont dans le même sens. Les auteurs rapportent aussi, sur des données publiques, une survie plus courte des patients dont la tumeur exprime fortement IDO1. C’est une corrélation.</p>'
    '<div class="recap"><b>Pourquoi c’est important pour notre étude</b>L’interféron gamma vient de cellules immunitaires. L’idée que le voisinage renseigne sur IDO1 a donc un fondement biologique. Elle reste à démontrer dans nos coupes, où l’on mesure l’ARN et non l’activité de l’enzyme.</div>'
    + source(N21, 'Figures 1, 2, S1 et S5C à S5D dans l’article')
    + ouvre('newman-quantites', 'C5', 'Quelle place le tryptophane prend-il ?')
    + '<p>La sérine passe pour la principale source d’unités à un carbone. L’équipe a mesuré ce que deux lignées humaines libèrent quand IDO1 est active.</p>' + F_FORMATE
    + '<p>Le tryptophane fournit donc environ la moitié du formate libéré. En comparant le formate à la kynurénine, l’autre produit de cette voie, les auteurs estiment qu’un tiers du formate issu d’IDO1 reste dans la cellule et que deux tiers en sortent. C’est cette part qui devient disponible pour les voisines.</p>'
    '<p>Que se passe-t-il si l’on ferme cette source ? Tout dépend de l’autre.</p>' + F_SOURCES
    + '<h3>Les réserves des auteurs</h3><ul><li>Le traçage chez la souris repose sur une injection unique et une mesure à trois heures. Une perfusion continue serait nécessaire pour quantifier l’effet.</li>'
    '<li>L’essai sur la croissance doit être repris chez des souris immunocompétentes, où l’inhibiteur agit à la fois sur le métabolisme et sur l’immunité.</li>'
    '<li>L’expression d’IDO1 varie beaucoup d’une tumeur à l’autre, et ce qui la règle reste mal compris. Les essais cliniques d’inhibiteurs d’IDO1 avaient donné des résultats mitigés au moment de l’article.</li></ul>'
    + source(N21, 'Figures 4, 5A et S5A à S5B, et section des limites dans l’article'),

    'newman-limites': ouvre('shiau-etude', 'S1', 'Que change un traitement dans le voisinage des cellules ?')
    .replace('<p class="aj-marque">', '<div class="eyebrow nw-tag">Shiau, Cao et al. · Nature Genetics · 2024</div><p class="aj-marque">')
    + '<p>Le cancer du pancréas résiste souvent à la chimiothérapie. Les cellules malignes n’y sont pas seules : fibroblastes, vaisseaux et cellules immunitaires les entourent. Carina Shiau, Jingyi Cao et leurs collègues ont cherché ce qui distingue ces voisinages dans des tumeurs déjà traitées et dans des tumeurs qui ne l’ont pas été.</p>'
    '<table class="simple"><thead><tr><th scope="col">L’étude en chiffres</th><th scope="col">Valeur</th></tr></thead><tbody>'
    '<tr><th scope="row">Tumeurs opérées</th><td data-label="Valeur">13, dont 7 sans traitement préalable et 6 traitées</td></tr>'
    '<tr><th scope="row">Traitement reçu</th><td data-label="Valeur">Chimiothérapie, le plus souvent FOLFIRINOX, puis radiothérapie</td></tr>'
    '<tr><th scope="row">Champs observés</th><td data-label="Valeur">309, d’environ 985 × 662 µm chacun</td></tr>'
    '<tr><th scope="row">Gènes mesurés</th><td data-label="Valeur">960, et 30 de plus dans une partie des prélèvements</td></tr>'
    '<tr><th scope="row">Cellules retenues</th><td data-label="Valeur">717 493, avec au moins 60 transcrits chacune</td></tr></tbody></table>'
    '<p>Ces effectifs sont ceux de l’article. Notre protocole applique ses propres filtres aux données déposées, et ses effectifs diffèrent : ils figurent dans la section <a href="./#methodes">Données et méthodes</a> de l’étude.</p>'
    '<h3>Des glandes plutôt homogènes</h3><p>L’équipe a délimité 2 828 glandes malignes, de 17 cellules en médiane. Dans 65 % d’entre elles, un seul sous-type occupe plus de 70 % des cellules. Les cellules malignes se ressemblent donc davantage entre voisines que ne le voudrait le hasard.</p>'
    '<p>Les fibroblastes ne se répartissent pas non plus au hasard. Ceux de type myofibroblastique se tiennent plus près des cellules malignes que ceux de type inflammatoire. Un sous-type malin rare, dit progéniteur de type neural, fait exception : ses cellules côtoient surtout les fibroblastes inflammatoires.</p>'
    + source(S24, 'Figures 1 à 3 dans l’article')
    + ouvre('shiau-scotia', 'S2', 'Mesurer un dialogue entre deux cellules')
    + '<p>Une cellule peut envoyer un signal, le <strong>ligand</strong>, qu’une autre capte avec un <strong>récepteur</strong>. L’ARN renseigne sur les deux, mais une paire n’a de sens que si les cellules sont proches. L’équipe a conçu pour cela une méthode, SCOTIA.</p>'
    + F_SCOTIA + '<p>Le plus grand écart entre tumeurs traitées et non traitées concerne les signaux que les fibroblastes adressent aux cellules malignes.</p>' + F_PAIRES
    + '<p>Dans les tumeurs traitées, les signaux enrichis comprennent la famille de l’<strong>interleukine 6</strong>, avec les paires CLCF1–CNTFR et LIF–IL6ST. Dans les tumeurs non traitées dominent les contacts avec la matrice, par les intégrines, et la voie WNT. Des paires de l’interféron, dont IFNG–IFNGR1, y sont aussi plus présentes.</p>'
    + source(S24, 'Figures 4 et 5 et section Méthodes dans l’article')
    + ouvre('shiau-preuves', 'S3', 'Du signal repéré à l’effet démontré')
    + '<p>Un score calculé sur des ARN reste une prédiction. L’équipe l’a confronté à d’autres données, puis à une expérience.</p>'
    '<dl class="nw-evidence"><div><dt>Retrouve-t-on ces paires ailleurs ?</dt><dd><b>Données indépendantes · figures 6 et 7</b>En partie. Les variations concordent avec un jeu d’ARN de noyaux isolés, et plusieurs paires réapparaissent dans des tumoroïdes de souris traités au 5-fluorouracile, dont CLCF1–CNTFR.</dd></div>'
    '<div><dt>L’interleukine 6 protège-t-elle les cellules ?</dt><dd><b>Test de viabilité · figure 8C</b>Dans deux lignées humaines sur trois, Panc0203 et Panc1, son ajout améliore la survie face au 5-fluorouracile. Aucun effet de ce type n’est rapporté pour la troisième, AsPC1.</dd></div>'
    '<div><dt>Peut-on attribuer ces différences au traitement ?</dt><dd><b>Limites déclarées</b>Pas directement. Les tumeurs traitées et non traitées viennent de patients différents. Les tumeurs traitées ont en outre été choisies parce qu’elles avaient mal répondu, afin qu’il reste assez de tissu à analyser.</dd></div></dl>'
    '<h3>Ce que cette étude apporte à la nôtre, et ce qu’elle ne dit pas</h3>'
    '<p>Elle fournit les cartes, les images et les annotations. Elle montre aussi que le voisinage d’une cellule maligne porte une information mesurable. Mais le nom d’IDO1 n’apparaît ni dans le texte ni dans les légendes de l’article : les questions que nous posons sur ce gène sont les nôtres, pas une conclusion des auteurs. Nous n’avons pas examiné ses fichiers supplémentaires sur ce point.</p>'
    '<p>Les échelles diffèrent également. SCOTIA relie des amas distants de moins de 50 µm. Notre protocole résume les cellules situées à moins de 20 µm de chaque cible.</p>'
    '<div class="recap"><b>À retenir</b>L’article établit des différences de voisinage entre deux groupes de tumeurs et un effet de l’interleukine 6 dans deux lignées. Avec 13 tumeurs non appariées, il ne démontre pas à lui seul l’effet d’un traitement chez un patient.</div>'
    + source(S24, 'Figures 6 à 8 et discussion dans l’article'),
}

INTRO = ('<p class="aj-avis">Le texte et les figures viennent de l’édition archivée. Les sections marquées '
         '<b>Complément</b> ont été ajoutées en décembre 2026, à partir du texte intégral des trois publications.</p>')
CREDITS = 'Dessins'
