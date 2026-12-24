<a href="https://mazy06.github.io/laminar-atlas/etude-v1.html?lang=en#debut"><picture><source media="(prefers-reduced-motion: reduce) and (max-width: 700px)" srcset="https://raw.githubusercontent.com/mazy06/succinylation-atlas/refs/heads/main/assets/atlas-mobile.png"><source media="(prefers-reduced-motion: reduce)" srcset="https://raw.githubusercontent.com/mazy06/succinylation-atlas/refs/heads/main/docs/atlas.png"><source media="(max-width: 700px)" srcset="https://raw.githubusercontent.com/mazy06/succinylation-atlas/refs/heads/main/assets/laminar-mobile.svg"><img src="https://raw.githubusercontent.com/mazy06/succinylation-atlas/refs/heads/main/assets/laminar.svg" alt="Can Laminar predict IDO1 expression? The current results concern fibroblast proximity. The same pancreatic tumor cells appear by cell type on the left and Laminar color on the right. Adding color improved fibroblast proximity rankings in 256 of 318 regions. Mean regional AUC rose from 0.588 to 0.703. Open the interactive comparison." width="100%"></picture></a>

<p align="center">
  <strong><a href="https://mazy06.github.io/laminar-atlas/etude-v1.html?lang=en#s14">Explore the Laminar study ↗</a></strong>
  &nbsp; · &nbsp;
  <a href="https://mazy06.github.io/laminar-atlas/etude-v1.html?lang=en#gain">Region map</a>
  &nbsp; · &nbsp;
  <a href="METHODS.md">Methods &amp; data</a>
  &nbsp; · &nbsp;
  <a href="https://mazy06.github.io/laminar-atlas/etude-v1.html?lang=fr">Français</a>
  &nbsp; · &nbsp;
  <a href="https://github.com/mazy06/laminar-atlas/releases/latest/download/succinylation-atlas.zip">Offline edition (ZIP)</a>
</p>

> **The site is being rebuilt.** The pages linked above are the archived edition, kept at
> [`/etude-v1.html`](https://mazy06.github.io/laminar-atlas/etude-v1.html?lang=en#debut)
> until the study concludes. The root of the site is the new edition, which fills as sections conclude.

# Can Laminar predict IDO1 expression in pancreatic cancer?

**Can we locate regions where malignant cells express the most IDO1 in a new patient, using only the other RNA molecules and their positions?** We are testing how much spatial context adds beyond the local mix of cells. Two studies of formate metabolism motivate this question.

[Laminar](https://elihei2.github.io/laminar/) represents each transcript in the context of the molecules around it. We first tested its three color channels on a measurable task, **ranking cells by fibroblast proximity**. Mean regional AUC rose from **0.588 to 0.703**. We then traced IDO1 RNA to specific cell types in a separate cohort of 13 tumors. **Prediction of IDO1 remains untested.**

| Phase | Question | Evidence |
| :--- | :--- | :--- |
| [1 · Spatial prediction](#phase-1-spatial-prediction) | Which tumor cells have a nearby fibroblast? | **Measured.** The ranking improved in 256 of 318 Xenium regions. |
| [2 · Cell identity and RNA](#phase-2-cell-identity-and-rna) | Which cells carry IDO1? | **Observed.** In all 13 Shiau tumors, IDO1 represented a greater share of RNA in activated dendritic cells than in malignant cells. |
| [3 · Predicting IDO1](#phase-3-predicting-ido1) | Can other RNAs predict malignant-cell IDO1 in a held-out patient? | **Proposed.** The input filter passed checks on excerpts. No prediction scores yet. |
| [4 · Formate and purines](#phase-4-formate-and-purines) | Could these neighborhoods help locate differences in formate use? | **Open hypothesis.** Testing it requires matched metabolic measurements. |

**Why IDO1?** [Alice Newman and colleagues](https://pubmed.ncbi.nlm.nih.gov/33831358/) identified a route from tryptophan to formate in pancreatic cancer models. [Mushtaq Nengroo, Issam Ben-Sahra and colleagues](https://pubmed.ncbi.nlm.nih.gov/41161310/) showed how excess succinate limits mitochondrial formate production. The two studies converge on a carbon source for purines. We do not know whether one route compensates for the other.

## Phase 1. Spatial prediction

**Can Laminar help rank tumor cells by their proximity to a fibroblast?** In five pancreatic tumor sections, we compared pairs of cells already labeled as tumor cells. Only one member of each pair had a fibroblast center within 20 µm. We asked which cell the model would rank first.

**The mean regional AUC rose from 0.588 to 0.703.** Adding Laminar color improved the ranking in **256 of 318 regions**, reduced it in 54 and left 8 unchanged. The comparison covers 12,056 tumor-labeled cells from five Xenium windows.

> **What this establishes**<br>
> The three color channels add ranking information to the specified baseline in these tissues. RNA contributes to both the colors and the cell labels. Independent confirmation of fibroblast identity on the same cells is still missing.

### How we tested Laminar

The baseline uses position, tumor subtype, transcript count and the number and types of cells in a 20–60 µm ring. We refit the regression with three [Laminar-b](https://huggingface.co/Elihei/laminar-b) color channels and their quadratic terms. Local AUC counts the share of correctly ordered pairs within a region, giving half credit for a tie.

| Evaluation | Regions | Baseline | With color | Δ per region | Δ per patient |
| :--- | ---: | ---: | ---: | ---: | ---: |
| All five · held-out strips | 318 | 0.588 | 0.703 | **+0.115** | +0.097 |
| 10x · held-out strips | 170 | 0.599 | 0.717 | **+0.118** | — |
| Verona · held-out strips | 148 | 0.575 | 0.688 | **+0.113** | +0.092 |
| Verona · held-out patient | 148 | 0.580 | 0.688 | **+0.108** | +0.083 |
| Verona · other slide | 148 | 0.577 | 0.680 | **+0.103** | +0.081 |

The last three rows use the same 148 Verona regions. With one patient held out at a time, **112 of 148** improved. The mean gain changes from **+0.108** per region to **+0.083** per patient because patients contributed 4 to 71 regions. The 10x window has one donor. Differences use unrounded AUCs.

[Regional scores](results/regions.csv) · [Summary by test and patient](results/xenium-summary.csv) · [Model comparisons](METHODS.md#checking-the-four-regressions) · [Explore Verona](https://mazy06.github.io/laminar-atlas/etude-v1.html?lang=en#vrStudy)

### Where did Laminar improve the prediction?

<a href="https://mazy06.github.io/laminar-atlas/etude-v1.html?lang=en#gain"><picture><source media="(prefers-reduced-motion: reduce) and (max-width: 700px)" srcset="https://raw.githubusercontent.com/mazy06/succinylation-atlas/refs/heads/main/assets/regions-mobile.svg"><source media="(prefers-reduced-motion: reduce)" srcset="https://raw.githubusercontent.com/mazy06/succinylation-atlas/refs/heads/main/assets/regions.svg"><source media="(max-width: 700px)" srcset="https://raw.githubusercontent.com/mazy06/succinylation-atlas/refs/heads/main/assets/regions-tour-mobile.svg"><img src="https://raw.githubusercontent.com/mazy06/succinylation-atlas/refs/heads/main/assets/regions-tour.svg" alt="The 10x section reveals 142 regions with gains, then 25 losses and 3 ties. A simulated click zooms in on D05, where AUC rises from 0.545 to 0.888. The second panel compares the five sections." width="100%"></picture></a>

*A · On the 10x section, 142 blue squares (+) mark gains. The other 28 include 25 losses (−) and 3 ties (=). The animation zooms in on D05, a 128 × 128 µm region where 23 of 44 tumor cells have a fibroblast within 20 µm. B · The paired dots show mean AUC before and after adding color in each section.*

[Explore the 170 regions on the original section](https://mazy06.github.io/laminar-atlas/etude-v1.html?lang=en#gain) · [Compare the four Verona patients](https://mazy06.github.io/laminar-atlas/etude-v1.html?lang=en#vrStudy)

[Drag the divider on the tissue map](https://mazy06.github.io/laminar-atlas/etude-v1.html?lang=en#atlas) to see the same cells colored by cell type on the left and by Laminar on the right. Two cells of the same type can have different colors because their surrounding RNA patterns differ.

### D04 and D05 · Why did rankings change in opposite directions?

Both regions contain **23 tumor cells within 20 µm of a fibroblast**. The animation shows what the model can infer from the cells a little farther away, then what changes when it also sees the Laminar colors.

<a href="https://mazy06.github.io/laminar-atlas/etude-v1.html?lang=en#rank-pairs"><picture><source media="(prefers-reduced-motion: reduce) and (max-width: 700px)" srcset="https://raw.githubusercontent.com/mazy06/succinylation-atlas/refs/heads/main/assets/neighbors-mobile.svg"><source media="(prefers-reduced-motion: reduce)" srcset="https://raw.githubusercontent.com/mazy06/succinylation-atlas/refs/heads/main/assets/neighbors.svg"><source media="(max-width: 700px)" srcset="https://raw.githubusercontent.com/mazy06/succinylation-atlas/refs/heads/main/assets/neighbors-tour-mobile.svg"><img src="https://raw.githubusercontent.com/mazy06/succinylation-atlas/refs/heads/main/assets/neighbors-tour.svg" alt="D04 and D05 have 23 near cells each. The surrounding ring is more informative in D04, where the refitted model corrects 18 pairs but introduces 52 errors. Color is more informative in D05, where it corrects 178 pairs and introduces 12 errors." width="100%"></picture></a>

**D04 · The surrounding cells already give a strong clue.** In the 20–60 µm ring, fibroblasts make up 18.1% of the neighbors of near cells and 8.8% of the neighbors of far cells. Adding the color terms while keeping the original weights lowers AUC from 0.852 to 0.838. Most of the loss comes when the other weights change, bringing AUC to **0.785**. Without the ring, color actually helps here.

**D05 · The surrounding cells give a misleading clue.** The proportions reverse slightly, at 13.7% around near cells and 16.1% around far cells. Adding color with the original weights held fixed raises AUC from 0.545 to 0.874. Refitting brings it to **0.888**.

*Each square in the final grids represents one near–far comparison. D04 ends with 34 fewer correct rankings out of 506. D05 ends with 166 more out of 483.*

[Replay all 989 pairs](https://mazy06.github.io/laminar-atlas/etude-v1.html?lang=en#rank-pairs) · [Compare the two regional AUC scores](https://mazy06.github.io/laminar-atlas/etude-v1.html?lang=en#generalisation)

### 10x · Does the pattern hold across all 170 regions?

**The pattern has 16 exceptions on this section.** We compared two clues separately in each region. Which ranked cells better by fibroblast proximity, Laminar color alone or the cell mix in the 20–60 µm ring? We then checked whether adding color improved the full baseline.

<a href="https://mazy06.github.io/laminar-atlas/etude-v1.html?lang=en#study-explorer"><picture><source media="(prefers-reduced-motion: reduce) and (max-width: 700px)" srcset="https://raw.githubusercontent.com/mazy06/succinylation-atlas/refs/heads/main/assets/section-mobile.svg"><source media="(prefers-reduced-motion: reduce)" srcset="https://raw.githubusercontent.com/mazy06/succinylation-atlas/refs/heads/main/assets/section.svg"><source media="(max-width: 700px)" srcset="https://raw.githubusercontent.com/mazy06/succinylation-atlas/refs/heads/main/assets/section-tour-mobile.svg"><img src="https://raw.githubusercontent.com/mazy06/succinylation-atlas/refs/heads/main/assets/section-tour.svg" alt="Across 170 regions, adding color helped in 133 of 140 where color alone beat the ring and in 9 of 30 where it did not. The 16 exceptions are mapped. On separate halves of the cells, the top quarter gained 0.107 AUC more than the bottom quarter." width="100%"></picture></a>

Where color alone beat the ring, as in D05, adding color improved the baseline in **133 of 140 regions (95%)**. Where the ring matched or beat color, as in D04, **9 of 30 regions (30%)** still improved. The map highlights those nine gains and the seven exceptions in the first group.

**Would the trend hold on different cells?** The first comparison uses the same cells twice. We split the cells in each region, ranked the regions by color’s advantage on one half and measured the gain on the other. Across 200 splits with the halves swapping roles, the top quarter gained **+0.172 AUC** on average and the bottom quarter **+0.065**. The gap was **+0.107**, or **+0.101** after excluding D04 and D05. We next repeated the comparison in four other patients.

[Inspect the 16 exceptions](https://mazy06.github.io/laminar-atlas/etude-v1.html?lang=en#study-explorer) · [Explore the 170 points in the guide](https://mazy06.github.io/laminar-atlas/etude-v1.html?lang=en#generalisation) · [View the regional scores (CSV)](results/10x-color-vs-ring.csv) · [How the split works](METHODS.md#checking-the-pattern-across-170-regions)

### Verona · How does the pattern vary across four patients?

Adding Laminar color improved predictions in **114 of 148 regions**. Adding color helped in **100 of 103 regions (97%)** where color alone beat the ring, compared with **14 of 45 (31%)** where the ring matched or beat color. The corresponding rates on the original 10x section were 95% and 30%.

<a href="https://mazy06.github.io/laminar-atlas/etude-v1.html?lang=en#verona-pattern"><picture><source media="(prefers-reduced-motion: reduce) and (max-width: 700px)" srcset="https://raw.githubusercontent.com/mazy06/succinylation-atlas/refs/heads/main/assets/verona-mobile.svg"><source media="(prefers-reduced-motion: reduce)" srcset="https://raw.githubusercontent.com/mazy06/succinylation-atlas/refs/heads/main/assets/verona.svg"><source media="(max-width: 700px)" srcset="https://raw.githubusercontent.com/mazy06/succinylation-atlas/refs/heads/main/assets/verona-tour-mobile.svg"><img src="https://raw.githubusercontent.com/mazy06/succinylation-atlas/refs/heads/main/assets/verona-tour.svg" alt="Across four Verona patients, 114 of 148 regions improved. The gap in mean AUC gain between top and bottom quarters was +0.173 within patients and +0.126 when training on the other three. VR01, VR06 and VR35 retained a positive gap. VR23 had only four regions." width="100%"></picture></a>

**Does the pattern hold on other cells?** In 200 random splits, we ranked regions by the AUC difference between color alone and the ring alone on half the cells. On the other half, the top quarter gained **+0.207 AUC** on average and the bottom quarter **+0.034**. The difference was **+0.173** across Verona, compared with +0.107 on the 10x section.

**What if the regression trains only on other patients?** Training on the other three patients left a gap of **+0.126** overall. It stayed positive in VR01 (+0.130), VR06 (+0.086) and VR35 (+0.202). In **VR23**, the gap shifted from +0.021 to −0.022. With only four eligible regions, that result is inconclusive. The gap measures how much more the top quarter gained. The mean gain across all 148 regions in this test was **+0.108 AUC**.

[Switch training sets in the guide](https://mazy06.github.io/laminar-atlas/etude-v1.html?lang=en#verona-pattern) · [148 regional scores](results/verona-regions.csv) · [Patient comparisons](results/verona-splits.csv) · [Methods and checks](METHODS.md#testing-the-pattern-in-verona)

### VR23 · What changes with four regions and different cell labels?

**The choice of regions matters.** Only four squares qualified. When we trained on the other patients, VR23’s gap between quarters was −0.022 AUC. Among all groups of four regions from each of the other patients, **12–31%** had a gap that low. VR23’s *mean gain* of −0.019 was more unusual. Only **0.2–5.8%** of those groups scored as low.

<a href="https://mazy06.github.io/laminar-atlas/etude-v1.html?lang=en#vr23"><picture><source media="(prefers-reduced-motion: reduce) and (max-width: 700px)" srcset="https://raw.githubusercontent.com/mazy06/succinylation-atlas/refs/heads/main/assets/vr23-mobile.svg"><source media="(prefers-reduced-motion: reduce)" srcset="https://raw.githubusercontent.com/mazy06/succinylation-atlas/refs/heads/main/assets/vr23.svg"><source media="(max-width: 700px)" srcset="https://raw.githubusercontent.com/mazy06/succinylation-atlas/refs/heads/main/assets/vr23-tour-mobile.svg"><img src="https://raw.githubusercontent.com/mazy06/succinylation-atlas/refs/heads/main/assets/vr23-tour.svg" alt="In VR23, four original locations are marked in gold. With RNA profile labels and held-out tissue strips, those locations average −0.030 AUC and the 143 additional locations average +0.100. The tissue has a higher T-cell share, but its role is uncertain." width="100%"></picture></a>

**The labels change which tissue qualifies.** We kept the fibroblast labels fixed and identified tumor cells using RNA cluster profiles. The number of eligible regions rose from **4 to 128**. Switching both labels yielded **147**. With these profiles and held-out tissue strips, the four original locations averaged **−0.030 AUC**, the 143 additional locations **+0.100**, and all 147 together **+0.096**. The cells scored at each location changed too.

**Could immune composition explain the difference?** Two RNA-based methods placed VR23 first for T-cell share. In VR23, regions rich in cells labeled as cytotoxic T cells showed smaller gains. The association weakened after adjustment and varied across patients. An independent tissue review could test whether the cells labeled ductal by one method and tumor by the other are malignant.

[Explore VR23 on the tissue map](https://mazy06.github.io/laminar-atlas/etude-v1.html?lang=en&coupe=VR23#vr23-map) · [Read the immune comparison](https://mazy06.github.io/laminar-atlas/etude-v1.html?lang=en#vr23-immune) · [Check all four-region comparisons](results/vr23-four-regions.csv) · [Compare the same locations](results/vr23-locations.csv) · [Methods and limitations](METHODS.md#why-vr23-stands-out)

### Can color predict where it will help?

**Screening found more scorable regions. Reliable prediction of gains remains unproven.** We hid the test patient’s cell types and distances, ranked all 1,088 full squares across four Verona windows, then checked the top 68 per patient. The simplest rule picked the squares with the most variation in Laminar color. It needed no training labels.

<a href="https://mazy06.github.io/laminar-atlas/etude-v1.html?lang=en#blind"><picture><source media="(prefers-reduced-motion: reduce) and (max-width: 700px)" srcset="https://raw.githubusercontent.com/mazy06/succinylation-atlas/refs/heads/main/assets/blind-mobile.svg"><source media="(prefers-reduced-motion: reduce)" srcset="https://raw.githubusercontent.com/mazy06/succinylation-atlas/refs/heads/main/assets/blind.svg"><source media="(max-width: 700px)" srcset="https://raw.githubusercontent.com/mazy06/succinylation-atlas/refs/heads/main/assets/blind-tour-mobile.svg"><img src="https://raw.githubusercontent.com/mazy06/succinylation-atlas/refs/heads/main/assets/blind-tour.svg" alt="The four Verona maps show a shortlist chosen by color spread before annotation. It finds 42 gains, 9 losses, 2 ties and 219 unscorable squares. The matched random range is 35 to 45 gains." width="100%"></picture></a>

**Why the comparison changes.** Color spread found **42 gains** among 272 reviewed squares. Random selection would average **28**. Color spread also found **53 scorable squares**, versus 37 expected at random. Matching those scorable counts within each patient raises the random expectation to **40.1 gains**. The observed 42 falls inside the central 95% range of 35–45. Cell density alone found 44 gains.

[Read the screening result](https://mazy06.github.io/laminar-atlas/etude-v1.html?lang=en#blind-review) · [All square ranks](results/blind-grid.csv) · [Patient scores](results/blind-tests.csv) · [Random benchmarks](results/blind-yield.csv) · [Methods](METHODS.md#ranking-regions-before-annotation)

## Phase 2. Cell identity and RNA

A useful spatial ranking still leaves two questions. Can we verify the cell identities independently of the RNA used by Laminar? And do we have any measurements related to the biology we want to investigate?

### Which measurements are independent?

**Cell identity is a separate task.** The [confusion matrix](https://mazy06.github.io/laminar-atlas/etude-v1.html?lang=en#confusions) compares reference and predicted labels across five bin sizes. Select a cell to inspect the raw count and its share of the reference class. The proximity test above uses a different outcome.

**The reference labels matter.** The mean gain stays near +0.115 across 132 regions after applying a [TROP2 protein filter](https://mazy06.github.io/laminar-atlas/etude-v1.html?lang=en#apparies) on the tumor side. But the fibroblast labels and the colors still rely on RNA. Two [annotation approaches](https://mazy06.github.io/laminar-atlas/etude-v1.html?lang=en#annotations) disagree about proximity for 449 of 2,639 cells.

**The key question for a follow-up study.** Would the advantage persist if an independent protein stain identified fibroblasts in the same cells? A separate [32-patient biopsy analysis](https://mazy06.github.io/laminar-atlas/etude-v1.html?lang=en#fap) shows why the marker matters. FAP and αSMA often identify different neighbors. These biopsies lack paired spatial RNA, so we excluded them from the encoding totals.

### CosMx · A fixed set of 297 regions

Two small CosMx pilot windows produced a modest mean gain of **+0.026** across seven regions, with different directions between windows. The larger [CosMx test](https://mazy06.github.io/laminar-atlas/etude-v1.html?lang=en#cosmx80) uses a stricter target. It asks whether a PanCK-high cell lies near a fibroblast-like cell with detectable **ACTA2 RNA**. This readout cannot establish αSMA protein abundance.

**Only baseline prediction scores are available for the 80 fields in this edition.** We selected the 297 regions before inspecting color scores. With one slide contributing 161 regions, the analysis will also give each slide equal weight and test what happens when that slide is left out.

### What can we already measure in CosMx?

[Newman and colleagues](https://pubmed.ncbi.nlm.nih.gov/33831358/) linked IDO1 activity in pancreatic cancer models to a source of formate. We checked whether **IDO1 RNA** is detectable in the PanCK-high cells of the [CosMx dataset](https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE310352) and whether detection differs near fibroblast-like cells with ACTA2 RNA.

The eight slide files cover **80 selected fields**. Two of 8,315 eligible centers had no assigned RNA. For the remaining 8,313, we compared cells within 20 µm of a qualifying neighbor with those farther away. This exploratory count uses no Laminar predictions.

| IDO1 RNA per cell | Near · 2,364 cells | Far · 5,949 cells | Mean regional difference¹ | Regions with detections in both groups |
| :--- | ---: | ---: | ---: | ---: |
| At least one detection | 262 (11.08%) | 667 (11.21%) | +0.05 pp | 118 / 297 |
| At least two detections | 74 (3.13%) | 214 (3.60%) | −0.19 pp | 29 / 297 |

¹ The two percentages pool cells. The difference gives each region equal weight and subtracts the far rate from the near rate within each region, in percentage points (pp). With one or more detections the pooled difference is **−0.13 pp**. Weighting each slide equally yields **−0.71 pp**. Slide 6 contributes 161 regions. Omitting it leaves **−0.03 pp** across the other 136 regions.

**We found no consistent direction for IDO1 across these summaries.** Sparse detections, background signal and RNA depth limit interpretation. At the first threshold, the mean regional differences for SUCNR1 and NT5E were −0.53 and −1.89 pp, respectively. Neither RNA measures metabolic flux. The panel omits SHMT2, SIRT5 and all four SDH subunit genes. The available protein measurements cannot confirm FAP or αSMA in these same cells. Neither the cell types in the published experiments nor an exchange of formate can be established here.

[Explore Figure 15C.9](https://mazy06.github.io/laminar-atlas/etude-v1.html?lang=en#cosmx-coverage) · [Regional counts](results/cosmx-zones.csv) · [Field counts](results/cosmx-fields.csv) · [Panel](results/cosmx-targets.csv) · [Negative probes](results/cosmx-controls.csv) · [Reproduce the counts](METHODS.md#cosmx-rna-coverage)

### Shiau · Where does the IDO1 signal come from?

We reanalyzed [Shiau et al.](https://pmc.ncbi.nlm.nih.gov/articles/PMC11816915/) separately from the 80-field study. Their published matrix covers **13 tumors, 16 specimens and 309 fields**. Of 717,493 profiles, 682,620 have one of 20 biological labels. We counted 147,226 IDO1 molecules before removing profiles without a biological label and 127,401 afterward.

**The most abundant source and the highest relative rate differ.** Malignant cells account for 82,559 IDO1 molecules. Activated dendritic cells account for 2,051. Yet when we divide by total RNA across the same 960 genes within each population, activated dendritic cells have the higher rate in every tumor.

[![Paired IDO1 rates per 100,000 RNAs on a log scale in all 13 tumors. Activated dendritic cells are above malignant cells in each pair.](assets/shiau.svg)](https://mazy06.github.io/laminar-atlas/etude-v1.html?lang=en#shiau)

| Sensitivity check | With U5 | Without U5 |
| :--- | ---: | ---: |
| Median tumor-level ratio of IDO1 rates, activated dendritic vs. malignant | 9.62× | 10.07× |
| Tumors with a higher rate in activated dendritic cells | 13 / 13 | 12 / 12 |
| Median ratio using molecules per cell | 3.05× | 3.08× |
| Tumors with more IDO1 per activated dendritic cell | 12 / 13 | 11 / 12 |
| Immune IFNG vs. malignant IDO1, Spearman ρ | +0.665 | +0.776 |
| Holm-adjusted p for that association | 0.360 | 0.201 |

**Why U5 stands out.** U5 accounts for 52% of all IDO1 molecules before exclusions. Its 41,216 malignant cells carry about 953 measured RNAs per cell. U7 has 22,511 malignant cells with about 475 RNAs each. Their malignant IDO1 rates are much closer, at **127.30 and 132.88 per 100,000 RNAs**. In U7 the comparison with activated dendritic cells reverses when we use molecules per cell. The chosen denominator matters.

**Why we cannot infer an immune mechanism.** The IFNG association persists without U5, but IFNG also tracks negative probes (ρ = 0.929 with U5). None of the ten immune comparisons meets the 5% threshold after adjustment. The average difference near immune cells changes sign between 10 and 30 µm. The cell-type contrast emerged during exploration, and RNA contributed to the labels. Independent confirmation is still needed.

[Explore Figure 15C.10](https://mazy06.github.io/laminar-atlas/etude-v1.html?lang=en#shiau) · [Paired rates](results/shiau/paired_dc.csv) · [All cell types](results/shiau/types.csv) · [Sensitivity analysis](results/shiau/stability.csv) · [Methods](METHODS.md#shiau-ido1-analysis)

## Phase 3. Predicting IDO1

**What would Laminar add beyond the mix of cells already present?** This is a proposed test. The phase 2 counts can be reproduced without running Laminar. A prediction test requires new representations for the selected fields.

1. **Keep the answer separate.** Reserve malignant-cell IDO1 counts for evaluation. Keep eligible cells with zero detections. Check that cell selection and labels do not reveal IDO1.
2. **Remove every IDO1 molecule before encoding.** Remove its position too, including unassigned molecules. Other transcripts receive contextual embeddings, so dropping a column after encoding comes too late. Rebuild RNA depth, neighborhoods and caches from the filtered input.
3. **Hold out one patient at a time.** Compare a baseline using cell composition, RNA depth and technical controls against the same model with Laminar features. Evaluate on identical fields, report each patient’s result and repeat the summary without U5.

The original 309 fields contain **198,954 IDO1 positions**. Only 147,226 belong to profiles in the published matrix. The [filter](tools/without_ido1.py) removed all 7,898 IDO1 rows in tested excerpts from 16 specimens. This checks input handling only. **No Shiau field has been encoded for this prediction test.**

[Read the proposed test](https://mazy06.github.io/laminar-atlas/etude-v1.html?lang=en#phase-3) · [Input checks](METHODS.md#keeping-ido1-out-of-laminar) · [Field inventory](results/shiau/mask_coverage.csv)

## Phase 4. Formate and purines

**Could Laminar help locate regions that use formate differently?** Formate supplies carbon for making purines, building blocks of DNA and RNA. Two studies examined different sources of that carbon.

| Published finding | What it tells us |
| :--- | :--- |
| **Inside the cell** · [Nengroo, Issam Ben-Sahra and colleagues, 2025](https://pubmed.ncbi.nlm.nih.gov/41161310/) | In their models, inhibiting succinate dehydrogenase (SDH) raised succinate and increased succinylation of the enzyme SHMT2. Mitochondria supplied less formate. New purine synthesis slowed and cells relied more on purine salvage. |
| **Between cells** · [Alice Newman and colleagues, 2021](https://pubmed.ncbi.nlm.nih.gov/33831358/) | In pancreatic cancer models, IDO1-expressing cancer cells released formate derived from tryptophan. Pancreatic stellate cells could use that formate to make purines. |

**What connects phase 3 to the papers?** Shiau measures IDO1 and IFNG RNA. The panel omits SHMT2, SIRT5 and SDHA through SDHD. It can localize an RNA implicated in Newman’s study. Testing the mitochondrial mechanism studied by Nengroo and Ben-Sahra requires other measurements.

These findings motivate a spatial question. If we can locate neighboring cell types reliably, we can ask whether independently measured formate use varies across those neighborhoods. **Our maps establish neither transfer nor compensation between the two pathways.** A fibroblast-like profile does not identify a pancreatic stellate cell. Detecting IDO1 RNA does not establish enzyme activity.

An association study would need independent cell identities and measurements of succinate, formate and SHMT2 succinylation in the same regions, linked to the correct donors. Establishing who supplies carbon to whom would require evidence of metabolic flux.

[Read our conclusions](https://mazy06.github.io/laminar-atlas/etude-v1.html?lang=en#conclusion) · [Explore both papers](https://mazy06.github.io/laminar-atlas/etude-v1.html?lang=en#articles) · [Issam Ben-Sahra](https://mazy06.github.io/laminar-atlas/etude-v1.html?lang=en#chercheur) · [Alice Newman](https://mazy06.github.io/laminar-atlas/etude-v1.html?lang=en#newman)

### How the researchers traced a carbon atom

[Follow carbon-13 in four animated steps](https://mazy06.github.io/laminar-atlas/etude-v1.html?lang=en#animation-newman). Newman and colleagues detected labeled carbon in stellate cell purines after transferring filtered fluid from cancer cells. The [controls in Figure 5](https://pmc.ncbi.nlm.nih.gov/articles/PMC8189438/#fig5) help identify where IDO1 acted. Direct cell contact was unnecessary in that experiment. Our 20 µm distance threshold defines comparison groups and cannot establish the range of formate exchange.

[Compare the transfer experiments](https://mazy06.github.io/laminar-atlas/etude-v1.html?lang=en#newman-preuves) · [What can CosMx test?](https://mazy06.github.io/laminar-atlas/etude-v1.html?lang=en#newman-limites) · [Connect the findings to Laminar](https://mazy06.github.io/laminar-atlas/etude-v1.html?lang=en#perspectives)

### How succinylation changes a protein

<a href="https://mazy06.github.io/laminar-atlas/etude-v1.html?lang=en#s7"><picture><source media="(max-width: 700px)" srcset="https://raw.githubusercontent.com/mazy06/succinylation-atlas/main/assets/lysine-mobile.svg"><img src="assets/lysine.svg" alt="Lysine carries a positive charge. Succinylation replaces its charged amine with a neutral amide and adds a negatively charged carboxylate. SIRT5 can reverse the modification." width="100%"></picture></a>

At physiological pH, the end of the lysine side chain typically carries **+1**. After succinylation it carries **−1**. In the diagram, R stands for the rest of the protein up to that nitrogen.

[Krebs cycle](https://mazy06.github.io/laminar-atlas/etude-v1.html?lang=en#s5) · [Lysine](https://mazy06.github.io/laminar-atlas/etude-v1.html?lang=en#animation-7) · [SIRT5](https://mazy06.github.io/laminar-atlas/etude-v1.html?lang=en#animation-sirt5) · [SHMT2](https://mazy06.github.io/laminar-atlas/etude-v1.html?lang=en#s8)

## Study scale and encoding workload

**Scope of the encoding totals.** The Shiau cohort contributes to the descriptive analysis only. Its 309 fields are excluded from this workload. The table separates the Xenium regions with paired scores from the CosMx regions selected for analysis. The total describes the planned scope. The two arms use different definitions of proximity.

<a href="METHODS.md#study-scale-and-encoding-time"><picture><source media="(max-width: 700px)" srcset="https://raw.githubusercontent.com/mazy06/succinylation-atlas/main/assets/scale-mobile.svg"><img src="assets/scale.svg" alt="Main study including the CosMx queue. 120,339,787 RNA transcripts, 505,309 cell records, 85 windows and fields, approximately 56.5 hours of CPU run time. Of 615 eligible regions, 318 have a completed color comparison and 297 have baseline scores." width="100%"></picture></a>

| Study arm | Windows or fields | RNA transcripts | Cell records | Regions |
| :--- | ---: | ---: | ---: | ---: |
| [10x Xenium reference](https://mazy06.github.io/laminar-atlas/etude-v1.html?lang=en#atlas) | 1 | 6,232,270 | 51,671 | 170 |
| [Verona Xenium](https://mazy06.github.io/laminar-atlas/etude-v1.html?lang=en#verone) | 4 | 14,900,348 | 104,907 | 148 |
| [CosMx · baseline available](https://mazy06.github.io/laminar-atlas/etude-v1.html?lang=en#cosmx80) | 80 | 99,207,169 | 348,731 | 297 |
| **Planned scope** | **85** | **120,339,787** | **505,309** | **318 + 297** |

The Xenium windows represent five identified donors. For CosMx, the [field matching analysis](METHODS.md#how-we-estimated-donor-coverage) uses aggregate counts. Four selected fields remain unassigned. The eight slide files cannot serve as eight independent patient identifiers.

[Encoding estimates, pilot overlap and cell populations](METHODS.md#study-scale-and-encoding-time) · [Aggregate inputs](results/study.json)

### Reproducibility

For offline use, extract the ZIP and open `succinylation-atlas.html`. Keep the `rna-v1` folder beside it so the viewer can load transcripts as you zoom. The [technical guide](METHODS.md#run-locally) explains how to verify the published scores and rebuild the figures.

## Sources and reuse

The [methods and attribution notes](METHODS.md) describe the study design, data providers, licenses and limits. The [guide bibliography](https://mazy06.github.io/laminar-atlas/etude-v1.html?lang=en#sources) links to the primary papers and scientific illustrations.

*For teaching and exploratory research. The atlas has no validated diagnostic use.*
