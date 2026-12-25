"""English additions. Every figure comes from the full text of the paper cited."""
from .figures import barres, cycle, pas, sources, traceurs, transport

N25 = 'https://pmc.ncbi.nlm.nih.gov/articles/PMC12616479/'
N21 = 'https://pmc.ncbi.nlm.nih.gov/articles/PMC8189438/'
S24 = 'https://pmc.ncbi.nlm.nih.gov/articles/PMC11816915/'
CHOISIR = 'Choose a step'


def ouvre(ident, numero, titre):
    return (f'<section id="{ident}" aria-labelledby="t-{ident}"><p class="aj-marque">Addition</p>'
            f'<div class="chapter"><span class="step">{numero}</span>'
            f'<h2 id="t-{ident}" tabindex="-1">{titre}</h2></div>')


def source(url, ou):
    return (f'<p class="nw-cite"><a href="{url}" target="_blank" rel="noopener noreferrer">{ou} ↗</a></p></section>')


F_CYCLE = pas('fig-cycle', 'C1', {
    'choisir': CHOISIR, 'titre': 'Which cycle enzymes matter for purines?',
    'alt': 'The eight Krebs cycle enzymes tested one at a time. Only the loss of SDHA or FH markedly reduces purine synthesis.',
    'langue': 'en', 'cycle': ('Krebs', 'cycle'), 'purines': 'Purines',
    'etats': ('Synthesis active', 'No marked drop', 'Marked drop', 'Marked drop'),
    'etapes': ('Intact', 'Six enzymes', 'SDHA', 'FH'),
    'notes': (
        ('The starting point', 'The team removes one enzyme at a time in HeLa cells. It then measures how much carbon-14 from glycine reaches RNA, a readout of purine synthesis.'),
        ('Removing CS, ACO2, IDH3α, OGDH, SUCLG1 or MDH2', 'None of these six deletions causes a marked drop. A disturbed cycle is therefore not enough to explain the effect.'),
        ('Removing SDHA', 'Succinate builds up, fumarate and aspartate fall, and purine synthesis drops. Adding formate restores it.'),
        ('Removing FH', 'Synthesis drops too, but for another reason: accumulated fumarate slows the enzyme ADSL, further along the pathway. Formate does not help.')),
    'legende': 'The purine level is schematic: it shows the direction of the effect, not its size. Based on Figures 3B, 3C, 4E to 4G, S4H and S4I of the paper.'}, cycle)

F_TRACEURS = pas('fig-traceurs', 'C2', {
    'choisir': 'Choose a tracer', 'titre': 'What each tracer labels in a purine',
    'alt': 'Purine ring. Depending on the tracer, the label sits on two nitrogens, three glycine atoms, two serine carbons or the five carbons of hypoxanthine.',
    'langue': 'en', 'sdh': 'SDH blocked',
    'masses': (('M+2', '↓ Lower'), ('M+3', '↓ Lower'), ('M+2', '↓ Lower'), ('M+5', '↑ Higher')),
    'etapes': ('Glutamine', 'Glycine', 'Serine', 'Hypoxanthine'),
    'notes': (
        ('Glutamine labeled with nitrogen-15', 'It supplies N3 and N9. IMP gains two mass units. This signal falls without SDH, while the pyrimidines UMP and CMP keep incorporating nitrogen.'),
        ('Glycine labeled with carbon-13 and nitrogen-15', 'It enters whole and supplies C4, C5 and N7, three units in all. The signal falls in cells and in CT-26 tumors in mice.'),
        ('Serine labeled on its third carbon', 'This carbon passes through SHMT2 and formate, then fills C2 and C8. The signal falls: this is the step the authors link to SHMT2 succinylation.'),
        ('Hypoxanthine labeled on its five carbons', 'This is a ready-made purine that the cell recovers. Its use rises without SDH: the salvage pathway takes over.')),
    'legende': 'M+2 means the molecule weighs two units more than its ordinary form. Positions follow Figure 08. The M+5 mass is inferred from the tracer used; the paper reports the rise in labeled AMP and GMP. Based on Figures 2B to 2H, 4C, 4D, 5A and 5B.'}, traceurs)

F_SOURCES = pas('fig-sources', 'C4', {
    'choisir': 'Choose a condition', 'titre': 'Closing one carbon source, then both',
    'alt': 'Serine and tryptophan both supply one-carbon units. Proliferation slows sharply only when both sources are closed.',
    'langue': 'en', 'ouverte': 'Open', 'fermee': 'Closed', 'serine': 'Serine', 'milieu': 'from medium', 'trp': 'Tryptophan', 'via': 'via IDO1', 'sortie': 'Proliferation',
    'etats': ('Normal', 'Little change', 'Little change', 'Much slower'),
    'etapes': ('Control', 'No serine', 'IDO1 inhibited', 'Both'),
    'notes': (
        ('Both sources open', 'Mouse tumor cells engineered to produce IDO1 have serine and tryptophan available. Both can supply one-carbon units (1 C).'),
        ('No serine in the medium', 'Proliferation changes little. Tryptophan contributes more to the cell’s serine and purines, provided IDO1 is active.'),
        ('With epacadostat, an IDO1 inhibitor', 'Proliferation changes little: serine from the medium is enough.'),
        ('No serine, plus epacadostat', 'Proliferation slows sharply. In mice the combination also slows the tumor, but the effect is far less marked than in culture.')),
    'legende': 'Flows are schematic. Based on Figures 4C to 4F of the paper. The mouse experiment uses immunocompromised animals, to separate the inhibitor’s metabolic effect from its immune effect.'}, sources)

F_FORMATE = barres('fig-formate', 'C3', {
    'titre': 'Formate released by cancer cells',
    'lignes': (('HPAF-II', 13.3, 16.1, '13.3 of 29.4'), ('CFPAC-1', 8.5, 5.8, '8.5 of 14.3')),
    'echelle': (30, 10), 'mesure': ('Formate from tryptophan', 'In femtomoles per cell per hour'),
    'note': 'The gray part shows the other sources, up to the total released.',
    'legende': 'In femtomoles per cell per hour, under interferon gamma, in a medium five times richer in serine than in tryptophan (0.4 mM against 0.08 mM). “Other sources” is the total minus the tryptophan share. Based on the text and Figure S5A of the paper.'})

F_SCOTIA = pas('fig-scotia', 'C5', {
    'choisir': CHOISIR, 'titre': 'How SCOTIA estimates a dialogue between cells',
    'alt': 'One fibroblast cluster and two malignant clusters. Only the malignant cluster less than 50 micrometers away is kept, then links of varying width join cells carrying the ligand and the receptor.',
    'langue': 'en', 'caf': 'CAF', 'mal': 'Malignant', 'pres': '< 50 µm', 'loin': '> 50 µm',
    'etapes': ('Cluster', 'Neighbor', 'Express', 'Link'),
    'notes': (
        ('From cells to clusters', 'In each field, cells of the same type are grouped by position. Here, cancer-associated fibroblasts (CAFs) and two clusters of malignant cells.'),
        ('Keep neighboring clusters', 'Two clusters are compared only if their closest cells are less than 50 µm apart. The cluster on the right is set aside.'),
        ('Find the ligand and the receptor', 'The model reads ligand RNA in the sending cells and receptor RNA in the target cells. A gold dot marks cells that express their gene.'),
        ('Transport at the lowest cost', 'Optimal transport links cells by weighing both distance and expression. A thick link means a high score. The calculation is repeated on 50 draws with shuffled expression, to discard links due to chance.')),
    'legende': 'Positions and widths are made up for the example. Based on Figure 4A and the Methods section of the paper. SCOTIA stands for <i>spatially constrained optimal transport interaction analysis</i>.'}, transport)

F_PAIRES = barres('fig-paires', 'C6', {
    'titre': 'The 84 ligand–receptor pairs that differ between the two groups',
    'lignes': (('Treated tumors', 24, 0, '24 pairs'), ('Untreated tumors', 60, 0, '60 pairs, including 34 linked to integrins and 7 to WNT')),
    'echelle': (60, 20), 'mesure': ('Enriched pairs', 'From CAFs to malignant cells'),
    'legende': 'Pairs where a CAF ligand and a malignant-cell receptor are significantly enriched in one group. Based on Figures 5A and 5B of the paper.'})

AJOUTS = {
    's10': ouvre('nengroo-origine', 'C1', 'How the team arrived at SDH')
    + '<p>The study does not start from succinate. It starts from a dependency map: across more than 700 cancer cell lines, which genes become essential together? The SDH genes group with <strong>GART</strong> and <strong>UMPS</strong>, two enzymes that make nucleotides. NDUFS1, a gene from another respiratory chain complex, forms a separate branch.</p>'
    '<p>A second clue comes from a CRISPR screen of 232 metabolic genes. For 21 days, cells grow with or without an SDH inhibitor, 3-nitropropionic acid. Under the inhibitor they depend more on purine synthesis genes, including PFAS and GMPS.</p>'
    '<p>It remained to be seen whether any fault in the Krebs cycle has this effect. The team removed eight enzymes, one by one.</p>'
    + F_CYCLE + source(N25, 'Figures 1A to 1H and 3A to 3G in the paper')
    + ouvre('nengroo-traceurs', 'C2', 'Reading an isotope trace')
    + '<p>Measuring the amount of a molecule does not say how fast the cell makes it. A pool can stay full because inflow and outflow slowed together. Tracing removes the ambiguity: supply a heavier nutrient, then look for its mark in the product. The team combined four tracers, each revealing a different part of the purine.</p>'
    + F_TRACEURS
    + '<p>Pyrimidines call for a caveat. UMP and CMP stay almost stable, but the forms destined for DNA, <strong>dUMP</strong> and <strong>dTMP</strong>, fall markedly. The authors see the same carbon shortage at work, since making thymidylate depends on it too.</p>'
    + source(N25, 'Figures 2A to 2H, S1F to S1I and 4C to 4D in the paper'),

    's12': ouvre('nengroo-chiffres', 'C3', 'What to know about the mouse experiment')
    + '<p>The experiment compares four groups of six mice bearing CT-26 tumors: control, 3-nitropropionic acid (30 mg/kg), 6-mercaptopurine (15 mg/kg), and both. In culture the team chose deliberately low doses. At full dose, SDH blockade would have hidden the effect of the combination.</p>'
    '<dl class="nw-evidence"><div><dt>Is formate enough to restart growth?</dt><dd><b>Metabolite rescue · Figures S4J to S4L</b>No. It restores purine synthesis, not growth. Pyruvate must be added, and it restores citrate, the precursor of lipids. The authors read this as a deficit in lipid synthesis.</dd></div>'
    '<div><dt>Was toxicity assessed?</dt><dd><b>Animal monitoring · Figures S5D to S5F</b>Partly: weight, pain response and one liver enzyme, with no warning sign. The heart, kidneys and blood were not studied systematically. SDH is essential to organs with high energy demands.</dd></div>'
    '<div><dt>Why do SDH-mutant tumors exist?</dt><dd><b>Discussion</b>The authors note this paradox: losing SDH slows cells, yet it is associated with some cancers. They propose long-term adaptation, through epigenetics, HIF1-α or purine salvage. The study does not test this explanation.</dd></div></dl>'
    + source(N25, 'Figure 5 and limitations section in the paper'),

    'newman-preuves': ouvre('newman-contexte', 'C4', 'When does a cancer cell express IDO1?')
    + '<p>IDO1 is not a fixed trait of the cell. The same tumor cells express it or not depending on their environment. This matters to anyone trying to predict it from the neighborhood.</p>'
    '<table class="simple"><thead><tr><th scope="col">Environment</th><th scope="col">IDO1</th></tr></thead><tbody>'
    '<tr><th scope="row">Ordinary culture</th><td data-label="IDO1">Very low or undetectable</td></tr>'
    '<tr><th scope="row">Culture with interferon gamma</th><td data-label="IDO1"><b class="teal">Strong increase</b></td></tr>'
    '<tr><th scope="row">Three-dimensional culture, unattached</th><td data-label="IDO1">Smaller increase, through JAK/STAT3</td></tr>'
    '<tr><th scope="row">Immunocompromised mice</th><td data-label="IDO1">Absent or very low</td></tr>'
    '<tr><th scope="row">Mice with an intact immune system</th><td data-label="IDO1"><b class="teal">High in several tumors</b>, variable from one tumor to the next</td></tr></tbody></table>'
    '<p>In the mouse tumors examined, IDO1 is more abundant in cancer cells than in the stroma. Public images of human tumors point the same way. Using public data, the authors also report shorter survival in patients whose tumors express high IDO1. This is a correlation.</p>'
    '<div class="recap"><b>Why it matters for our study</b>Interferon gamma comes from immune cells. The idea that the neighborhood is informative about IDO1 therefore has a biological basis. It remains to be shown in our sections, where we measure RNA and not enzyme activity.</div>'
    + source(N21, 'Figures 1, 2, S1 and S5C to S5D in the paper')
    + ouvre('newman-quantites', 'C5', 'How much does tryptophan contribute?')
    + '<p>Serine is seen as the main source of one-carbon units. The team measured what two human cell lines release when IDO1 is active.</p>' + F_FORMATE
    + '<p>Tryptophan therefore supplies about half of the released formate. By comparing formate with kynurenine, the other product of this pathway, the authors estimate that one third of IDO1-derived formate stays in the cell and two thirds leave it. That share becomes available to neighbors.</p>'
    '<p>What happens when this source is closed? It depends on the other one.</p>' + F_SOURCES
    + '<h3>The authors’ reservations</h3><ul><li>Tracing in mice relies on a single injection and one measurement at three hours. Continuous infusion would be needed to quantify the effect.</li>'
    '<li>The growth experiment should be repeated in immunocompetent mice, where the inhibitor acts on both metabolism and immunity.</li>'
    '<li>IDO1 expression varies widely between tumors, and what controls it is still poorly understood. Clinical trials of IDO1 inhibitors had given mixed results when the paper was written.</li></ul>'
    + source(N21, 'Figures 4, 5A and S5A to S5B, and limitations section in the paper'),

    'newman-limites': ouvre('shiau-etude', 'S1', 'What does treatment change around cells?')
    .replace('<p class="aj-marque">', '<div class="eyebrow nw-tag">Shiau, Cao et al. · Nature Genetics · 2024</div><p class="aj-marque">')
    + '<p>Pancreatic cancer often resists chemotherapy. Malignant cells are not alone there: fibroblasts, vessels and immune cells surround them. Carina Shiau, Jingyi Cao and their colleagues looked for what sets these neighborhoods apart in tumors already treated and tumors that were not.</p>'
    '<table class="simple"><thead><tr><th scope="col">The study in numbers</th><th scope="col">Value</th></tr></thead><tbody>'
    '<tr><th scope="row">Resected tumors</th><td data-label="Value">13, of which 7 had no prior treatment and 6 were treated</td></tr>'
    '<tr><th scope="row">Treatment received</th><td data-label="Value">Chemotherapy, most often FOLFIRINOX, then radiotherapy</td></tr>'
    '<tr><th scope="row">Fields of view</th><td data-label="Value">309, about 985 × 662 µm each</td></tr>'
    '<tr><th scope="row">Genes measured</th><td data-label="Value">960, plus 30 more in some samples</td></tr>'
    '<tr><th scope="row">Cells kept</th><td data-label="Value">717,493, with at least 60 transcripts each</td></tr></tbody></table>'
    '<p>These counts are the paper’s. Our protocol applies its own filters to the deposited data, and its counts differ: they are given in the study’s <a href="./#methodes">Data and methods</a> section.</p>'
    '<h3>Fairly homogeneous glands</h3><p>The team outlined 2,828 malignant glands, with a median of 17 cells. In 65% of them, a single subtype makes up more than 70% of the cells. Neighboring malignant cells therefore resemble each other more than chance would predict.</p>'
    '<p>Fibroblasts are not spread at random either. The myofibroblastic type sits closer to malignant cells than the inflammatory type. A rare malignant subtype, called neural-like progenitor, is the exception: its cells mostly sit near inflammatory fibroblasts.</p>'
    + source(S24, 'Figures 1 to 3 in the paper')
    + ouvre('shiau-scotia', 'S2', 'Measuring a dialogue between two cells')
    + '<p>A cell can send a signal, the <strong>ligand</strong>, which another picks up with a <strong>receptor</strong>. RNA is informative about both, but a pair only makes sense if the cells are close. The team designed a method for this, SCOTIA.</p>'
    + F_SCOTIA + '<p>The largest gap between treated and untreated tumors concerns the signals that fibroblasts send to malignant cells.</p>' + F_PAIRES
    + '<p>In treated tumors, enriched signals include the <strong>interleukin 6</strong> family, with the pairs CLCF1–CNTFR and LIF–IL6ST. Untreated tumors are dominated by contacts with the matrix, through integrins, and by the WNT pathway. Interferon pairs, including IFNG–IFNGR1, are also more present there.</p>'
    + source(S24, 'Figures 4 and 5 and Methods section in the paper')
    + ouvre('shiau-preuves', 'S3', 'From a detected signal to a demonstrated effect')
    + '<p>A score computed from RNA remains a prediction. The team checked it against other data, then with an experiment.</p>'
    '<dl class="nw-evidence"><div><dt>Do these pairs appear elsewhere?</dt><dd><b>Independent data · Figures 6 and 7</b>In part. The changes agree with a dataset of RNA from isolated nuclei, and several pairs reappear in mouse tumoroids treated with 5-fluorouracil, including CLCF1–CNTFR.</dd></div>'
    '<div><dt>Does interleukin 6 protect the cells?</dt><dd><b>Viability test · Figure 8C</b>In two of three human cell lines, Panc0203 and Panc1, adding it improves survival under 5-fluorouracil. No such effect is reported for the third, AsPC1.</dd></div>'
    '<div><dt>Can these differences be attributed to treatment?</dt><dd><b>Stated limitations</b>Not directly. Treated and untreated tumors come from different patients. Treated tumors were also chosen because they had responded poorly, so that enough tissue remained to analyze.</dd></div></dl>'
    '<h3>What this study brings to ours, and what it does not say</h3>'
    '<p>It supplies the maps, images and annotations. It also shows that the neighborhood of a malignant cell carries measurable information. But the name IDO1 appears neither in the text nor in the legends of the paper: the questions we ask about this gene are ours, not a conclusion of the authors. We did not examine its supplementary files on this point.</p>'
    '<p>The scales differ as well. SCOTIA links clusters less than 50 µm apart. Our protocol summarizes the cells within 20 µm of each target.</p>'
    '<div class="recap"><b>Key point</b>The paper establishes neighborhood differences between two groups of tumors and an effect of interleukin 6 in two cell lines. With 13 unmatched tumors, it does not by itself demonstrate the effect of a treatment in a patient.</div>'
    + source(S24, 'Figures 6 to 8 and discussion in the paper'),
}

INTRO = ('<p class="aj-avis">The text and figures come from the archived edition. Sections marked '
         '<b>Addition</b> were added in December 2026, from the full text of the three papers.</p>')
CREDITS = 'Drawings'
