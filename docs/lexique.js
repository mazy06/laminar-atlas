/* Lexique des termes techniques.
 *
 * Les 78 termes, leurs synonymes et leurs definitions sont repris mot pour
 * mot de l'edition archivee (docs/guide/10x-{fr,en}.txt), de meme que la
 * construction de l'index et le parcours du texte. Seule la presentation
 * change : l'archive ouvrait un panneau au clic, ici une infobulle parait
 * au survol et a la mise au point clavier.
 */
(function () {
  'use strict';

  function lexiqueFr() {
    var SVG = {};
    const G = {
    f1score:{t:'Score F1',c:'évaluation',d:`Le score F1 combine la précision, qui demande combien de réponses positives sont correctes, et le rappel, qui demande combien de cas ont été retrouvés. Plus le score est proche de 1, plus les deux sont élevés.`},
    ari:{t:'Indice de Rand ajusté (ARI)',c:'évaluation',d:`Ce score vérifie si deux classements regroupent les mêmes paires de points. Il corrige la part d’accord attendue par hasard. Un score de 1 correspond à des groupes identiques, même si leurs noms ou leurs couleurs changent.`},
    knn:{t:'Plus proches voisins (kNN)',c:'classification',d:`Pour classer une région, on cherche les régions qui lui ressemblent le plus dans la représentation choisie. Leur vote détermine la réponse. Ces voisines peuvent se trouver loin sur la coupe.`},
    maille:{t:'Maille',c:'analyse spatiale',d:`Côté d’une case de la grille posée sur le tissu. Une maille de 16 µm regroupe quatre cases de 8 µm, ce qui lisse les variations locales et peut mélanger plusieurs types de cellules.`},
    marquage:{t:'Enrichissement isotopique',c:'métabolisme',d:`Part des molécules qui portent un atome marqué après avoir reçu un traceur. Cette fraction dépend notamment du temps écoulé et de la disponibilité du traceur. Une valeur isolée ne donne pas un débit absolu.`},
    sirt5:{t:'SIRT5',c:'enzyme',d:`La sirtuine 5 est une enzyme présente notamment dans les mitochondries. Elle utilise le NAD⁺ pour retirer le groupement succinyle de certaines lysines. Leur chaîne latérale peut alors retrouver sa charge positive.`},
    desuccinylation:{t:'Désuccinylation',c:'modification chimique',d:`Retrait du groupement succinyle d’une lysine. Le carboxylate négatif part avec ce groupement. Au pH physiologique, l’amine libérée capte un proton et retrouve une charge de +1.`},
    nadplus:{t:'NAD⁺',c:'coenzyme',d:`Le nicotinamide adénine dinucléotide est une molécule dont se servent de nombreuses enzymes. Lors de la désuccinylation, SIRT5 consomme du NAD⁺. Une partie, l’ADP-ribose, reçoit le succinyle. L’autre, le nicotinamide, est libérée.`},
    cellule:{t:'Cellule',c:'notion de base',a:'cellule',d:`L’unité de base du vivant. Une cellule échange de la matière et de l’énergie avec son environnement. Les cellules d’un tissu communiquent et dépendent souvent les unes des autres.`},
    enzyme:{t:'Enzyme',c:'notion de base',a:'enzyme',d:`Molécule, généralement une protéine, qui accélère une réaction sans être consommée par celle-ci.`,w:`Quand l’activité d’une enzyme diminue, l’effet peut se propager à plusieurs voies qui utilisent les mêmes molécules.`},
    substrat:{t:'Substrat',c:'notion de base',d:`La molécule sur laquelle une enzyme travaille. Le substrat entre, le produit sort.`},
    flux:{t:'Flux, débit',c:'notion clé',d:`La vitesse à laquelle les molécules traversent une voie métabolique. C'est différent de la quantité présente : un tuyau peut être plein à ras bord et ne rien débiter du tout.`,s:SVG.flux,w:`Toute la démonstration repose sur cette distinction. L'équipe ne compte pas seulement les molécules, elle mesure les débits — c'est ce qui lui permet de localiser le bouchon.`},
    proteine:{t:'Protéine',c:'notion de base',a:'proteine',d:`Une chaîne d'acides aminés repliée en une forme précise, qui détermine ce qu'elle sait faire. Les protéines sont les ouvrières de la cellule : elles catalysent, transportent, structurent, signalent.`},
    acideamine:{t:'Acide aminé',c:'notion de base',d:`Les petites unités dont les protéines sont faites. Il en existe vingt sortes, chacune avec sa chimie propre — certaines acides, d'autres basiques, d'autres hydrophobes. L'ordre dans lequel elles s'enchaînent décide du repliement, donc de la fonction.`},
    gene:{t:'Gène',c:'notion de base',d:`Portion d’ADN utilisée pour produire un ARN. Dans le cas d’un gène codant une protéine, l’ARN messager sert de modèle à l’assemblage des acides aminés.`},
    adn:{t:'ADN',c:'notion de base',a:'adn',d:`La très longue molécule qui contient tous les plans de la cellule, rangée dans le noyau. Pour se diviser, une cellule doit la recopier intégralement — d'où son besoin massif de briques élémentaires.`},
    metabolite:{t:'Métabolite',c:'notion de base',d:`Une petite molécule que la cellule fabrique, transforme ou consomme au fil de sa chimie. Par opposition aux grosses molécules — protéines, ADN — qui, elles, exécutent les tâches.`},
    metabolisme:{t:'Métabolisme',c:'notion de base',d:`L'ensemble des réactions chimiques d'une cellule, organisées en chaînes de montage : démonter les nutriments pour en tirer l'énergie, et assembler les molécules dont la cellule a besoin.`},
    compartiment:{t:'Compartiment cellulaire',c:'notion de base',d:`Une cellule n'est pas un sac homogène. Elle contient des espaces séparés par des membranes, chacun avec sa propre chimie : le noyau, la mitochondrie, le cytosol.`,w:`Cette séparation est essentielle ici : le carbone est prélevé dans la mitochondrie mais les purines sont assemblées dehors. Il faut donc un transport, et c'est ce transport qui se tarit.`},
    noyau:{t:'Noyau',c:'compartiment cellulaire',d:`Le coffre où l'ADN est rangé et protégé. C'est de là que partent les copies de travail des gènes.`},
    mitochondrie:{t:'Mitochondrie',c:'compartiment cellulaire',d:`La chaudière de la cellule : c'est là que les nutriments sont brûlés et que l'énergie est produite. Elle possède sa propre membrane, son propre ADN, et une chimie partiellement séparée du reste.`,a:'mitochondrie2'},
    cytosol:{t:'Cytosol',c:'compartiment cellulaire',d:`Le liquide qui remplit la cellule autour des compartiments — l'atelier général. C'est là que les purines sont assemblées.`},
    
    succinate:{t:'Succinate',c:'métabolite',d:`Intermédiaire du cycle de Krebs que la SDH transforme en fumarate. Le blocage de la SDH peut entraîner son accumulation.`,w:`Les chercheurs observent aussi une hausse du succinyl-CoA, qui peut donner le groupe succinyle à des protéines.`},
    krebs:{t:'Cycle de Krebs',c:'voie métabolique',d:`La chaîne de montage centrale de la cellule : huit réactions disposées en boucle, qui achèvent de démonter sucres et graisses pour en extraire l'énergie.`,s:SVG.krebs,w:`Parce que c'est une boucle fermée, couper une seule étape fait s'accumuler ce qui se trouve juste avant. C'est tout le mécanisme du barrage.`},
    sdh:{t:'SDH — succinate déshydrogénase',c:'enzyme',d:`L'enzyme qui transforme le succinate en fumarate. Sa singularité : elle appartient à la fois au cycle de Krebs et à la chaîne respiratoire — la seule dans ce cas.`,w:`Chez l'humain, des mutations héritées de SDH causent des tumeurs rares. En laboratoire, on la bloque chimiquement pour reproduire la situation à volonté.`},
    respiratoire:{t:'Chaîne respiratoire',c:'machinerie cellulaire',d:`La série de complexes logés dans la membrane de la mitochondrie qui récupère les électrons arrachés aux nutriments pour fabriquer l'énergie. C'est là que l'oxygène que nous respirons est finalement consommé.`},
    fumarate:{t:'Fumarate',c:'métabolite',d:`L'étape qui suit le succinate dans le cycle. Quand SDH est bloquée, il manque — ce qui en faisait un suspect plausible. Les auteurs le testent, et l'écartent.`},
    germinale:{t:'Mutation germinale',c:'génétique',d:`Une mutation présente dès l'œuf fécondé, donc dans toutes les cellules du corps et transmissible aux enfants. Par opposition à une mutation apparue dans une seule cellule au cours de la vie.`},
    npa:{t:'3-nitropropionate',c:'outil de laboratoire',d:`Une toxine d'origine naturelle qui bloque SDH de façon irréversible. Utilisée ici comme interrupteur chimique.`},
    atpenine:{t:'Atpénine A5',c:'outil de laboratoire',d:`Un second inhibiteur de SDH, de structure chimique sans aucun rapport avec le premier.`,w:`C'est un contrôle, pas une redondance. Si deux molécules aussi différentes donnent le même résultat, l'effet vient du blocage de l'enzyme et non d'un effet parasite propre à l'une d'elles.`},
    concentration:{t:'Concentration · mM et µM',c:'unités',d:`Combien de molécules se trouvent dans un volume donné. Un millimolaire (mM) vaut mille micromolaires (µM).`,s:SVG.conc,w:`Le passage de 300 µM à 15 mM n'est pas une variation d'intensité, c'est un changement de nature. À faible dose une molécule circule ; à forte dose elle sature l'espace et se met à réagir avec ce qu'elle rencontre.`},
    
    succinylcoa:{t:'Succinyl-CoA',c:'métabolite activé',d:`Molécule constituée d’un groupement succinyle lié au coenzyme A. Elle intervient dans le cycle de Krebs et peut transférer le succinyle à une lysine.`},
    lysine:{t:'Lysine',c:'acide aminé',a:'lysine',d:`L'un des vingt acides aminés. Sa particularité : elle se termine par une amine chargée positivement, souvent exposée à la surface de la protéine. C'est une cible de choix pour les modifications chimiques.`},
    arginine:{t:'Arginine',c:'acide aminé',a:'arginine',d:`Un autre acide aminé, lui aussi chargé positivement, mais dont la chimie ne permet pas d'être succinylé.`,w:`Remplacer une lysine par une arginine est l'astuce standard du biochimiste : on obtient une protéine qui garde exactement sa charge mais devient insensible à la modification. Si elle résiste, c'est que la modification était bien la cause.`},
    succinylation:{t:'Succinylation',c:'modification chimique',d:`Fixation d’un groupement succinyle sur une lysine. Au pH physiologique, la chaîne latérale passe généralement de +1 à −1. Dans la mitochondrie, cette réaction peut se produire spontanément.`},
    acetylation:{t:'Acétylation',c:'modification chimique',d:`La modification cousine, bien plus étudiée, qui annule la charge positive d'une lysine sans en apporter de nouvelle : de +1 à 0.`,w:`La comparaison donne la mesure de ce qui se passe ici. La succinylation va de +1 à −1 et encombre davantage. Pour un site actif tenu par une lysine positive, ce n'est pas un réglage fin, c'est une inversion.`},
    ptm:{t:'Modification post-traductionnelle',c:'notion clé',d:`Un changement chimique apporté à une protéine après sa fabrication. Le gène n'a pas bougé, la protéine est la même, mais son comportement change.`,s:SVG.dogme,w:`C'est le point qui décide de tout pour notre projet. Une méthode qui mesure quels gènes sont allumés ne verra jamais ce niveau-là, quelle que soit sa précision.`},
    spectro:{t:'Spectrométrie de masse',c:'technique',d:`Une technique qui pèse les molécules avec une précision extrême. Un groupement ajouté alourdit son fragment d'une quantité connue : on repère ainsi quelle protéine est modifiée, et sur quel acide aminé exactement.`,a:'spectro'},
    proteomique:{t:'Protéomique, succinylome',c:'technique',d:`L'étude de toutes les protéines d'un échantillon à la fois. Le succinylome est la liste complète des protéines succinylées — établie sans hypothèse préalable, ce qui fait sa force.`},
    residu:{t:'Résidu · K200, K245',c:'nomenclature',d:`Un résidu est un acide aminé une fois intégré dans la chaîne. On le désigne par une lettre et un numéro : K est le code de la lysine, le nombre donne sa position depuis le début de la protéine. K200 est donc la lysine en 200ᵉ position.`},
    cristallo:{t:'Cristallographie',c:'technique',d:`Pour connaître la forme d'une protéine en trois dimensions, on la cristallise et on la bombarde de rayons X. Les structures obtenues sont déposées dans une banque publique.`,w:`C'est ainsi qu'on sait que K200 et K245 pointent vers l'extérieur, donc accessibles. Un acide aminé enfoui au cœur de la protéine ne pourrait pas être modifié.`},
    anticorps:{t:'Anticorps, immunoblot',c:'technique',d:`Un anticorps est une protéine qui reconnaît une forme précise ; on s'en sert pour détecter une cible dans un échantillon. Il en existe qui ne reconnaissent une protéine que lorsqu'elle porte une modification à un endroit donné.`,w:`Il n'en existe aucun pour K200 ni K245. C'est une limite reconnue : la preuve repose entièrement sur la spectrométrie de masse et sur les mutants, sans visualisation directe.`},
    
    shmt2:{t:'SHMT2',c:'enzyme',a:'enzyme',d:`La sérine hydroxyméthyltransférase mitochondriale transfère un carbone de la sérine à un dérivé du folate. La succinylation peut freiner cette activité.`},
    folate:{t:'Folate · vitamine B9',c:'transporteur',d:`Le folate est un porteur : il capte un atome de carbone d'un côté et le relâche de l'autre. Le cycle du folate est le circuit de ces échanges.`,w:`C'est la même voie dont la carence pendant la grossesse provoque des malformations — parce qu'un embryon qui se divise vite a un besoin massif de nucléotides.`},
    serine:{t:'Sérine',c:'acide aminé',a:'serine',d:`Un acide aminé ordinaire. Ici c'est la matière première : c'est d'elle qu'on arrache le carbone qui servira à bâtir les purines.`},
    glycine:{t:'Glycine',c:'acide aminé',a:'glycine',d:`Le plus petit des acides aminés, ce qui reste de la sérine une fois son carbone prélevé. Mais ce n'est pas un déchet : elle fournit elle-même trois des neuf atomes du noyau purique.`},
    formate:{t:'Formate',c:'métabolite',d:`Petite molécule qui transporte un carbone. La mitochondrie peut l’exporter vers le cytosol où il alimente le cycle du folate.`,w:`Dans les expériences présentées, fournir du formate restaure la synthèse des purines malgré une activité réduite de SHMT2.`},
    mthfd:{t:'MTHFD2 et MTHFD1L',c:'enzymes',d:`Les deux enzymes qui prennent la suite de SHMT2 : la première oxyde le carbone capté, la seconde le libère sous forme de formate.`,w:`L'article ne tranche pas laquelle des deux contribue le plus — c'est une des limites que les auteurs reconnaissent.`},
    
    purine:{t:'Purines et pyrimidines',c:'briques du vivant',d:`Les deux familles de briques qui composent l'ADN et l'ARN. Les purines — A et G — ont deux anneaux soudés, neuf atomes en tout. Les pyrimidines — C, T et U — n'en ont qu'un.`,a:['adenine','cytosine'],w:`Cette différence de construction explique tout le résultat. Les purines sont bâties atome par atome et consomment deux carbones du folate ; les pyrimidines n'en consomment qu'au stade de la thymine.`},
    nucleotide:{t:'Nucléotide',c:'briques du vivant',a:'adenine',d:`Une brique complète d'ADN ou d'ARN : une base, un sucre, et un à trois phosphates. Un nucléoside est la même chose sans les phosphates.`},
    imp:{t:'IMP',c:'nucléotide',d:`Le premier nucléotide purique achevé, le carrefour d'où dérivent ensuite l'AMP et le GMP. Le mesurer, c'est mesurer la sortie directe de la chaîne de fabrication.`},
    atp:{t:'ATP, GTP, AMP, GMP',c:'nucléotides',a:'atp',d:`Les nucléotides puriques sous leurs différentes formes. L'ATP est la monnaie énergétique universelle de la cellule : c'est elle qu'on dépense pour toute tâche coûteuse.`},
    prpp:{t:'PRPP',c:'métabolite',d:`Le socle sur lequel le noyau purique est bâti : un sucre activé, prêt à recevoir les atomes un par un.`,w:`Son accumulation est la signature d'un embouteillage. La matière première arrive mais n'est plus consommée — preuve que le blocage est à l'intérieur de la voie, et non en amont.`},
    pyrimidines:{t:'UMP, CMP, dUMP, dTMP',c:'nucléotides',d:`Les nucléotides pyrimidiques. UMP et CMP entrent dans l'ARN ; dUMP et dTMP appartiennent à l'ADN.`,w:`Le profil observé est très informatif : UMP et CMP ne bougent presque pas, mais dUMP et dTMP chutent. Seule la branche qui consomme du carbone du folate est touchée.`},
    thymine:{t:'Thymine, thymidylate',c:'nucléotide',d:`La lettre T de l'ADN. Sa fabrication est la seule étape pyrimidique qui consomme un carbone du folate — ce qui explique qu'elle tombe avec les purines alors que ses voisines résistent.`},
    aspartate:{t:'Aspartate, glutamine',c:'acides aminés',d:`Deux acides aminés qui fournissent les atomes d'azote du noyau purique : l'aspartate en donne un, la glutamine deux.`,w:`L'aspartate chute aussi quand SDH est bloquée, ce qui en faisait le suspect le plus évident. Le rendre à la cellule ne sauve pourtant rien : l'hypothèse tombe.`},
    denovo:{t:'De novo',c:'expression',d:`Littéralement, à partir de zéro. Fabriquer une molécule atome par atome, par opposition à la récupérer toute faite dans le milieu.`},
    sauvetage:{t:'Voie de sauvetage',c:'voie métabolique',s:SVG.routes,d:`La cellule recycle des bases ou des nucléosides disponibles dans son environnement ou issus de la dégradation de ses propres molécules.`},
    transporteur:{t:'Transporteur',c:'protéine',d:`Une protéine plantée dans la membrane, qui fait passer une molécule précise de l'extérieur vers l'intérieur. C'est la porte d'entrée — et on peut la fermer au lieu de bloquer l'enzyme.`},
    
    mercaptopurine:{t:'6-mercaptopurine',c:'médicament',a:'gelule',d:`Analogue de purine qui perturbe le métabolisme des nucléotides après sa transformation dans la cellule. Les chercheurs l’ont étudié en association avec un inhibiteur de la SDH dans des modèles précliniques.`},
    letalite:{t:'Létalité par combinaison',c:'stratégie',s:SVG.combi,d:`Situation où deux perturbations deviennent mortelles lorsqu’elles sont réunies, alors que chacune est tolérée séparément. Un simple ralentissement de croissance ne suffit pas à la démontrer.`},
    fh:{t:'Fumarate hydratase',c:'enzyme',d:`L'enzyme de l'étape suivante du cycle de Krebs. Son déficit cause lui aussi un cancer, et fait lui aussi chuter les purines.`,w:`Mais le formate n'y sauve rien, parce que le fumarate inhibe une enzyme située plus bas sur la voie. Même symptôme, bouchon différent. Ce contre-exemple montre que le mécanisme décrit est spécifique et non une banalité des défauts mitochondriaux.`},
    
    epigenetique:{t:'Épigénétique',c:'régulation',a:['histone','histone_ac'],d:`Les marques chimiques posées sur l'ADN et sur les protéines qui l'emballent, et qui décident quels gènes sont accessibles à la lecture. La séquence ne change pas, seulement ce qui en est lisible.`},
    paragangliome:{t:'Paragangliome, phéochromocytome',c:'tumeurs',d:`Des tumeurs rares du système nerveux et de la glande surrénale, souvent causées par des mutations héritées de SDH. Ce sont elles qui posent le paradoxe : si le succinate éteint la fabrication des purines, comment ces cellules prolifèrent-elles ?`},
    crispr:{t:'CRISPR',c:'technique',d:`L'outil qui permet de couper un gène choisi pour observer ce que la cellule ne sait plus faire sans lui. C'est devenu la façon standard de tester le rôle d'un gène.`,s:SVG.crispr},
    lignee:{t:'Lignée cellulaire',c:'modèle expérimental',a:'boite',d:`Des cellules issues d'une tumeur humaine, cultivées indéfiniment en laboratoire. Pratiques et reproductibles, mais éloignées d'une vraie tumeur dans un vrai organisme.`},
    souris:{t:'Modèle de souris immunocompétent',c:'modèle expérimental',a:'souris',d:`Une tumeur de souris greffée sur une souris de la même souche, qui conserve donc un système immunitaire intact. Plus proche de la réalité qu'une tumeur humaine greffée sur une souris sans défenses.`,w:`C'est un point fort du travail. Mais la lignée utilisée possède une SDH parfaitement normale : le modèle ne reproduit donc pas une tumeur à SDH mutée.`},
    organoide:{t:'Organoïde, xénogreffe',c:'modèle expérimental',a:'organoide',d:`Un organoïde est un mini-tissu cultivé en trois dimensions, qui reconstitue l'architecture d'un vrai organe ; une xénogreffe est une tumeur de patient implantée chez une souris. Les deux conservent la diversité et l'organisation qu'une lignée cellulaire perd en se simplifiant.`,w:`Ce sont précisément ces modèles qui manquent à l'étude pour trancher l'hypothèse thérapeutique.`},
    pyruvate:{t:'Pyruvate',c:'métabolite',d:`Le produit de la dégradation du sucre, et le carburant d'entrée du cycle de Krebs.`},
    
    tracage:{t:'Traçage isotopique',c:'technique',d:`On nourrit les cellules avec une molécule dont certains atomes sont d'une version plus lourde que la normale, puis on regarde dans quelles molécules ces atomes lourds réapparaissent.`,s:SVG.tracage,w:`C'est la seule façon de mesurer un débit plutôt qu'une quantité. Retrouver l'atome lourd de la sérine dans la purine prouve que le chemin est réellement emprunté, et à quelle vitesse.`},
    arnm:{t:'ARN messager',c:'notion clé',d:`La copie de travail d'un gène, fabriquée pour servir de plan à la production d'une protéine. Compter les ARN messagers revient à savoir quels gènes sont allumés — pas ce que font les protéines une fois fabriquées.`,s:SVG.dogme,w:`Toute la question du pont avec Laminar tient là. La bascule vers le sauvetage se fait sans qu'un seul ARN messager bouge.`},
    transcrit:{t:'Transcrit',c:'notion',d:`Un ARN messager présent à un endroit donné du tissu. Les méthodes spatiales modernes savent les localiser un par un, par millions, en conservant leurs coordonnées.`},
    transcriptomique:{t:'Transcriptomique',c:'technique',d:`La mesure de tous les ARN messagers d'un échantillon à la fois. Dans sa version spatiale, on conserve en plus la position de chaque transcrit dans le tissu — c'est la donnée que lit Laminar.`},
    metabolomique:{t:'Métabolomique',c:'technique',d:`La mesure de tous les métabolites d'un échantillon. Dans sa version spatiale, on obtient une carte des concentrations à travers le tissu.`,w:`C'est l'une des deux mesures qu'il faudrait confronter au champ d'embeddings pour tester s'il prédit quoi que ce soit du métabolisme local.`},
    coupes:{t:'Coupes voisines, coupes sériées',c:'méthode',d:`Des tranches successives découpées dans un même bloc de tissu, séparées de quelques micromètres. L'une sert à une mesure, sa voisine à une autre : on compare ainsi deux techniques sur presque exactement la même anatomie.`,s:SVG.coupes,w:`C'est le dispositif qui rendrait le test de calibration possible, et c'est ce qui manque aujourd'hui pour trancher.`},
    embedding:{t:"Champ d'embeddings",c:'apprentissage automatique',d:`La sortie de Laminar. À chaque point du tissu, le modèle associe une liste de nombres qui résume le contenu du voisinage. Deux endroits biologiquement semblables reçoivent des listes semblables, même éloignés l'un de l'autre.`},
    laminar:{t:'Laminar',c:'modèle',d:`Le modèle de fondation pour tissus dont nous testons les sorties dans ce projet. Il apprend sans annotations, en prédisant une partie du tissu à partir du reste, et produit un champ continu.`},
    resolution:{t:'Résolution',c:'notion',d:`La finesse du détail qu'une mesure peut distinguer.`,w:`Le point important de la conclusion : augmenter la résolution ne fera jamais apparaître une succinylation. Ce n'est pas un problème de finesse, c'est un problème de couche — la modification n'est pas dans la donnée mesurée, à aucune échelle.`}
    };
    
    /* ===================== alias ===================== */
    const ALIAS = {f1score:['score F1','F1'],ari:['ARI','indice de Rand ajusté'],knn:['kNN'],maille:['maille'],marquage:['enrichissement isotopique'],sirt5:['SIRT5','sirtuine 5'],desuccinylation:['désuccinylation'],nadplus:['NAD⁺','NAD+'],
    cellule:['cellule','cellules','cellulaire'],
    enzyme:['enzyme','enzymes','enzymatique'],
    substrat:['substrat','substrats'],
    flux:['flux','débit','débits'],
    proteine:['protéine','protéines','protéiques'],
    acideamine:['acide aminé','acides aminés'],
    gene:['gène','gènes','expression génique'],
    adn:['ADN','ARN'],
    metabolite:['métabolite','métabolites'],
    metabolisme:['métabolisme','métabolique','métaboliques'],
    compartiment:['compartiments','compartiment'],
    noyau:['noyau'],
    mitochondrie:['mitochondrie','mitochondriaux','mitochondrial','mitochondriale'],
    cytosol:['cytosol'],
    succinate:['succinate'],
    krebs:['cycle de Krebs'],
    sdh:['SDH','succinate déshydrogénase'],
    respiratoire:['chaîne respiratoire'],
    fumarate:['fumarate'],
    germinale:['mutation héritée','mutations héritées','mutation germinale'],
    npa:['3-nitropropionate'],
    atpenine:['atpénine A5'],
    concentration:['concentration','millimolaires','micromolaires','mM','µM'],
    succinylcoa:['succinyl-CoA'],
    lysine:['lysine','lysines'],
    arginine:['arginine'],
    succinylation:['succinylation','succinylées','succinylée','succinylé','succinyler','succinyle'],
    acetylation:['acétylation'],
    ptm:['modification post-traductionnelle','modifiée chimiquement','modification chimique'],
    spectro:['spectrométrie de masse'],
    proteomique:['protéomique','succinylome'],
    residu:['résidus','résidu','K200','K245'],
    cristallo:['cristallographie','en trois dimensions'],
    anticorps:['anticorps'],
    shmt2:['SHMT2'],
    folate:['folate','vitamine B9'],
    serine:['sérine'],
    glycine:['glycine'],
    formate:['formate'],
    mthfd:['MTHFD2','MTHFD1L'],
    purine:['purine','purines','purique','puriques','pyrimidine','pyrimidines','pyrimidique','pyrimidiques'],
    nucleotide:['nucléotide','nucléotides'],
    imp:['IMP'],
    atp:['ATP','GTP','AMP','GMP'],
    prpp:['PRPP'],
    pyrimidines:['UMP','CMP','dUMP','dTMP'],
    thymine:['thymine','thymidylate'],
    aspartate:['aspartate','glutamine'],
    denovo:['de novo'],
    sauvetage:['voie de sauvetage','sauvetage'],
    transporteur:['transporteur','transporteurs'],
    mercaptopurine:['6-mercaptopurine'],
    letalite:['létalité par combinaison'],
    fh:['fumarate hydratase'],
    epigenetique:['épigénétique'],
    paragangliome:['paragangliomes','paragangliome','phéochromocytomes','phéochromocytome'],
    crispr:['CRISPR'],
    lignee:['lignée cellulaire','lignées cellulaires','lignées tumorales','lignées'],
    souris:['modèle de souris','tumeur de souris','souris'],
    pyruvate:['pyruvate'],
    organoide:['organoïdes','organoïde','xénogreffes','xénogreffe'],
    tracage:['traçage isotopique','traçage'],
    arnm:['ARN messager','ARN messagers'],
    transcrit:['transcrits','transcrit'],
    transcriptomique:['transcriptomique','transcriptionnelle','transcriptionnelles','transcriptionnel'],
    metabolomique:['métabolomique'],
    coupes:['coupes voisines','coupes sériées','coupe de tissu','coupes'],
    embedding:["champ d'embeddings",'champ'],
    laminar:['Laminar'],
    resolution:['résolution']
    };
    
    /* ===================== balisage ===================== */
    const norm = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
                       .replace(/[\u2019\u02bc]/g,"'").replace(/\s+/g,' ').trim();
    Object.assign(G,{"ido1": {"t": "IDO1", "c": "enzyme", "d": "L’indoleamine 2,3-dioxygénase 1 amorce une voie de dégradation du tryptophane qui peut fournir du formate. Détecter son ARN ne mesure pas son activité."}, "trypt": {"t": "Tryptophane", "c": "acide aminé", "d": "Un constituant des protéines. Sa dégradation peut aussi fournir un carbone que les cellules utilisent pour fabriquer des purines."}, "stell": {"t": "Cellule stellaire pancréatique", "c": "cellule", "d": "Cellule du tissu de soutien du pancréas. Elle peut produire des composants de la matrice qui entoure les cellules. Un signal ACTA2 seul ne suffit pas pour l’identifier."}, "carb13": {"t": "Carbone 13", "c": "traçage", "d": "Une forme stable du carbone, un peu plus lourde que le carbone 12. On la distingue par la masse pour suivre un atome au cours des transformations chimiques."}});
    Object.assign(ALIAS,{"ido1": ["IDO1"], "trypt": ["tryptophane"], "stell": ["cellule stellaire", "cellules stellaires", "cellules stellaires pancréatiques"], "carb13": ["carbone 13"]});
    return { G: G, ALIAS: ALIAS, norm: norm };
  }

  function lexiqueEn() {
    var SVG = {};
    const G = {
    f1score:{t:'F1 score',c:'evaluation',d:`F1 combines precision, the fraction of positive predictions that are correct, with recall, the fraction of true cases found. A score close to 1 requires both to be high.`},
    ari:{t:'Adjusted Rand index (ARI)',c:'evaluation',d:`This index measures whether two groupings place the same pairs of points together, adjusting for chance agreement. A score of 1 means the groups are identical even if their names or colors differ.`},
    knn:{t:'Nearest neighbors (kNN)',c:'classification',d:`To classify a region, we find the most similar regions in the chosen representation. Their vote determines the result. These neighbors may be far apart on the tissue section.`},
    maille:{t:'Bin size',c:'spatial analysis',d:`The side length of a square in the tissue grid. A 16 µm bin combines four 8 µm bins, smoothing local variation and potentially mixing several cell types.`},
    marquage:{t:'Isotope enrichment',c:'metabolism',d:`The fraction of molecules that carry a labeled atom after a tracer is supplied. This fraction depends on time and tracer availability. One measurement alone cannot give absolute flux.`},
    sirt5:{t:'SIRT5',c:'enzyme',d:`Sirtuin 5 is an enzyme found in mitochondria and other locations. It uses NAD⁺ to remove succinyl groups from certain lysines, allowing their side chains to regain a positive charge.`},
    desuccinylation:{t:'Desuccinylation',c:'chemical modification',d:`Removal of a succinyl group from lysine. The negative carboxylate leaves with it. At physiological pH the free amine takes up a proton and regains a charge of +1.`},
    nadplus:{t:'NAD⁺',c:'coenzyme',d:`Nicotinamide adenine dinucleotide is used by many enzymes. SIRT5 consumes NAD⁺ during desuccinylation. One part, ADP-ribose, receives the succinyl group. The other, nicotinamide, is released.`},
    cellule:{t:'Cell',c:'basic concept',a:'cellule',d:`The basic unit of life. A cell exchanges matter and energy with its surroundings. Cells in a tissue communicate and often depend on one another.`},
    enzyme:{t:'Enzyme',c:'basic concept',a:'enzyme',d:`A molecule, usually a protein, that speeds up a reaction without being consumed in the process.`,w:`When an enzyme becomes less active, the effect can spread to several pathways that use the same molecules.`},
    substrat:{t:'Substrate',c:'basic concept',d:`The molecule on which an enzyme acts. A substrate enters the reaction and a product emerges.`},
    flux:{t:'Flux, flow rate',c:'key concept',d:`The rate at which molecules move through a metabolic pathway. A full tube may have no flow at all, so amount alone cannot tell us the rate.`,s:SVG.flux,w:`The researchers measure both amounts and rates. Comparing them helps identify which step is limiting the pathway.`},
    proteine:{t:'Protein',c:'basic concept',a:'proteine',d:`A chain of amino acids folded into a particular shape that helps determine its function. Proteins catalyze reactions, carry molecules, support structures and transmit signals.`},
    acideamine:{t:'Amino acid',c:'basic concept',d:`A building block of proteins. The twenty standard amino acids have different chemical properties. Some are acidic, others basic or hydrophobic. Their sequence influences folding and function.`},
    gene:{t:'Gene',c:'basic concept',d:`A segment of DNA used to produce RNA. In a protein-coding gene, messenger RNA provides the template for assembling amino acids.`},
    adn:{t:'DNA',c:'basic concept',a:'adn',d:`A long molecule that stores genetic information. Most of it is in the nucleus. Before dividing, a cell must copy its DNA, which requires a large supply of building blocks.`},
    metabolite:{t:'Metabolite',c:'basic concept',d:`A small molecule that a cell makes, transforms or consumes during its chemical reactions.`},
    metabolisme:{t:'Metabolism',c:'basic concept',d:`All the chemical reactions in a cell, organized into pathways that break down nutrients for energy and build the molecules the cell needs.`},
    compartiment:{t:'Cell compartment',c:'basic concept',d:`A cell contains regions with distinct chemical environments, such as the nucleus, mitochondria and cytosol. Membranes separate many of these regions.`,w:`Carbon is taken from serine in mitochondria, while purines are assembled in the cytosol. Carbon must travel between the two, and that supply can fall.`},
    noyau:{t:'Nucleus',c:'cell compartment',d:`The compartment that stores and protects most of the cell’s DNA. Working copies of genes originate here.`},
    mitochondrie:{t:'Mitochondrion',c:'cell compartment',d:`An organelle that extracts energy from nutrients. Mitochondria have their own membranes, DNA and a chemical environment partly separate from the rest of the cell.`,a:'mitochondrie2'},
    cytosol:{t:'Cytosol',c:'cell compartment',d:`The fluid surrounding organelles inside the cell. This is where purines are assembled.`},
    succinate:{t:'Succinate',c:'metabolite',d:`An intermediate of the Krebs cycle that SDH converts to fumarate. Blocking SDH can cause succinate to accumulate.`,w:`The researchers also observe more succinyl-CoA, which can donate a succinyl group to proteins.`},
    krebs:{t:'Krebs cycle',c:'metabolic pathway',d:`A cycle of eight reactions central to extracting energy from nutrients such as sugars and fats.`,s:SVG.krebs,w:`Blocking a step can cause its substrate to accumulate upstream. This is what happens to succinate when SDH is inhibited.`},
    sdh:{t:'SDH · succinate dehydrogenase',c:'enzyme',d:`The enzyme that converts succinate to fumarate. It uniquely participates in both the Krebs cycle and the respiratory chain.`,w:`In humans, inherited SDH mutations can predispose people to rare tumors. In the laboratory, chemical inhibition allows researchers to study the effects of losing SDH activity.`},
    respiratoire:{t:'Respiratory chain',c:'cellular machinery',d:`A series of protein complexes in the inner mitochondrial membrane. They transfer electrons from nutrients and help drive ATP production. Oxygen is consumed at the end of this chain.`},
    fumarate:{t:'Fumarate',c:'metabolite',d:`The product of the SDH reaction. Its decline when SDH is blocked made it a plausible explanation for the effect on purines. The authors tested that explanation and ruled it out in their models.`},
    germinale:{t:'Germline mutation',c:'genetics',d:`A genetic change carried by an egg or sperm and present from fertilization. It can be passed to offspring. A somatic mutation arises in a cell during life.`},
    npa:{t:'3-nitropropionate',c:'laboratory tool',d:`A naturally occurring toxin that irreversibly inhibits SDH. The study uses it to block the enzyme.`},
    atpenine:{t:'Atpenin A5',c:'laboratory tool',d:`A second SDH inhibitor with a different chemical structure.`,w:`If two chemically distinct inhibitors produce the same result, an effect of SDH inhibition becomes more plausible than an unrelated effect of a single compound.`},
    concentration:{t:'Concentration · mM and µM',c:'units',d:`The amount of a substance per unit volume. One millimolar (mM) equals one thousand micromolar (µM).`,s:SVG.conc,w:`The rise from 300 µM to 15 mM is a fiftyfold increase. Such a large change can alter the chemical environment of a cell.`},
    succinylcoa:{t:'Succinyl-CoA',c:'activated metabolite',d:`A succinyl group bound to coenzyme A. This molecule participates in the Krebs cycle and can transfer the succinyl group to lysine.`},
    lysine:{t:'Lysine',c:'amino acid',a:'lysine',d:`One of the twenty standard amino acids. Its side chain ends in a positively charged amine, often exposed on a protein’s surface, that can undergo chemical modification.`},
    arginine:{t:'Arginine',c:'amino acid',a:'arginine',d:`Another positively charged amino acid. It lacks the lysine amine that receives the succinyl group.`,w:`Replacing lysine with arginine retains a positive charge while preventing lysine succinylation at that site. Resistance to the effect supports a role for that modification, although the substitution also changes side-chain structure.`},
    succinylation:{t:'Succinylation',c:'chemical modification',d:`Attachment of a succinyl group to lysine. At physiological pH, the side-chain charge generally changes from +1 to −1. This reaction can occur spontaneously in mitochondria.`},
    acetylation:{t:'Acetylation',c:'chemical modification',d:`A related, widely studied modification that neutralizes the positive charge of lysine, changing it from +1 to 0.`,w:`Succinylation changes +1 to −1 and adds more bulk. Reversing charge can disrupt an active site that relies on a positively charged lysine.`},
    ptm:{t:'Post-translational modification',c:'key concept',d:`A chemical change to a protein after it is made. Its behavior may change even though the gene sequence remains the same.`,s:SVG.dogme,w:`Measuring which genes are expressed cannot directly reveal this layer of regulation, even at very high resolution.`},
    spectro:{t:'Mass spectrometry',c:'technique',d:`A method for measuring molecular masses with high precision. Adding a group increases the mass of a fragment by a known amount, helping locate the modified protein and amino acid.`,a:'spectro'},
    proteomique:{t:'Proteomics, succinylome',c:'technique',d:`Proteomics studies the proteins in a sample together. The succinylome is the set of succinylated proteins or sites detected, allowing a broad search without selecting targets in advance.`},
    residu:{t:'Residue · K200, K245',c:'nomenclature',d:`A residue is an amino acid incorporated into a chain. A letter identifies the amino acid and the number gives its position. K stands for lysine, so K200 is lysine at position 200.`},
    cristallo:{t:'Crystallography',c:'technique',d:`Researchers crystallize a protein and analyze how the crystal diffracts X-rays to determine its three-dimensional structure. Structures are deposited in a public database.`,w:`The structure shows that K200 and K245 point outward and are accessible. A buried residue would be less accessible to modification.`},
    anticorps:{t:'Antibody, immunoblot',c:'technique',d:`An antibody is a protein that recognizes a particular molecular feature. It can detect its target in a sample. Some antibodies recognize a protein only when it carries a modification at a specific site.`,w:`The team lacked site-specific antibodies for K200 and K245. The evidence therefore relies on mass spectrometry and amino acid substitutions without direct imaging of these sites.`},
    shmt2:{t:'SHMT2',c:'enzyme',a:'enzyme',d:`Mitochondrial serine hydroxymethyltransferase transfers a carbon from serine to a folate derivative. Succinylation can slow this reaction.`},
    folate:{t:'Folate · vitamin B9',c:'carrier',d:`Folate derivatives pick up single-carbon units and release them in other reactions. The folate cycle connects these transfers.`,w:`Folate is especially important during pregnancy because rapidly dividing embryonic cells require a large supply of nucleotides.`},
    serine:{t:'Serine',c:'amino acid',a:'serine',d:`An amino acid that supplies a carbon atom for purine synthesis in the pathway studied here.`},
    glycine:{t:'Glycine',c:'amino acid',a:'glycine',d:`The smallest amino acid. It remains after serine gives up a carbon and supplies three of the nine atoms of the purine ring itself.`},
    formate:{t:'Formate',c:'metabolite',d:`A small molecule that carries one carbon. Mitochondria can export it to the cytosol, where it feeds the folate cycle.`,w:`In these experiments, supplying formate restores purine synthesis despite reduced SHMT2 activity.`},
    mthfd:{t:'MTHFD2 and MTHFD1L',c:'enzymes',d:`Two enzymes that act downstream of SHMT2. The first helps oxidize the transferred carbon and the second releases it as formate.`,w:`The authors note that the study does not establish which enzyme contributes more.`},
    purine:{t:'Purines and pyrimidines',c:'building blocks',d:`The two families of bases in DNA and RNA. Purines (A and G) have two fused rings with nine atoms in total. Pyrimidines (C, T and U) have one ring.`,a:['adenine','cytosine'],w:`Purines are assembled atom by atom and take two carbons from folate. In pyrimidine metabolism, folate provides a carbon during thymidylate synthesis.`},
    nucleotide:{t:'Nucleotide',c:'building blocks',a:'adenine',d:`A building block of DNA or RNA consisting of a base, a sugar and one or more phosphates. A nucleoside lacks the phosphates.`},
    imp:{t:'IMP',c:'nucleotide',d:`The first complete purine nucleotide made by the de novo pathway. It is the branch point leading to AMP and GMP.`},
    atp:{t:'ATP, GTP, AMP, GMP',c:'nucleotides',a:'atp',d:`Different forms of purine nucleotides. ATP supplies energy for many demanding processes in the cell.`},
    prpp:{t:'PRPP',c:'metabolite',d:`An activated sugar that provides the scaffold on which the purine ring is built, one atom at a time.`,w:`Accumulation suggests a bottleneck. Starting material is available, yet the pathway is consuming less of it.`},
    pyrimidines:{t:'UMP, CMP, dUMP, dTMP',c:'nucleotides',d:`Pyrimidine nucleotides. UMP and CMP supply RNA building blocks. dUMP is a precursor of dTMP, which is needed for DNA synthesis.`,w:`In the reported profile, UMP and CMP change little while dUMP and dTMP fall. The thymidylate branch uses a carbon supplied by folate.`},
    thymine:{t:'Thymine, thymidylate',c:'nucleotide',d:`Thymine is the letter T in DNA. Making thymidylate from dUMP requires a carbon from folate, linking this step to the carbon supply that also supports purine synthesis.`},
    aspartate:{t:'Aspartate, glutamine',c:'amino acids',d:`Two amino acids that supply nitrogen to the purine ring. Aspartate provides one nitrogen atom and glutamine provides two.`,w:`Aspartate also falls when SDH is blocked. Replenishing it fails to restore purine synthesis, making a shortage of aspartate an unlikely explanation here.`},
    denovo:{t:'De novo',c:'term',d:`Latin for “from the beginning.” A cell assembles a molecule from simpler components instead of recovering it from the environment.`},
    sauvetage:{t:'Salvage pathway',c:'metabolic pathway',s:SVG.routes,d:`The cell recycles bases or nucleosides from its surroundings or from the breakdown of its own molecules.`},
    transporteur:{t:'Transporter',c:'protein',d:`A membrane protein that moves specific molecules across the membrane. Transport can regulate access to a nutrient before an enzyme uses it.`},
    mercaptopurine:{t:'6-mercaptopurine',c:'drug',a:'gelule',d:`A purine analog that interferes with nucleotide metabolism after conversion inside cells. Researchers studied it alongside an SDH inhibitor in preclinical models.`},
    letalite:{t:'Synthetic lethality',c:'strategy',s:SVG.combi,d:`Two disruptions are lethal together even though each is tolerated alone. Slower growth by itself is insufficient to demonstrate synthetic lethality.`},
    fh:{t:'Fumarate hydratase',c:'enzyme',d:`The enzyme that catalyzes the next step of the Krebs cycle. Its deficiency can predispose people to cancer and impair purine synthesis.`,w:`In this case, adding formate fails to restore synthesis because fumarate inhibits an enzyme further downstream. Different mitochondrial defects can reduce purines through distinct mechanisms.`},
    epigenetique:{t:'Epigenetics',c:'regulation',a:['histone','histone_ac'],d:`Chemical marks on DNA and the proteins that package it help control which genes can be read without changing the underlying DNA sequence.`},
    paragangliome:{t:'Paraganglioma, pheochromocytoma',c:'tumors',d:`Rare tumors arising in paraganglia or the adrenal medulla. Some are linked to inherited SDH mutations. They raise a question. If succinate restricts purine synthesis, how do the cells keep proliferating?`},
    crispr:{t:'CRISPR',c:'technique',d:`A gene-editing tool used to test what happens to a cell when a particular gene is disrupted.`,s:SVG.crispr},
    lignee:{t:'Cell line',c:'experimental model',a:'boite',d:`A population of cells maintained in the laboratory. Tumor cell lines are practical and reproducible, but their environment differs from a tumor inside a living organism.`},
    souris:{t:'Immunocompetent mouse model',c:'experimental model',a:'souris',d:`A mouse tumor transplanted into a mouse of the same strain. The recipient retains a functioning immune system, allowing researchers to study the tumor in that context.`,w:`This is a strength of the study. The cell line starts with functional SDH, so it does not reproduce a tumor with a pre-existing SDH mutation.`},
    organoide:{t:'Organoid, xenograft',c:'experimental model',a:'organoide',d:`An organoid is a three-dimensional culture that recreates aspects of tissue architecture. A xenograft transfers tissue between species, such as a patient’s tumor into a mouse. Both can preserve features lost in conventional cell lines.`,w:`The study lacks these models, leaving an important gap in the evaluation of the therapeutic hypothesis.`},
    pyruvate:{t:'Pyruvate',c:'metabolite',d:`A product of glucose breakdown that can supply carbon to the Krebs cycle.`},
    tracage:{t:'Isotope tracing',c:'technique',d:`Researchers supply molecules carrying heavier versions of selected atoms, then look for those atoms in other molecules.`,s:SVG.tracage,w:`Finding labeled carbon from serine in a purine shows that carbon traveled along the pathway. Estimating the rate also requires information on timing, tracer availability and pool sizes.`},
    arnm:{t:'Messenger RNA',c:'key concept',d:`A working copy of a gene used as a template for making protein. Messenger RNA levels show which genes are expressed but cannot directly reveal what the proteins do after synthesis.`,s:SVG.dogme,w:`The shift toward salvage occurred without a matching rise in the messenger RNAs examined. This limits what an RNA map can establish.`},
    transcrit:{t:'Transcript',c:'concept',d:`An RNA molecule copied from DNA. Modern spatial methods can localize millions of individual transcripts while retaining their coordinates.`},
    transcriptomique:{t:'Transcriptomics',c:'technique',d:`Measurement of RNA across a sample. Spatial transcriptomics also records where transcripts were detected in the tissue. Laminar uses this information.`},
    metabolomique:{t:'Metabolomics',c:'technique',d:`Measurement of metabolites in a sample. Spatial methods can map how their abundance varies across tissue.`,w:`Comparing an embedding field with a metabolite map is one way to test whether it predicts local metabolic features.`},
    coupes:{t:'Adjacent sections, serial sections',c:'method',d:`Successive thin slices from the same tissue block, separated by a few micrometers. Measuring different signals on adjacent sections allows comparison of nearly the same anatomy.`,s:SVG.coupes,w:`Such paired measurements would allow calibration. We currently lack them for the sections analyzed here.`},
    embedding:{t:"Embedding field",c:'machine learning',d:`Laminar assigns each location a list of numbers summarizing its neighborhood. Biologically similar locations can have similar representations even when far apart.`},
    laminar:{t:'Laminar',c:'model',d:`The tissue foundation model evaluated here. It learns without cell labels by predicting one part of a tissue from the rest and produces a continuous field.`},
    resolution:{t:'Resolution',c:'concept',d:`The smallest details that a measurement can distinguish.`,w:`Higher spatial resolution cannot directly reveal succinylation in an RNA measurement. The protein modification is absent from the measured data at every scale.`}
    };
    const ALIAS={"f1score": ["F1 score", "F1"], "ari": ["Adjusted Rand index (ARI)", "ARI", "adjusted Rand index"], "knn": ["Nearest neighbors (kNN)", "nearest neighbors", "kNN"], "maille": ["Bin size", "bin", "bins", "grid size"], "marquage": ["Isotope enrichment"], "sirt5": ["SIRT5"], "desuccinylation": ["Desuccinylation"], "nadplus": ["NAD⁺"], "cellule": ["Cell", "cells"], "enzyme": ["Enzyme", "enzymes"], "substrat": ["Substrate", "substrates"], "flux": ["Flux", "flow rate"], "proteine": ["Protein", "proteins"], "acideamine": ["Amino acid", "amino acids"], "gene": ["Gene", "genes"], "adn": ["DNA", "deoxyribonucleic acid"], "metabolite": ["Metabolite", "metabolites"], "metabolisme": ["Metabolism"], "compartiment": ["Cell compartment", "compartment", "compartments"], "noyau": ["Nucleus", "nuclei"], "mitochondrie": ["Mitochondrion", "mitochondria", "mitochondrial"], "cytosol": ["Cytosol"], "succinate": ["Succinate"], "krebs": ["Krebs cycle", "citric acid cycle", "TCA cycle"], "sdh": ["SDH · succinate dehydrogenase", "SDH", "succinate dehydrogenase"], "respiratoire": ["Respiratory chain", "electron transport chain"], "fumarate": ["Fumarate"], "germinale": ["Germline mutation", "germline mutations"], "npa": ["3-nitropropionate", "3-NPA"], "atpenine": ["Atpenin A5"], "concentration": ["Concentration · mM and µM", "concentration", "mM", "µM"], "succinylcoa": ["Succinyl-CoA"], "lysine": ["Lysine", "lysines"], "arginine": ["Arginine"], "succinylation": ["Succinylation"], "acetylation": ["Acetylation"], "ptm": ["Post-translational modification", "post-translational modifications"], "spectro": ["Mass spectrometry"], "proteomique": ["Proteomics", "succinylome"], "residu": ["Residue · K200", "K245", "K200", "K245", "residue", "residues"], "cristallo": ["Crystallography"], "anticorps": ["Antibody", "immunoblot", "antibodies"], "shmt2": ["SHMT2"], "folate": ["Folate · vitamin B9", "folate", "vitamin B9", "folates"], "serine": ["Serine"], "glycine": ["Glycine"], "formate": ["Formate"], "mthfd": ["MTHFD2 and MTHFD1L", "MTHFD2", "MTHFD1L"], "purine": ["Purines and pyrimidines", "purine", "purines", "pyrimidine", "pyrimidines"], "nucleotide": ["Nucleotide", "nucleotides"], "imp": ["IMP"], "atp": ["ATP", "GTP", "AMP", "GMP"], "prpp": ["PRPP"], "pyrimidines": ["UMP", "CMP", "dUMP", "dTMP"], "thymine": ["Thymine", "thymidylate"], "aspartate": ["Aspartate", "glutamine"], "denovo": ["De novo"], "sauvetage": ["Salvage pathway"], "transporteur": ["Transporter", "transporters"], "mercaptopurine": ["6-mercaptopurine"], "letalite": ["Synthetic lethality"], "fh": ["Fumarate hydratase", "FH"], "epigenetique": ["Epigenetics"], "paragangliome": ["Paraganglioma", "pheochromocytoma"], "crispr": ["CRISPR"], "lignee": ["Cell line", "cell lines"], "souris": ["Immunocompetent mouse model"], "organoide": ["Organoid", "xenograft", "organoids"], "pyruvate": ["Pyruvate"], "tracage": ["Isotope tracing", "isotopic tracing", "tracing"], "arnm": ["Messenger RNA", "mRNA", "messenger RNAs"], "transcrit": ["Transcript", "transcripts"], "transcriptomique": ["Transcriptomics", "spatial transcriptomics"], "metabolomique": ["Metabolomics"], "coupes": ["Adjacent sections", "serial sections", "serial sections"], "embedding": ["Embedding field", "embeddings", "embedding", "embeddings field"], "laminar": ["Laminar"], "resolution": ["Resolution"]};
    /* ===================== balisage ===================== */
    const norm = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
                       .replace(/[\u2019\u02bc]/g,"'").replace(/\s+/g,' ').trim();
    Object.assign(G,{"ido1": {"t": "IDO1", "c": "enzyme", "d": "Indoleamine 2,3-dioxygenase 1 starts a pathway that breaks down tryptophan and can yield formate. RNA detection cannot establish enzyme activity."}, "trypt": {"t": "Tryptophan", "c": "amino acid", "d": "A building block of proteins. Its breakdown can also supply carbon for making purines."}, "stell": {"t": "Pancreatic stellate cell", "c": "cell", "d": "A support cell in the pancreas that can produce components of the matrix surrounding cells. ACTA2 alone cannot identify it."}, "carb13": {"t": "Carbon-13", "c": "tracing", "d": "A stable form of carbon slightly heavier than carbon-12. Its mass lets researchers follow a carbon atom through chemical reactions."}});
    Object.assign(ALIAS,{"ido1": ["IDO1"], "trypt": ["tryptophan"], "stell": ["stellate cell", "stellate cells", "pancreatic stellate cells"], "carb13": ["carbon-13"]});
    return { G: G, ALIAS: ALIAS, norm: norm };
  }

  var LEX = { fr: lexiqueFr(), en: lexiqueEn() };

  // Index des synonymes et expression de recherche, repris de l'archive :
  // les libelles les plus longs passent en premier, pour que « indice de
  // Rand ajuste » l'emporte sur « ARI » la ou les deux pourraient mordre.
  function index(ALIAS, norm) {
    const MAP = new Map(); const LIST = [];
    for (const k in ALIAS) for (const a of ALIAS[k]){
      const n = norm(a);
      if (!MAP.has(n)){ MAP.set(n,k); LIST.push(a); }
    }
    LIST.sort((a,b)=>b.length-a.length);
    const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&').replace(/'/g,"['\u2019]");
    let RX;
    try{ RX = new RegExp('(?<![\\p{L}\\p{N}])(' + LIST.map(esc).join('|') + ')(?![\\p{L}\\p{N}])','giu'); }
    catch(e){ RX = new RegExp('\\b(' + LIST.map(esc).join('|') + ')\\b','gi'); }
    return { MAP: MAP, RX: RX };
  }

  // Un terme n'est pas marque dans un lien, un bouton, un titre, du code
  // ni dans la barre du haut : il y serait soit deja cliquable, soit decoratif.
  // [aria-hidden] : un terme y deviendrait un arrêt de tabulation dans une zone
  // que les lecteurs d'écran ignorent. La clé de la figure 1 est dans ce cas.
  var HORS = 'a,button,svg,code,kbd,h1,h2,h3,summary,script,style,select,option,' +
             '[aria-hidden="true"],' +
             '.topbar,.gl,.scope,.phase-index,#people-strip,figcaption,.profile,.nw-trace,.lab,.k-player,.fighead,.step,' +
             '.codesrc';  // un chemin de fichier n'est pas du vocabulaire

  function langue() {
    var l = document.documentElement.lang;
    return l === 'fr' ? 'fr' : 'en';
  }

  function demarquer(racine) {
    var vus = racine.querySelectorAll('span.gl');
    for (var i = 0; i < vus.length; i++) {
      var s = vus[i];
      s.replaceWith(document.createTextNode(s.textContent));
    }
    racine.normalize();
  }

  function marquer(racine, lex) {
    var G = lex.G, idx = index(lex.ALIAS, lex.norm), MAP = idx.MAP, RX = idx.RX;
    var walk = document.createTreeWalker(racine, NodeFilter.SHOW_TEXT), textes = [];
    while (walk.nextNode()) {
      var el = walk.currentNode.parentElement;
      if (el && !el.closest(HORS) && walk.currentNode.data.trim()) textes.push(walk.currentNode);
    }
    var n = 0;
    for (var j = 0; j < textes.length; j++) {
      var t = textes[j], fragment = document.createDocumentFragment(), pos = 0;
      RX.lastIndex = 0;
      var hits = t.data.matchAll(RX);
      for (var hit of hits) {
        var key = MAP.get(lex.norm(hit[1]));
        if (!G[key]) continue;
        if (pos < hit.index) fragment.append(t.data.slice(pos, hit.index));
        var terme = document.createElement('span');
        terme.tabIndex = 0;
        terme.className = 'gl';
        terme.dataset.t = key;
        terme.textContent = hit[1];
        fragment.append(terme);
        pos = hit.index + hit[0].length;
        n++;
      }
      if (pos) { fragment.append(t.data.slice(pos)); t.replaceWith(fragment); }
    }
    return n;
  }

  // L'infobulle, une seule pour toute la page.
  var bulle = null, vise = null, attente = 0;

  function creer() {
    bulle = document.createElement('div');
    bulle.className = 'gl-bulle';
    bulle.id = 'gl-bulle';
    bulle.setAttribute('role', 'tooltip');
    document.body.appendChild(bulle);
  }

  function placer(el) {
    var r = el.getBoundingClientRect(), b = bulle.getBoundingClientRect();
    var marge = 10;
    var x = r.left + r.width / 2 - b.width / 2;
    x = Math.max(marge, Math.min(x, innerWidth - b.width - marge));
    var y = r.bottom + 8;
    if (y + b.height > innerHeight - marge) y = r.top - b.height - 8;
    bulle.style.left = Math.round(x) + 'px';
    bulle.style.top = Math.round(Math.max(marge, y)) + 'px';
  }

  // Une cible d'infobulle : un terme du lexique, ou n'importe quel élément
  // portant data-bulle. Les extraits de code s'en servent pour leur note.
  function cible(n) {
    return n && n.closest ? n.closest('span.gl,[data-bulle]') : null;
  }

  function montrer(el) {
    if (!bulle) creer();
    if (el.dataset.bulle) {
      bulle.textContent = '';
      var seul = document.createElement('span');
      seul.textContent = el.dataset.bulle;
      bulle.appendChild(seul);
      bulle.dataset.vu = '';
      el.setAttribute('aria-describedby', 'gl-bulle');
      vise = el;
      placer(el);
      return;
    }
    var lex = LEX[langue()], e = lex.G[el.dataset.t];
    if (!e) return;
    bulle.textContent = '';
    var titre = document.createElement('b'); titre.textContent = e.t;
    bulle.appendChild(titre);
    if (e.c) { var cat = document.createElement('i'); cat.textContent = e.c; bulle.appendChild(cat); }
    var corps = document.createElement('span'); corps.textContent = e.d;
    bulle.appendChild(corps);
    // 28 termes sur 78 portent une note « pourquoi ça compte ici ». Le
    // libelle est celui de l'edition archivee, dans sa langue.
    if (e.w) {
      var note = document.createElement('div');
      note.className = 'gl-note';
      var titre2 = document.createElement('b');
      titre2.textContent = langue() === 'fr' ? 'Pourquoi \u00e7a compte ici'
                                             : 'Why it matters here';
      note.appendChild(titre2);
      note.appendChild(document.createTextNode(e.w));
      bulle.appendChild(note);
    }
    bulle.dataset.vu = '';
    el.setAttribute('aria-describedby', 'gl-bulle');
    vise = el;
    placer(el);
  }

  function cacher() {
    clearTimeout(attente);
    if (!bulle || !vise) return;
    delete bulle.dataset.vu;
    vise.removeAttribute('aria-describedby');
    vise = null;
  }

  function brancher() {
    document.addEventListener('mouseover', function (e) {
      var el = cible(e.target);
      if (!el || el === vise) return;
      cacher();
      attente = setTimeout(function () { montrer(el); }, 110);
    });
    document.addEventListener('mouseout', function (e) {
      var el = cible(e.target);
      if (el && el === vise && !el.contains(e.relatedTarget)) cacher();
      else if (el) clearTimeout(attente);
    });
    document.addEventListener('focusin', function (e) {
      var el = cible(e.target);
      if (el) { cacher(); montrer(el); }
    });
    document.addEventListener('focusout', function (e) {
      if (e.target === vise) cacher();
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') cacher(); });
    addEventListener('scroll', cacher, { passive: true });
    addEventListener('resize', cacher);
  }

  function poser() {
    var racine = document.querySelector('main') || document.body;
    demarquer(racine);
    cacher();
    marquer(racine, LEX[langue()]);
  }

  function demarrer() {
    brancher();
    poser();
    // site.js redessine toute la page au changement de langue : on repasse
    // apres lui, sur l'image suivante.
    document.addEventListener('click', function (e) {
      if (e.target.closest && e.target.closest('.lang')) requestAnimationFrame(poser);
    });
  }

  if (document.readyState === 'loading') addEventListener('DOMContentLoaded', demarrer, { once: true });
  else demarrer();
})();
