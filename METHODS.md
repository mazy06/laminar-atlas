# Reading the tissue maps

[Interactive viewer](https://mazy06.github.io/laminar-atlas/etude-v1.html?lang=en#atlas) · [Regional results](results/regions.csv) · [Guide bibliography](https://mazy06.github.io/laminar-atlas/etude-v1.html?lang=en#sources) · [Run locally](#run-locally) · [Back to the README](README.md)

**Four phases.** We separate the completed fibroblast proximity comparison from the [Shiau IDO1 analysis](#shiau-ido1-analysis), the [proposed IDO1 prediction test](#keeping-ido1-out-of-laminar) and the [open metabolic question](https://mazy06.github.io/laminar-atlas/etude-v1.html?lang=en#perspectives). The spatial data do not measure metabolic flux, SHMT2 succinylation or clinical outcomes.

The [interactive study](https://mazy06.github.io/laminar-atlas/etude-v1.html?lang=en#study-overview) follows the predictions from [individual pairs](https://mazy06.github.io/laminar-atlas/etude-v1.html?lang=en#rank-pairs) to [regional exceptions](https://mazy06.github.io/laminar-atlas/etude-v1.html?lang=en#study-explorer) and [held-out patients](https://mazy06.github.io/laminar-atlas/etude-v1.html?lang=en#verona-pattern). The [VR23 analysis](https://mazy06.github.io/laminar-atlas/etude-v1.html?lang=en&coupe=VR23#vr23) separates sample size, eligibility and immune composition. All analyses are available in both languages and offline.

## What the two colors mean

The banner and the interactive 10x preview show the same part of a 10x Genomics Xenium section. Both are centered at x = 1,272.5 µm and y = 924 µm in the study window. The desktop circle spans 408 µm in diameter. The mobile banner shows a wider, shorter crop. The moving divider reveals two views of the same measured cell outlines. It repeats every nine seconds and stays centered when the reader requests reduced motion. Select the banner to move the divider yourself in the guide. On the left each cell type receives a categorical color. On the right each cell receives the three values of a shared RGB projection of the Laminar-b spatial RNA embedding. The model was frozen and used eight offsets. The prediction uses these three color channels, which retain only part of the information in the embedding.

The five windows each measure 2,048 × 2,184 µm (about 4.47 mm²). The 10x window contains 51,671 cells. The four Verona windows contain 104,907 cells in total. Window selection favored tumor–stroma interfaces and limits generalization to whole sections.

## Study scale and encoding time

The [aggregate inputs](results/study.json) record a snapshot taken on 21 December 2026 at 19:28 CET. The main totals include the entire 80-field CosMx queue. A scheduled input, an encoded transcript and a region with an evaluated prediction are three separate counts.

| Scope | Encoding runs | Transcript inputs | Cell records | Cumulative run time |
| :--- | ---: | ---: | ---: | ---: |
| 10x reference | 1 | 6,232,270 | 51,671 | 3 h 17 min |
| Verona, large windows | 4 | 14,900,348 | 104,907 | 7 h 11 min |
| CosMx, selected fields | 80 | 99,207,169 | 348,731 | ≈46.0 h |
| **Main study** | **85** | **120,339,787** | **505,309** | **≈56.5 h** |
| Additional CosMx pilots | 2 | 324,751 | 4,532 | 15 min |
| Verona pilot crops inside the large windows | 4 | 918,563 | 6,846 | 34 min |
| **All runs, including repeated tissue** | **91** | **121,583,101** | **516,687** | **≈57.3 h** |

**Avoiding repeated counts.** The two CosMx pilots came from different fields than the 80 selected for the ACTA2 test. The four Verona pilots fit entirely inside the larger crops. Removing those repeat runs gives 87 analysis windows or fields, 120,664,538 RNA detections and 509,841 cell records. These are counts across samples and imaging fields, with no attempt to identify the same physical cell across repeated tissue acquisitions. The eight grid placements are internal passes over the same molecules. We count each input once per run.

**Tissue area.** The five Xenium rectangles span 22.36 mm². The 80 CosMx frames each have 5,472 × 3,648 pixels at 0.18 µm per pixel. Together the 85 rectangles cover 74.11 mm² of nominal imaging area. This includes empty space and cannot be interpreted as a measurement of tumor area.

**Which transcripts enter the model?** The Xenium counts are those retained by the encoder. CosMx input excludes negative probes. Of 99,207,169 CosMx RNA detections, 83,789,824 are assigned to a cell. The remaining detections still provide spatial context. Of the 348,731 CosMx records, 346,717 have assigned RNA. Two otherwise eligible PanCK-high centers among the 297 squares lack RNA and are excluded from ranking. Only 8,313 centers contribute to the held-out slide baseline, forming 48,925 near–far pairs. The spatial-strip baseline is estimable in 295 of the 297 squares.

**Timing.** We used the rounded 10x time and the recorded Verona runs. The first 11 completed CosMx fields covered 6,762,847 RNA detections in 11,285.3 seconds. Multiplying the observed seconds per detection by 99,207,169 gives about 46 hours for all 80 fields, including those already completed. All results are elapsed CPU-based run durations summed across jobs, without multiplying by thread count. Concurrent tests can overlap. They exclude acquisition, downloads, statistical analysis and rendering. The queue favors smaller available fields within each slide. Denser fields, restarts or competing processes may change the estimate.

### Cell populations

The original 10x classification supplies 16 cell labels. Verona uses labels transferred from those data. Counts below cover the five primary Xenium windows and include cells outside the scored regions. The two tumor classes together contain 19,254 cells. The 1,720 uncertain assignments are separate from the 16 labels.

| Xenium label | Cells | Xenium label | Cells |
| :--- | ---: | :--- | ---: |
| Fibroblasts | 41,067 | T cells | 6,573 |
| Ductal | 18,388 | Tumor cells | 6,211 |
| Macrophages | 13,678 | Endocrine 2 | 4,963 |
| CFTR-negative tumor cells | 13,043 | CXCL9/10 cells | 4,145 |
| Smooth muscle | 12,665 | Endocrine 1 | 4,042 |
| Acinar | 9,322 | Mast cells | 3,363 |
| Metaplastic | 8,292 | B cells | 1,526 |
| Endothelial | 6,700 | Lymphatic endothelial | 880 |

CosMx uses relative protein intensities and RNA signatures. We classified 49,793 cells as PanCK-high, 27,992 as CD45-high and 69,715 as fibroblast-like. The remaining 201,231 were outside these three groups. Of the fibroblast-like cells, 17,966 had at least one ACTA2 transcript. PanCK enrichment does not establish malignancy. The two technologies use different labels, so adding their type counts would be misleading.

### How we estimated donor coverage

[10x Genomics](https://www.10xgenomics.com/datasets/pancreatic-cancer-with-xenium-human-multi-tissue-and-cancer-panel-1-standard) reports one donor. The [Verona dataset](https://zenodo.org/records/17177555) identifies the four other Xenium patients. The CosMx files identify slides and fields. [Lyubetskaya et al.](https://doi.org/10.1016/j.celrep.2025.116827) report a broader study of 39 patients. The single-cell sample sheet of [Supplementary Table 1](https://ars.els-cdn.com/content/image/1-s2.0-S2211124725015992-mmc2.xlsx) covers 147 retained fields from nine donors. Our screen starts before those exclusions, with 163 fields and 660,190 cell records.

We inferred field correspondences using **aggregate counts only**. The rule was developed retrospectively to estimate sample coverage. It does not change model training, cell inclusion or scores.

1. For each [GEO count matrix](https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE310352), select positive cell IDs. For this comparison only, count all probe columns, including controls. We tried inclusive and strict cutoffs around 30 total counts and 10 detected targets, with and without negative probes. The closest overall agreement used more than 30 counts and more than 10 detected targets, including probes. This is a reconstruction of the field totals.
2. Within each field number, compare the reconstructed cell and molecule counts with the published totals. Sum the absolute relative differences of the two counts, using the published values as denominators. Require a single candidate with a sum no greater than 0.5%, and a one-to-one assignment. Collapse replicate and region suffixes using the study’s anonymous donor labels.
3. For a stricter check require identical cell counts and less than 0.2% difference in total molecules. This check is a sensitivity analysis on the same records.

| Matching rule | All matched fields | Matched among the 80 selected | Selected regions covered | CosMx donors represented |
| :--- | ---: | ---: | ---: | ---: |
| Combined discrepancy ≤0.5% | 147 | 76 | 281 / 297 | 9 |
| Exact cell count and molecule discrepancy <0.2% | 122 | 64 | 239 / 297 | 9 |

Both rules recover all nine published donors in the selected data. The four unmatched fields account for 16 regions. We leave them unassigned. The estimate of **14 donors** assumes separate source cohorts. A formal donor-level validation would require an authoritative field key. The 32 biopsy patients in the independent protein study are outside the Laminar totals.

To repeat the matching check, place the eight GEO cell-by-gene matrices in a directory and export worksheet **3. single-cell spatial samples** from Supplementary Table 1 as UTF-8 CSV. Run `python3 tools/cohort.py path/to/matrices path/to/samples.csv`. The output contains aggregate counts only.

## How to read Figure 1

The README map uses the same 2,048 × 2,184 µm window as the interactive 10x figure. Its background shows all 51,671 cell footprints in grayscale, shaded by the brightness of their Laminar colors. This is a reconstruction from spatial RNA data. Each translucent square marks one scored region in its original coordinates. Gray areas include unscored cells, and the dark background shows gaps between footprints.

1. **Define the cells.** Start with cells labeled as either tumor or CFTR-negative tumor. A cell is near if a fibroblast center lies within 20 µm of its center. More distant cells form the comparison group. This distance does not establish membrane contact. A 60 µm border protects the neighborhood calculation at window edges.
2. **Fit a baseline.** Use position and quadratic terms, tumor subtype, log transcript count, and the number and cell-type composition of neighbors in the ring beyond 20 µm and up to 60 µm. Fit a class-balanced logistic regression with standardized predictors and an L2 penalty. The intercept is unpenalized.
3. **Add color.** Refit with the three RGB values, their squares and pairwise products. The two fits use the same training cells and test cells.
4. **Hold out space.** Hold out one of four vertical bands at a time. Exclude training cells within a 128 µm buffer of that band. This within-section test differs from the experiments that train on other patients.
5. **Score locally.** Keep 128 µm squares with at least five near and five far cells. Compare every near–far pair within each eligible region. AUC gives a point for the correct order and half a point for a tied score, divided by the number of pairs. Each square contributes once to the mean, irrespective of how many cells it contains.

### Reading the study figures

The [paired scores](https://mazy06.github.io/laminar-atlas/etude-v1.html?lang=en#study-overview) use identical regions for the two fits in each section. The slope joins two scores for one section. It does not encode elapsed time. The [regional plot](https://mazy06.github.io/laminar-atlas/etude-v1.html?lang=en#generalisation) places baseline and augmented AUC on equally scaled axes. Exact ties sit on the diagonal. Coincident points can be selected individually from the two lists. The [Verona plot](https://mazy06.github.io/laminar-atlas/etude-v1.html?lang=en#verona-pattern) preserves every regional change on the vertical axis. Horizontal displacement within patient groups only separates overlapping points. Diamonds denote arithmetic means, with equal weight per region.

### Figure numbering

The archived edition numbered its figures by the section of a single page: 15C,
15C.2, 15D. This edition numbers them in order of appearance, with Extended Data
for the controls. Links into the archived edition still resolve, because its
anchors are named rather than numbered.

| This edition | Archived edition | Anchor in the archived edition |
|---|---|---|
| Figure 1 | 15C | `#study-overview` |
| Figure 3 | 15C.2 | `#generalisation` |
| Figure 4 | — | `#verona-pattern` |
| Figure 7 | 15C.10 | `#shiau` |
| Extended Data Fig. 1 | 15D | `#confusions` |
| Extended Data Fig. 2 | 15C.9 | `#cosmx-coverage` |
| Extended Data Fig. 4 | 15A | — |
| Extended Data Fig. 5 | 15B | — |

Figures 2, 5 and 6 and Extended Data Fig. 3 have no counterpart in the archived
edition. The archived edition keeps its own numbering: it changes only to correct
an error.

**Distance controls (Extended Data Fig. 4).** For each radius, exclude tumor centers too close to the window edge. Keep positions fixed and redistribute non-tumor labels within 128 µm blocks. The plotted interval covers the central 95% of the simulated percentages. It describes variation under that permutation rule, which can disrupt cell clusters. It cannot quantify uncertainty across donors. The denominator and permutation count are reported for each radius.

**Matched regions (Extended Data Fig. 5).** Require at least 15 eligible tumor centers and five fibroblasts per complete square. Match similar regions without replacement. Half the sum of absolute differences in class proportions must be at most 0.20, and the smaller cell count must reach 80% of the larger one. No pair qualifies on any grid for VR23. A difference within a selected pair does not isolate a causal neighborhood effect.

**Cell-type prediction (Extended Data Fig. 1).** The [confusion matrix](https://mazy06.github.io/laminar-atlas/etude-v1.html?lang=en#confusions) is a separate classification check. It uses a vote among the 15 closest RGB colors in the training strips, with four vertical test strips and a 128 µm buffer. The original annotation indexes rows and the predicted class indexes columns. Fill intensity is the fraction of the annotated row assigned to the predicted class. Hatching indicates zero support. The CSV exports counts for the selected grid and context. The denominator of overall accuracy is the number of bins in that selection.

To assign a context, require at least two other annotated centers within 1.6 times the bin size. Combine the two tumor labels only for this context rule. Homogeneous neighborhoods contain only the central class. Mixed neighborhoods include a different class. The tumor–fibroblast interface is a subset of mixed neighborhoods. The full view also includes isolated bins. Changing grid spacing changes the eligible bins.

The section JSON export retains the underlying local results, including the distance controls, matched regions, reference and augmented scores, confusion counts, and local RNA summaries. The full spatial embedding, its three-channel projection, and a count-based reference are distinct inputs. The viewer’s territory scores and this classification check cannot substitute for regional AUC.

### Results underlying the README

| Section | Regions | Cells ranked | Gain / loss / tie | Baseline AUC | With color | Mean change |
| :--- | ---: | ---: | ---: | ---: | ---: | ---: |
| 10x | 170 | 8,708 | 142 / 25 / 3 | 0.599 | 0.717 | +0.118 |
| VR01 | 29 | 556 | 21 / 7 / 1 | 0.589 | 0.707 | +0.119 |
| VR06 | 71 | 1,692 | 55 / 15 / 1 | 0.513 | 0.606 | +0.093 |
| VR23 | 4 | 64 | 2 / 2 / 0 | 0.505 | 0.511 | +0.006 |
| VR35 | 44 | 1,036 | 36 / 5 / 3 | 0.673 | 0.823 | +0.150 |
| **Verona combined** | **148** | **3,348** | **114 / 29 / 5** | **0.575** | **0.688** | **+0.113** |

Changes use unrounded scores. The Verona summary gives equal weight to each region. It is sensitive to VR06, which supplies 71 of the 148 regions. Neighboring regions share tissue context. Counting them as independent patient replicates would underestimate uncertainty.

The [CSV](results/regions.csv) contains one row per section and region. Columns A–P run from left to right and row numbers increase down the map. Use the pair of columns `section` and `region` as the key. The counts `near` and `far` refer to tumor-labeled cells. Subtract `auc_baseline` from `auc_with_color` to obtain `delta_auc`. A tie in the table means that the two regional AUC values match.

### Checking the four regressions

[Laminar-b](https://huggingface.co/Elihei/laminar-b) is a self-supervised encoder with **95.1 million parameters**. It uses gene identities and molecular coordinates to give each transcript a 1,024-dimensional representation. We kept the encoder frozen, averaged eight placements of its spatial grid and summarized the transcripts in each cell. The color covariates start with the three channels of the shared projection. Squares and pairwise products give nine terms in total.

| Evaluation | Ring alone | Color alone | Full baseline | Baseline + color |
| :--- | ---: | ---: | ---: | ---: |
| All five · held-out strips | 0.574 | 0.721 | 0.588 | 0.703 |
| 10x · held-out strips | 0.574 | 0.720 | 0.599 | 0.717 |
| Verona · held-out strips | 0.574 | 0.723 | 0.575 | 0.688 |
| Verona · held-out patient | 0.583 | 0.712 | 0.580 | 0.688 |
| Verona · other slide | 0.578 | 0.720 | 0.577 | 0.680 |

**Primary contrast.** Compare the full baseline with the same regression refitted with the color terms on the same cells, partition and region. The color-only model is a secondary descriptive comparison. Its higher average on these windows does not establish superiority on new specimens. In VR35, the combined model scores higher than color alone. The ring and color models have access to different information.

**Weighting.** First compute the change within each region before rounding. For the region average, give each eligible region weight one. For the patient average, first average the changes within each patient's window, then give each patient weight one. The three Verona tests reuse the same 148 regions. Report them separately. Regions within a patient and pairs that reuse cells are dependent. Neither is an independent patient replicate.

**Selection.** The 60 µm margin leaves 17,743 tumor-labeled centers across the five windows. The rule requiring five near and five far cells in the same 128 µm square leaves 12,056 ranked cells. Results apply to that selected population. See [eligibility by label rule](results/verona-eligibility.csv) and [VR23 locations](results/vr23-locations.csv).

**What was held out?** In the strip analysis, a 128 µm buffer separates training and test centers. A [frozen spatial encoder](https://elihei2.github.io/laminar/docs/user_guide/model.html) can still share context across those strips. The held-out patient and other-slide tests split the regression data. Neither the public 10x pancreatic section nor the Verona data appears in the [declared pretraining corpus](#independence-of-the-validation-cohorts) at the revision used, which is a check on what the model’s authors publish rather than on what entered training. None of these comparisons establishes independent protein-level confirmation, physical contact or a metabolic mechanism.

With NumPy available, run the following command at the repository root.

```sh
python3 tools/verify_xenium.py
```

The check reads the published cell layers with [tissue.py](tools/tissue.py), reconstructs neighborhoods and four fits, checks the eligible region keys, cell counts and every AUC against [10x](results/10x-color-vs-ring.csv), [Verona](results/verona-regions.csv) and [the regional results](results/regions.csv), and verifies the [derived summary](results/xenium-summary.csv). The 10x coordinates use the supplied floating-point values. Verona distances use coordinates in tenths of a micrometer. Passing `--write` replaces only the derived summary after the checks pass. This does not reproduce segmentation, annotation or encoding from raw instrument files.

### How to interpret the independent checks

| Control | What changes | Remaining limitation |
| :--- | :--- | :--- |
| Verona labels | Transferred labels versus cluster profiles | Both use RNA. The scoring population also changes. |
| Histology | Image-based labels | Connective tissue is broader than a fibroblast label. |
| TROP2 | Matched protein filter on the tumor side | Fibroblast labels still rely on RNA. |
| FAP and αSMA | Protein markers on separate biopsies | These cells lack matched Laminar colors. |
| CosMx | PanCK-high centers and fibroblast-like neighbors with ACTA2 RNA | ACTA2 transcript detection does not establish αSMA protein expression. |

The Extended Data Fig. 1 confusion matrix uses the active section. The territory scores in the tissue viewer use a separate evaluation. The 297-region CosMx selection and the 318-region Xenium test have different targets. No combined estimate is defined. The 80-field baseline has spatial predictions for 295 regions and slide-held-out predictions for 297. The two CosMx pilot windows use a different endpoint and are reported separately.

### Reading the D04 and D05 animation

The first view shows an example ring centered on a near tumor cell in each region. The bars average the fibroblast fraction across all near or all far cells. A neighbor belongs to the ring if its center is more than 20 µm and at most 60 µm away, even if it falls outside the square.

The second view compares two separate models, one using ring features alone and one using color features alone. The third view starts from the full baseline. The middle score adds the color contribution from the augmented model to each original baseline score. The last score comes from the fully refitted model. This breakdown depends on how the models were fitted and cannot establish a biological mechanism.

The final grids use the [within-region cell ranks](results/d04-d05-ranks.json) under the two fits. The arrays follow the cell order in Figure 1 for vertical bands and a 128 µm buffer. Higher ranks indicate stronger predictions of proximity. Rows are near cells and columns are far cells, both ordered by increasing baseline score. A square turns blue if the ordering becomes correct and orange if it becomes incorrect. Gray includes pairs that stay correct or stay incorrect. Pairs share cells, so they are not independent observations.

### Checking the pattern across 170 regions

Figure 3 uses the 8,708 eligible tumor cells in the 170 scored regions of the 10x section. Each square in the animation keeps its region identity as it moves from the tissue map to a group. The [regional table](results/10x-color-vs-ring.csv) reports two distinct differences in AUC for each region.

- `color_minus_ring` compares two separately fitted models. The color model uses the three Laminar channels, their squares and their pairwise products. The ring model uses the cell count and cell type proportions at distances above 20 µm and up to 60 µm.
- `delta_auc` measures what adding the color terms changes in the full baseline, which already includes the ring. Both comparisons use predictions for the held-out vertical strip with a 128 µm buffer.

The two binary columns flag strictly positive differences. One tie between the standalone models goes with the ring group. Three ties in the augmented comparison count as no gain. An `exception` means the two flags differ. Five losses and two ties occurred despite a color lead, and nine gains occurred without one. The two comparisons reuse cells and share features, so the 154 agreements describe this sample.

For the split check, each region’s near and far cells were separately shuffled and divided in half. We ranked regions by `color_minus_ring` on one half and measured mean `delta_auc` on the other, giving every region equal weight. The bottom and top quarters included all ties at their respective cutoffs. We swapped the halves and averaged both directions over 200 random splits, keeping the fitted models fixed. The quarter groups differ from the 140 and 30 regions above. They are defined again at every split.

The mean gap between quarters was +0.107 AUC. Recomputing the cutoffs without D04 and D05 gave +0.101 across the other 168 regions. Cells recur across splits and nearby regions can share spatial context. These repeats assess sensitivity within the same section and do not provide independent patient replication.

### Testing the pattern in Verona

Each of the four 2,048 × 2,184 µm windows uses the same scale. The grayscale maps reconstruct cell footprints from transcript positions in the guide, using a small disk when a footprint is missing. They show where cells were measured. Only the colored squares met the scoring criteria. Every model comparison uses the same **148 regions, 3,348 tumor-labeled cells and 18,377 near–far pairs**. Pairs can share cells. The four patients provide four biological samples.

The [regional table](results/verona-regions.csv) has one row per patient and square. The three column groups correspond to training on other strips from the same patient, the other three patients, or patients on the other slide. VR01 and VR23 share one slide. VR06 and VR35 share the other. We refit the ring, color, baseline and augmented regressions for every training set. The Laminar encoder stayed frozen. Patient exclusion applies to the regressions. The transferred cell labels and Laminar features still use RNA.

A **gain** means the augmented AUC exceeded the baseline AUC. The first comparison asks whether gains are more common where color alone beats the ring alone. The ring group includes ties. The same cells contribute to both differences. An exception is a region where exactly one difference is positive.

| Training data | Gains when color leads | Gains elsewhere | Mean AUC gain | Bottom quarter | Top quarter | Gap |
| :--- | ---: | ---: | ---: | ---: | ---: | ---: |
| Other strips | 100/103 | 14/45 | +0.113 | +0.034 | +0.207 | **+0.173** |
| Other patients | 107/114 | 5/34 | +0.108 | +0.045 | +0.172 | **+0.126** |
| Other slide | 103/110 | 6/38 | +0.103 | +0.037 | +0.153 | **+0.116** |

The **gap** measures how much more the top quarter gained than the bottom quarter in the split check. It differs from the mean gain across all regions. We repeated the [split procedure](#checking-the-pattern-across-170-regions) with 200 stratified splits per region and both directions, using the same splits for all three training designs. Scores stay fixed within each design. The two quarter groups are determined anew for each split. The animation’s last frame shows the shift in gap when the other three patients supply the training data. All differences use unrounded scores.

| Patient | Regions | Gain count | Gap within patient | Gap with other patients | Gap with other slide |
| :--- | ---: | ---: | ---: | ---: | ---: |
| VR01 | 29 | 21 | +0.267 | +0.130 | +0.022 |
| VR06 | 71 | 55 | +0.127 | +0.086 | +0.097 |
| VR23 | 4 | 2 | +0.021 | −0.022 | −0.105 |
| VR35 | 44 | 36 | +0.218 | +0.202 | +0.248 |

Gain counts use training on other strips of the same patient. The patient rows rank regions within that patient. The pooled row in the animation ranks all 148 regions together, so its gap differs from the average patient gap. Giving each patient’s gap equal weight yields +0.158 for the first design and +0.099 for the second. Dropping each patient in turn from the first design’s pooled comparison and recomputing the quarter cutoffs leaves a gap between +0.149 and +0.217.

VR23 contributes only four regions, typically one in each extreme quarter. Its within-patient gap was positive in 203 of 400 split directions. The [split table](results/verona-splits.csv) reports these counts and the pooled gap after excluding each patient from the scoring step with predictions held fixed. The 400 directions reuse cells and do not constitute independent replications. The association is exploratory. Determining a region’s color advantage already requires proximity labels. The following test replaces that advantage with features available before cell typing.

**Recompute the fits.** With NumPy installed, run `python3 tools/verona_check.py` from the repository root. The script starts from the public cell layers and reconstructs neighborhood features, fits and rankings for all three designs. It checks every regional AUC and every split summary against the guide, including the patient exclusions. Cell coordinates use 0.1 µm precision. For each region the random stream starts at 2,161,504 plus 1,000 times the numeric patient code plus the zero-based row-major grid index. The script advances past the original 999 within-block color shuffles before generating the splits.

### Ranking regions before annotation

[Screening result](https://mazy06.github.io/laminar-atlas/etude-v1.html?lang=en#blind) · [Fixed ranks](results/blind-grid.csv) · [Patient tests](results/blind-tests.csv) · [Review yields and random reference ranges](results/blind-yield.csv)

**Question.** Could a reviewer prioritize regions where Laminar color will improve the local ranking of tumor cells before the cells in a new window have been typed? This retrospective exercise withholds the test region’s labels when building the shortlist. The four Verona windows had already been chosen and their previous results were known. This is an exploratory evaluation within those windows. The region selection rule cannot be considered prospectively validated.

**Review frame.** Each 2,048 × 2,184 µm window gives 16 columns by 17 complete rows of 128 µm squares. We omit the last 8 µm strip. Every one of the 1,088 full squares receives a rank, including squares that later prove unscorable. Coordinates are in tenths of a micrometre, and bins include their lower boundary and exclude their upper boundary. A separate two-dimensional histogram in micrometres checks the full grid against the guide. The main budget selects the first 68 ranks in each window, without reallocating unused capacity across patients. The 27- and 136-square budgets are sensitivity checks. Ties at a budget boundary use row order, then column order.

**No cell types at scoring.** Only center coordinates, RNA counts and the frozen shared red, green and blue values of all cells in the square are available. The score has no access to the test patient’s tumor or fibroblast labels, proximity, scorable status, ring composition, baseline performance or observed gain. Neither absolute position nor patient identity is a model input. The first two rules do not require annotation for training either.

1. **Color spread** is the square root of the sum of population variances of the three channels scaled to [0, 1]. Higher dispersion ranks first.
2. **Density** counts all cell centers. Each square has the same area.
3. **Learned from counts** uses log(1 + cell count), the mean and standard deviation of log(1 + RNA count per cell).
4. **Learned from counts and color** adds each channel’s mean and standard deviation and two root-mean-square Euclidean RGB distances. The latter use all within-square cell pairs at distances ≤20 µm and >20 to 60 µm. Missing pair groups contribute zero. Empty squares have zero features.

**Separate training and evaluation.** The two learned rankers fit class-balanced logistic regression on scorable training squares only. They predict whether regional ΔAUC is strictly positive. Standardization uses the training set and the L2 penalty is 5, with a free intercept. No thresholds or features were optimized against the test patient. We deliberately used within-patient held-out strip outcomes as training targets. Reusing the other patients’ cross-patient outcomes could have allowed the current test patient into the underlying model fits. Neither learned score is a calibrated probability.

The primary evaluation holds out one Verona patient at a time. Its observed gain comes from the two cell-level models trained on the other three patients. This yields **112 gains from 148 scorable regions**. The 114 gains reported in the earlier section use spatial holdout instead. Every scorable square contains at least five near and five far tumor-labeled cells under the existing margin and 20 µm definition. A tie is a non-gain. Missing outcomes never count as a loss. The 1,088 candidate squares represent a search frame, with no change to the original 318-region total.

| Patient | All scorable | Gains among all | Scorable in 68 selected by spread | Selected gains | Screening AUROC |
| :--- | ---: | ---: | ---: | ---: | ---: |
| VR01 | 29 | 20 | 18 | 14 | 0.611 |
| VR06 | 71 | 56 | 24 | 19 | 0.481 |
| VR23 | 4 | 1 | 0 | 0 | 0.000 |
| VR35 | 44 | 35 | 11 | 9 | 0.651 |

**Two distinct endpoints.** Review yield counts measurable gains within the fixed budget. For the spread rule, 42 of 272 reviewed squares improve, 9 decline, 2 tie and 219 cannot be scored. Screening AUROC uses all scorable squares within a patient and compares the scores of every gain and non-gain, counting tied scores as half. This differs from the original AUC for pairs of individual tumor cells. Averaging the four AUROCs equally gives 0.436. The single VR23 gain ranks below all three non-gains. Removing VR23 gives 0.581. Weighting all four AUROCs by their numbers of comparable region pairs gives 0.537. These pairs reuse regions.

**Random benchmarks.** A random draw of 68 out of 272 squares in each patient would average 28 gains and 37 scorable squares. We also computed a post-reveal control to isolate how much came from finding scorable tissue. Within each patient, draw the same number of scorable squares the rule found, from that patient’s scorable set. For spread the expected gains are 18 × 20/29 + 24 × 56/71 + 0 × 1/4 + 11 × 35/44 = 40.093. The control is a diagnostic because eligibility itself requires labels. Both calculations convolve four hypergeometric probability distributions for uniform sampling without replacement. The 2.5th and 97.5th percentiles give 20–36 and 35–45 respectively. These ranges describe hypothetical draws from the fixed windows. They do not measure uncertainty across future patients.

| Sensitivity check for color spread | Gains found | Expected at matched counts | Mean screening AUROC |
| :--- | ---: | ---: | ---: |
| 27 squares per patient | 22 | 19.3 | 0.436 |
| 68 squares per patient | 42 | 40.1 | 0.436 |
| 136 squares per patient | 79 | 79.9 | 0.436 |
| Other slide, 68 per patient | 42 | 38.5 | 0.590 |
| RNA profiles, 68 per patient | 168 | 169.1 | 0.490 |
| Within-patient strips, 68 per patient | 43 | 40.6 | 0.542 |
| 10x reference only, 68 squares | 48 | 46.8 | 0.549 |

For the slide control, both the learned rankers and the cell-level prediction models train only on the two patients on the other slide. For the profile and strip controls the primary ranks stay frozen. The profile control changes the evaluation labels, expanding the scored set to 537 squares. The 10x reference supplied the transferred labels, so we report it separately and evaluate only the two training-free rules. In the patient tables, block checks drop one occupied 512 µm block at a time without refitting and omit checks left with just one outcome class. Each range describes sensitivity to location.

**Interpretation.** More measurable gains per visit can reflect a higher chance of finding scorable tissue. After matching that count within patients, color spread shows little separation from random review. Four preselected windows, RNA-derived endpoints and the sensitivity to VR23 limit generalization. A future study should freeze both an eligibility score and a conditional gain score, then review independent sections with blinded labels, including an audit of unselected regions.

**Recompute.** Run `python3 tools/blind.py` with NumPy, followed by `python3 tools/blind_summary.py`. The latter independently checks the region IDs, scores, ranks, budget counts and AUROCs, and computes both exact benchmarks. Run `python3 tools/blind_tour.py` to regenerate the README animation and static figures, then refresh the guide data with `python3 tools/research.py` before packaging.


### Why VR23 stands out

We separated three questions. How often do four regions yield such a weak result? Which cells and locations qualify? Does tissue composition offer a plausible explanation? We chose these analyses after seeing VR23. All results are exploratory.

#### How much can four regions change the result?

The four original regions C03, J11, K11 and M12 contain 40 near and 24 far tumor-labeled cells. With spatial training, dropping one region at a time moves the mean gain from −0.019 to +0.030. The extreme quarters typically contain only one region each.

We took every combination of four eligible regions within each other patient, without replacement or mixing patients. For each combination we computed the mean regional AUC gain and recomputed the top-minus-bottom gap on the original 200 splits in both directions. The original held-out predictions, split assignments and training sets stayed fixed. We applied both training designs to the same **1,131,137 distinct groups**.

| Patient | Four-region groups | Mean ≤ +0.006, same patient | Gap ≤ +0.021, same patient | Mean ≤ −0.019, other patients | Gap ≤ −0.022, other patients |
| :--- | ---: | ---: | ---: | ---: | ---: |
| VR01 | 23,751 | 12.6% | 17.0% | 1.9% | 15.3% |
| VR06 | 971,635 | 13.9% | 34.2% | 5.8% | 31.2% |
| VR35 | 135,751 | 2.6% | 23.6% | 0.2% | 12.2% |

Each threshold is VR23’s unrounded result in that design. Sets overlap extensively. These frequencies describe the three observed sections and cannot be read as independent trials or p-values. With only four regions the sign of the gap is unstable. The unusually low mean with training on other patients warrants a closer look at selection.

The [enumeration](results/vr23-four-regions.csv) also limits the groups to exactly 64 cells. There were 520, 3,953 and 413 such groups in VR01, VR06 and VR35. With other-patient training, 1.9%, 6.0% and 0.2% had a mean as low as VR23. Matching both 40 near and 24 far cells leaves just 4, 251 and 14 groups. Matching cell count does not match spatial arrangement, subtype or tissue composition.

#### Which cells pass the eligibility rule?

The reference transfer classified 458 of VR23’s 20,276 cells as tumor cells. After the edge margin, 421 remained. Seven squares contained at least ten such cells. One lacked five near cells and two lacked five far cells. The four others qualified. Median transcript count per cell was 132 versus 98, 139 and 48 in VR01, VR06 and VR35. A gross shortage of transcripts per cell is unlikely to explain this particular difference.

For the alternative labels we used the guide’s reconstruction of the sample-specific Xenium clusters. We matched enrichment profiles to the published profiles from [Fiorini et al., Supplementary Table 6](https://pmc.ncbi.nlm.nih.gov/articles/PMC12003172/#MOESM9). A match required a cosine score of at least 0.40 and a lead of at least 0.10 over the next profile. These are reconstructed RNA labels. The mapping does not use Laminar color, but shares RNA measurements with it. Neither method supplies an independent pathology diagnosis.

| Tumor definition | Fibroblast definition | Eligible regions in VR23 |
| :--- | :--- | ---: |
| Transferred | Transferred | 4 |
| Transferred | Profile | 1 |
| Profile | Transferred | 128 |
| Profile | Profile | 147 |

For the [crossed definitions](results/verona-eligibility.csv), fibroblast assignments take priority if a cell qualifies for both roles. We changed eligibility only and kept the 20 µm threshold, edge margin and grid unchanged. Of the 6,068 cells labeled tumor by profiles, 4,748 had a transferred ductal label. Adding only those 4,748 to the original targets while retaining the original fibroblasts produced 117 eligible regions. This sensitivity check cannot establish which cells are malignant.

#### Do the original locations recover?

Under the same profile-based fits we compared the four original locations with the 143 others. The four now contribute 152 cells instead of 64. Requiring identical tumor cells and adequate near and far counts under both outcomes leaves **zero eligible regions** in VR23. A comparison that isolates a change in outcome for the same scored cells is therefore unavailable.

| Profile training | Original 4 | Additional 143 | All 147 | Quarter gap, all 147 |
| :--- | ---: | ---: | ---: | ---: |
| Other strips | −0.030 | +0.100 | +0.096 | +0.144 |
| Other patients | +0.023 | +0.085 | +0.083 | +0.102 |

Of all 18,671,940 four-region combinations under the profile labels, 4.2% had a mean as low as the original locations with spatial training and 19.5% with other-patient training. The apparent disadvantage of those locations depends on the training design. A separate RNA marker rule gave 65 eligible regions, with mean gains of +0.126 and +0.040 respectively. These rules select different cells. The original 148-region and 318-region totals are unchanged.

[Location comparison](results/vr23-locations.csv) · [Profile-based regional results for all four patients](results/verona-profile-regions.csv)

#### Is immune composition a plausible explanation?

The [composition table](results/verona-composition.csv) shows a higher T-cell share in VR23 by both definitions. The transferred T-cell label covered 9.1% of all cells in its window versus 0.9–4.1% elsewhere. The cytotoxic T-cell profile covered 12.0% versus 2.0–5.4%. These categories differ. Compare patients within each method.

Within each patient, we sorted the profile-eligible regions by local T-cell fraction among all cells and kept ties at the quarter cutoffs. In VR23, the low and high cytotoxic T-cell quarters each contained 37 regions. The average spatial gain fell from +0.132 to +0.062. When training on the other three patients it fell from +0.145 to +0.025. The direction varied across patients.

We fitted an unweighted linear regression within each patient and training design. The response was regional gain. Predictors included T-cell fraction, log number of scored cells, near fraction, log total cell count, log of one plus the median transcript count, and grid column and row. In VR23, an additional ten percentage points of cytotoxic T-cell share corresponded to −0.014 AUC with spatial training and −0.021 with other-patient training. With the broader transferred T-cell category the adjusted differences were approximately zero (−0.0003 and −0.002). We also removed one occupied 512 µm block at a time, keeping predictions fixed. The resulting ranges describe sensitivity to location.

[Unadjusted comparisons](results/verona-t-cell-check.csv) · [Adjusted slopes and block checks](results/verona-t-cell-adjusted.csv)

[Fiorini et al.](https://www.nature.com/articles/s41586-025-08721-9) classify both VR23 and VR35 as ecDNA-negative in their spatial MYC analysis. VR35 retained a positive gap. This grouping alone does not distinguish the two windows. Four selected windows cannot separate a patient effect from tissue sampling, assay and annotation differences. A useful next test would pair blinded pathology review of discordant ductal and tumor labels with independent fibroblast and T-cell staining at the same locations.

#### Reproduce the VR23 checks

The [profile codes](results/verona-profile-codes.json) are derived from the [Verona data](https://zenodo.org/records/17177555) under CC BY 4.0 and follow the guide’s cell order in each window. T denotes a tumor profile, F a CAF profile, C cytotoxic T, M macrophage, I immune, A mast, E endothelial, D endocrine and U unassigned. No original cell identifiers are included.

Run `python3 tools/vr23_context.py` to rebuild the counts and location tables. With NumPy, `python3 tools/vr23_check.py` enumerates the four-region subsets after refitting the original regressions. Then `python3 tools/vr23_sensitivity.py` refits the profile models across 537 regions, verifies both sets of gains and split contrasts, and repeats the composition checks. The split check uses the same random streams as the preceding Verona comparison.

### What the gain means

Across the five Xenium sections, there are 5,935 near and 6,121 far tumor-labeled cells in the 318 scored regions. Within-region pairing gives 141,264 comparisons. Color corrects 28,741 rankings and introduces 12,272 errors, for a net gain of 16,469 correct rankings. This pair-weighted count gives larger regions more influence. The headline change of +0.115 is the **mean of the 318 regional AUC changes**, with each region weighted equally. An increase in AUC does not measure diagnostic accuracy. Pairs share cells, and regions share tissue context.

The Verona test using the other three patients for training improves local AUC in 112 of 148 regions. Training only on the other slide improves 109. With the original spatial split, resampling 512 µm blocks 4,000 times gives a central 95% range from +0.087 to +0.140 for the Verona mean gain. This describes spatial variability within the selected tissue. With only four Verona patients, it cannot establish a population interval for new patients.

### Why some figures have different denominators

- **Cell labels.** The main Verona analysis transfers labels from 10x using 377 shared genes. The [alternative analysis](https://mazy06.github.io/laminar-atlas/etude-v1.html?lang=en#annotations) matches sample-specific clusters to published profiles. The set of eligible cells and regions can change. Both procedures rely on RNA. Neither provides an independent per-cell reference from a pathologist.
- **Histology and protein.** The [histology](https://mazy06.github.io/laminar-atlas/etude-v1.html?lang=en#histologie) and [marker](https://mazy06.github.io/laminar-atlas/etude-v1.html?lang=en#fap) analyses use different labels and, in some cases, different specimens. Their results should be interpreted separately.
- **CosMx.** Of 163 complete fields, 80 contain at least one eligible square under the ACTA2 criterion. The 297 squares use PanCK-high centers and fibroblast-like neighbors with detectable ACTA2 RNA. This comparison has a different endpoint. Slide 6 contributes 161 squares. This edition includes baseline results and maps only for this 80-field analysis. Earlier pilot windows appear separately in the guide.

## Are similar regions associated with similar gains?

The five windows are Figure 1, the paired validations Figure 4, and the similarity map Extended Data Fig. 3. The model schematic accompanies them without a figure number, because it is illustrative rather than measured. The maps use measured cell centers. The gallery uses the spatial-strip comparison across 318 regions. In Verona, 97 of 148 regions gain in all three tests, 17 lose in all three, 19 have both signs, and 15 include a tie without a sign reversal. These are repeated measurements on the same regions.

**Two different inputs.** Prediction uses per-cell RGB coordinates and their quadratic terms. Similarity uses the full 1,024-dimensional regional representation. For each of four Verona windows, we sum the saved Laminar-b transcript-vector sums from the 8 µm bins within each 128 µm square, then L2-normalize once. The dot product of two unit vectors is the cosine. We checked each bin count and each regional total against the original exports and the transcript coordinates. The complete grid has 16 × 17 squares per window, with an 8 µm strip excluded. The matched comparison here covers the four Verona patients. The map can show all matches or restrict its three neighbors to scored squares. This filter has no effect on the analyses.

**Comparison.** Let g be the regional AUC with RGB minus the baseline AUC. Within a patient and validation design, take a scored reference square A and any two other scored squares B and C whose centers are exactly the same distance from A. Order the two by their cosine with A, with B the more similar. The contrast is |g(A) − g(C)| minus |g(A) − g(B)|. A positive value means the more similar square has a closer gain. Average over all eligible pairs at one radius, then over radii at one reference, then references within a patient and finally patients, weighting units equally at each stage. The sensitivity check drops candidates touching A by an edge or corner. VR23 has no reference with two equidistant scored candidates. VR01 has 28 usable references out of 29, VR06 has 71 and VR35 has 44.

| Training data | Gap to more similar | Gap to less similar | Mean reduction | Reduction excluding touching squares |
| --- | ---: | ---: | ---: | ---: |
| Other strips | 0.1992 | 0.2023 | +0.0031 | +0.0001 |
| Other patients | 0.1565 | 0.1677 | +0.0112 | +0.0108 |
| Other slide | 0.1462 | 0.1590 | +0.0128 | +0.0116 |

In the held-out-patient comparison the reduction was +0.0127 in VR01, −0.0022 in VR06 and +0.0232 in VR35. This measures a difference in absolute gaps, separate from the AUC gain itself. There are 3,356 matched comparisons and 3,192 after excluding touching squares.

**All pairs.** Spearman correlations between cosine and absolute gain difference are computed separately within each window, without distance matching. Negative values indicate closer gains at higher similarity. Ranks use average ties, rounding absolute AUC gaps to 12 decimal places to remove numerical noise. The 3,843 pairs reuse the same 148 regions. In the held-out-patient analysis the correlations are −0.142, +0.051, −0.771 and −0.192 for VR01, VR06, VR23 and VR35 respectively. VR23 has only six pairs.

**Across patients.** Compare every scored region in one window to every scored region in the other window on that slide. Both patients are scored by the same two regression fits trained on the opposite slide. Correlations are −0.069 for VR01 × VR23 (116 pairs) and +0.009 for VR06 × VR35 (3,124 pairs). Only two patient pairs are available. These descriptive results do not establish that local gains can be anticipated for a new patient. Region selection, shared training sets, overlapping context and variable cell counts limit interpretation. Counting pairs as independent biological replicates would be misleading.

**Reproduction.** Run `python3 tools/similarity.py` from the repository root. The script reads frozen cosines from `docs/data/comparison.bin` and checks every AUC and sample count against [the Verona scores](results/verona-regions.csv). It writes patient summaries, reference averages, the individual contrasts and the cross-patient checks into `similarity-results/`. The embedded cosine matrices suffice for the comparisons. Reconstructing them from scratch requires the original Laminar fields. [Within-patient results](results/similarity-summary.csv) · [Cross-patient results](results/similarity-cross.csv) · [Field readout](https://elihei2.github.io/laminar/docs/user_guide/field.html)


## Tissue field at different scales

**Full section and compartment.** The automatic views use the original Laminar-b states for each of the five study windows. The terms “full section” and “compartment” refer to the camera presets within the available area of about 4.47 mm² per section. At 8 µm intervals we sum the saved 1,024-dimensional transcript-vector sums in a square of side 32 µm or 16 µm, respectively. We truncate windows at the data boundary, L2-normalize once and apply the original shared color projection. We checked the shared centers against the original non-overlapping grids. The transcript counts agree exactly and the largest RGB channel difference is 1 on a scale of 0 to 255.

Color interpolation is for display only. The mask excludes 8 µm sites with no encoded RNA. Shading between cell footprints can be switched off. The footprints are measured on 10x and estimated in Verona. Hovering over the field shows the nearest sampled window’s center, count and RGB values. Select a numeric resolution to inspect the original non-overlapping grid. The overlapping windows have no role in the score table, regional predictions or statistical tests.

**Transcript coverage.** The viewer loads 128 µm tiles around the viewport at transcript magnification. Every point uses a measured position. The default filter retains the RNA used by the frozen model (QV ≥ 20, controls excluded). We checked all retained coordinates against the saved encoder inputs before serialization. “Show all detections” also includes controls and low-quality detections. The legend reports totals for the study window and the counter reports the current viewport.

| Study window | Encoded RNA | All detections |
| --- | ---: | ---: |
| 10x | 6,232,270 | 7,382,818 |
| VR01 | 3,377,861 | 3,792,223 |
| VR06 | 4,930,409 | 5,734,258 |
| VR23 | 4,237,103 | 4,811,077 |
| VR35 | 2,354,975 | 2,713,856 |
| **Total** | **21,132,618** | **24,434,232** |

The 1,440 tiles in `docs/rna-v1/` are gzip-compressed payloads in small scripts compatible with local files. Each detection has a gene index, a label index, a retention flag and two 12-bit offsets within its 8 µm bin. The maximum serialization error is 1/1024 µm per axis. This is a storage bound and says nothing about experimental precision. Field colors come from the corresponding 8 µm bin. Gray indicates missing information, with the tooltip identifying bins that have no vector.

Run `python3 tools/check_microscopy.py` to verify all five checksums, both sets of counts, the 8 µm support and the moving-window totals independently from the tiles.

## CosMx RNA coverage

Extended Data Fig. 2 describes RNA detections in a fixed population. The selection of 80 fields and 297 regions preceded the color comparison. The RNA coverage questions and the second detection threshold are exploratory. Neither changes the primary ACTA2 neighborhood rule. No partial Laminar scores enter the calculations.

### Inputs and eligibility

1. We matched the eight `cell_by_gene_counts` files to `cell_metadata` in [GSE310352](https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE310352) using slide file, field of view and segmented cell ID. We checked unique matches for 348,731 cell records and verified the same 970 RNA targets and 19 negative probes in each file.
2. Within each full field, we calculated the 75th percentiles of mean PanCK, CD3 and CD45 intensity. Eligible centers exceeded the PanCK threshold and did not exceed either immune marker threshold. We used local cell centers at 0.18 µm per pixel and excluded a 60 µm border for these centers. PanCK enrichment alone cannot establish malignancy.
3. A qualifying neighbor had PanCK, CD3 and CD45 at or below their field thresholds, at least one ACTA2 RNA detection and a fibroblast-like RNA profile. At least two of COL1A1, COL1A2, COL3A1, DCN, LUM and PDGFRA had detections. Their total had to reach three and exceed each competing sum separately. The competing sets were EPCAM/KRT8/KRT18/KRT19/KRT7, PTPRC/CD3D/CD3E/CD3G and RGS5/PECAM1. The script uses the entire field for the neighbor search.
4. We classified a center as near when the closest qualifying neighbor was within 20 µm, inclusive, using Euclidean distance. We used the original grid of 128 µm squares starting at the 60 µm margin. Each included square contained at least five near and five far centers before dropping two centers with no assigned RNA. We verified each square and both final group counts against `cosmx80.cases` in `docs/data/study.bin`. The 8,313 remaining centers comprise 2,364 near and 5,949 far cells.
5. The cell matrices and a separate aggregation of assigned molecule records from the same spatial data agreed on field counts for ACTA2, IDO1, SUCNR1 and NT5E and on regional detection counts for the three displayed targets. This checks file processing. Both sources describe the same specimens.

### Estimands and limits

For each RNA target we counted cells with at least one assigned detection and repeated the calculation with at least two. The cutoffs describe count sensitivity. Neither is a validated threshold for biological positivity.

- **Pooled rates** divide the number of cells meeting the threshold in a group by all eligible cells in that group. For IDO1 at the first threshold these are 262/2,364 and 667/5,949.
- **Regional difference** is `100 × (near fraction − far fraction)` within each square. We took the arithmetic mean across all 297 squares, retaining groups with zero detections. A slide point is the same mean over that slide’s squares. Equal slide weighting averages the eight points. The sensitivity analysis omits slide 6 and averages the remaining 136 squares. These summaries can differ in sign because the denominators vary.
- **Negative probes** give a background check. Across 19 individual probes, the median number of cells with at least one detection was 325 of 8,313 (range 253–516). At two or more detections the median was 29 (18–41). We did not subtract control counts or treat them as target-specific false-positive rates.
- **Interpretation** is descriptive. These comparisons do not adjust for RNA depth, residual differences in cell identity or within-field spatial dependence. Eight slide files need not represent eight independent patients. A detection difference is neither an AUC difference nor evidence of metabolite transfer. IDO1 itself is available to an RNA encoder, so using these same detections as a supposedly independent validation target would be circular.

[IDO1](https://pubmed.ncbi.nlm.nih.gov/33831358/) motivates the question of tryptophan-derived formate. [SUCNR1](https://www.ncbi.nlm.nih.gov/gene/56670) encodes a succinate receptor and [NT5E](https://www.ncbi.nlm.nih.gov/gene/4907) encodes CD73, involved in extracellular nucleotide metabolism. These RNAs cannot quantify succinate, formate or intracellular purine salvage. The absence of SHMT2, SIRT5 and SDHA–D from the panel leaves their expression unknown. Establishing the [SHMT2 mechanism](https://pubmed.ncbi.nlm.nih.gov/41161310/) would also require protein and metabolic measurements.

### Reproduce the counts

[Target inventory](results/cosmx-targets.csv) lists the 21 genes checked in each matrix. [Field counts](results/cosmx-fields.csv) cover the full field, neighbor profile and two selected center groups. These groups overlap. [Regional counts](results/cosmx-zones.csv) have two rows per square and use the gene name for the first cutoff and `_ge2` for the second. [Probe counts](results/cosmx-controls.csv) refer to the same 8,313 centers. Use slide, field and zone together as the regional identifier.

To verify the four tables against each other and the fixed region counts, run `python3 tools/check_cosmx.py`. The [aggregate check](tools/check_cosmx.py) uses the Python standard library and prints six rows, one per gene and threshold. The `_pp` columns are near minus far in percentage points. `no6_region_pp` gives each zone outside slide 6 equal weight.

To repeat the analysis from raw matrices, use Python 3 with NumPy, pandas and SciPy from the repository root. Place the original 16 compressed count and metadata files from GSM9294399 through GSM9294406 in one directory and preserve their filenames. The [coverage script](tools/cosmx_coverage.py) reads local files and writes aggregate CSVs without running Laminar.

```sh
python3 tools/cosmx_coverage.py /path/to/GSE310352 dist/coverage
for name in targets fields zones controls
do
  diff "results/cosmx-$name.csv" "dist/coverage/cosmx-$name.csv"
done
```

## Shiau IDO1 analysis

**Question.** Which cell types contribute IDO1 RNA in the [Shiau cohort](https://pmc.ncbi.nlm.nih.gov/articles/PMC11816915/)? The analysis uses the authors’ [PDAC-SMI and co-culture dataset, version 1](https://doi.org/10.17632/kx6b69n3cb.1) and the [Zenodo positions](https://doi.org/10.5281/zenodo.7963531) for the molecule inventory. The [aggregate tables](results/shiau/) are our own selection, grouping and statistical analysis of those data. Credit to Carina Shiau and colleagues under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The 13 tumors do not enter the counts of completed Laminar runs or the 297-region CosMx comparison.

**Population.** The released matrix contains 717,493 profiles in 309 fields. Group 16 specimens by tumor, joining the specimens of U4, U6 and T4 within each patient. Seven patients were untreated, five received chemoradiotherapy and T6 also received losartan. Count 147,226 IDO1 molecules before removing the 34,873 profiles labeled Noise or uninformative_EVEN. The 682,620 remaining cells with 20 biological labels carry 127,401 IDO1 molecules. No missing cell type is treated as a measured zero.

**Rates and sensitivity.** Sum IDO1 and divide by the sum of RNAs for the 960 shared genes within a population, then multiply by 100,000. The 19 negative probes and 30 additional targets do not enter that denominator. Summarize within-tumor ratios by their median across tumors. The activated dendritic cell contrast emerged during exploration of the 20 labels. The rate ratio remains above one in every tumor when only fields shared with malignant cells are used, weighting both rates by the activated dendritic RNA volume of each shared field. Using molecules per cell instead of RNA volume reverses the direction in U7. The probe-based and LAMP3 comparisons are exploratory checks. RNA-derived labels cannot independently confirm a phenotype.

**Why U5 matters.** U5 carries 76,598 IDO1 molecules, including 16,765 in Noise and 208 in uninformative_EVEN. Of its remaining 59,625, malignant cells account for 49,988. Applying each cell type’s average rate across other tumors containing that type to U5’s corresponding RNA volume gives 19,067 expected in total, including 14,272 in malignant cells. The malignant contribution to the difference is 88.1%. This descriptive calculation depends on the reference set. It cannot establish a cause.

**Immune context.** Use malignant-cell IDO1 as the outcome and a separate immune population for IFNG, STAT1, CXCL9 and CXCL10. Immune share uses typed nonmalignant cells as its denominator. Compare tumors with Spearman correlation. For two-sided tests permute ranks within treatment strata, center on the conditional permutation mean and keep T6 fixed. Enumerate 604,800 assignments with U5 and 86,400 without U5. Apply Holm adjustment across the five variables and two overlapping cohorts. None of the ten tests meets the adjusted 5% threshold. For within-specimen correlations, require 20 malignant and 20 immune cells per field and five eligible fields per specimen. Summarize specimen-level correlations within each tumor by the median. T6 does not qualify.

**Local comparison.** Use cell centers within the same field and an estimated 0.18 µm per local pixel. Exclude malignant centers closer than the radius to a field boundary. Require at least five malignant cells in each of the near and far groups. Average near-minus-far differences over fields within each tumor, then over tumors. The main 20 µm comparison uses 291 qualifying fields. The 10 and 30 µm checks can include different fields. The 291 fields with pre-filter measurements in the earlier inventory use a different criterion. All neighborhood, subgroup and additional sensitivity comparisons are descriptive.

**Reproduction.** Run `python3 tools/shiau.py` to regenerate the shared guide payload and paired chart from CSV files, or `python3 tools/check.py` to verify them along with the atlas. To regenerate the statistical comparisons from the original matrix, follow [the analysis instructions](tools/shiau_analysis/README.md).

## Keeping IDO1 out of Laminar

**Status.** This is a proposed test. The filtering code has been tested. There are no Shiau Laminar predictions here. Existing embeddings for other endpoints keep their original interpretation. They cannot answer the proposed question if IDO1 was visible during encoding. [Laminar’s contextual representation](https://elihei2.github.io/laminar/) can retain IDO1 information in vectors for nearby molecules.

**Input contract.** Begin with one specimen and one field of molecular coordinates. Use the actual gene symbols after reviewing panel aliases. Keep IDO1 outcomes in a separate keyed table. Do not copy their positions, counts, detection flags or pre-filter transcript totals into the predictor. Use the intersection of 960 base genes to harmonize panels and remove IDO1, leaving 959 candidate input genes before checking model vocabulary coverage. Do not replace removed points with zero-valued or unknown-gene tokens.

```python
import polars as pl
from tools.without_ido1 import from_shiau

# raw_field contains ONE field of the original Shiau transcript table.
panel = pl.read_csv("results/shiau/panel.csv")
shared = panel.filter(pl.col("class") == "Base")["gene"].to_list()
encoder_input, outcome_counts, audit = from_shiau(raw_field, common_genes=shared)
assert "IDO1" not in encoder_input["gene"].str.to_uppercase().to_list()
# Only encoder_input may be passed to model.read or model.embed.
```

The [input helper](tools/without_ido1.py) excludes negative controls in the Shiau adapter, removes every IDO1 row and returns only x, y, gene and cell_id in the encoder table. For already standardized biological transcripts use `split_field`. Each field uses local IDs. Keep sample and field identifiers in the external manifest before combining outcomes. Reconcile assigned counts with the released matrix, including true zeros, and exclude profiles outside the eligible population when scoring. The counts returned by the filter alone are insufficient to define the eligible set.

**Checks.** In the [309-field inventory](results/shiau/mask_coverage.csv), 198,954 IDO1 positions include 147,226 in retained profiles, 2,618 assigned to excluded profiles and 49,110 unassigned. The [input checks](results/shiau/filter_test.csv) use partial data from all 16 specimens, starting with the first 12 MiB of each compressed Zenodo archive and keeping complete CSV rows. The excerpts contain 10,164,470 biological RNA rows. Removing 7,898 IDO1 rows and 57,222 other nonshared targets leaves 10,099,350 inputs. These excerpts are technical checks only. Run `python3 tools/without_ido1.py` with Polars installed for a small deterministic test.

**Before any prediction.** Lock eligibility, outcome, error metric and aggregation before examining results. Avoid target-dependent cell labels, segmentation filters, annotation scores and post-selection. Require independent labels or labels recomputed without IDO1 for the primary claim. Recalculate depth, centroids derived from RNA, neighborhood summaries and every input feature from allowed information. Create new embeddings, caches and checkpoint identifiers. Audit whether the frozen encoder saw these specimens in pretraining. Holding patients out of downstream fitting alone cannot rule that out.

Fit both models with identical held-out patients and fields. Keep all specimens from each tumor together, fitting preprocessing, feature selection and model choices on training patients alone. Compare cell composition, RNA depth and technical covariates against those same features plus Laminar. Report each patient’s paired difference, the mean with equal patient weights and the sensitivity without U5. Never infer metabolic flux or protein activity from predictive performance.

### Independence of the validation cohorts

A protocol amendment dated 25 December 2026 excludes one GEO series from any validation on tissue unseen by Laminar-b. No external prediction result was used to select cohorts. The amendment changes neither the encoding, completed on 26 December 2026, nor any parameter of the principal comparison.

**What the declared corpus contains.** We read the [corpus published by Heidari and colleagues](https://huggingface.co/Elihei/laminar-b/blob/6cba762e7a061b69dbe15e4ebcbaf6cca8fc826f/corpus.csv) at the pinned revision used locally, `6cba762e`. It lists 75 public datasets, 73 distinct series identifiers and 632 sections. Of those sections, 631 come from Xenium and one from Atera whole transcriptome. No row declares CosMx as its platform. The single occurrence of the word is the title of a platform comparison, of which only the Xenium part is in the corpus.

**Consequences for each series.** Neither the Shiau data nor GSE310352 appears in that corpus. One pancreatic series does: [GSE313662](https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE313662), six sections, which is also listed in our own feasibility inventory as a candidate comparison cohort. Used as external validation, the encoder would already have seen those tissues.

| Series | Use permitted by the amendment | Condition still to be met |
| :--- | :--- | :--- |
| GSE313662 | Illustration, labelled as declared in Laminar-b pretraining | Exclusion maintained for the current weights |
| [GSE274673](https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE274673) | Feasibility check on six patients | The three cell intensities and 683 genes are missing from the tables examined. Any adapted replication needs a separate plan |
| [GSE310352](https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE310352) | Candidate for a CosMx replication documented as already explored | Check the overlap between studies, the field boundaries and the masking before any analysis |

The exclusion covers the whole of GSE313662, because the manifest describes the series without listing its individual samples. It also holds if IDO1 is removed before a fresh encoding: that removal does not erase the encoder’s earlier exposure to the tissue. Exposure demonstrates neither memorisation nor a bias of known size or direction. The excluded sections may still appear in an illustration carrying the label **“series declared in Laminar-b pretraining”**. They inform no choice of variables, thresholds or settings, and enter no aggregate estimate of external gain.

For GSE310352, our metadata reconciliation links 149 fields to nine patient identifiers, and every one of the 147 rows in the detailed table of [Lyubetskaya et al.](https://ars.els-cdn.com/content/image/1-s2.0-S2211124725015992-mmc2.xlsx) has a unique counterpart. Those same nine patients already appear in the earlier 80-field exploration. An additional field from one of them is not a new patient. That series can therefore address reproducibility in a study other than Shiau, but it cannot serve as a confirmation cohort held entirely apart from our own exploration.

**Four conditions before claiming an external validation.** Document independence against both Shiau and the corpus at the revision used, by identifiers, republications and tissue origin; a reliable key must cover every field and specimen of a donor, and counts alone do not supply one. Verify the same population and the same inputs — three cell intensities, fields before RNA filtering, molecule coordinates and cell identifiers, panel, controls and units — with no RNA marker substituted for a fluorescence channel and no unmeasured gene recorded as a zero count. Mask the target completely, removing every IDO1 molecule and its coordinates before the inputs are formed, including for depth controls, and produce new vectors if the earlier ones included the target. Freeze both predictors, their transformations and their settings before any external performance is seen, and report a refit on the external patients separately from an application without refitting.

**Limit.** This is the corpus the model’s authors declare. The check covers what they publish, not what actually entered training. No external validation cohort is qualified to date.

### What the protocol already avoids

The same review listed six documented pitfalls that the choices recorded above
already avoid. They are written here because a choice whose reason is not written
down looks arbitrary, and is the first thing dropped when the protocol is revised.
Every reference was read at abstract level through the Europe PMC API, and each
identifier below was checked against it.

**Patient leakage.** Holding out one patient at a time avoids the leakage measured
by [FViT](https://europepmc.org/article/MED/43091733): 99% of the retrieved weight
came from other sections of the queried patient, and the gain from retrieval fell
from +0.013 to −0.002 once those sections were masked.

**A misleading AUROC.** With negatives dominating, the ROC plot flatters a model;
[Saito and Rehmsmeier](https://europepmc.org/article/MED/25738806) show the
precision–recall plot is more informative. Taking the Brier score as the primary
measure sidesteps the objection rather than arguing with it.

**Imbalance hidden by rebalancing.** No resampling is applied, so the Brier score
keeps its reading as overall performance in the sense of
[Steyerberg et al.](https://europepmc.org/article/MED/20010215)

**Dilution across many genes.** A single outcome gene means there is no average
over a panel to hide behind — the gap between 50 highly expressed genes and 1,000
that the H&E literature reports cannot arise here.

**Dependence on a ligand–receptor resource.** Predicting from neighboring RNAs and
their positions, with no LR database, avoids the disagreement between methods and
resources measured by [Dimitrov et al.](https://europepmc.org/article/MED/35680885)

**Patients weighted equally.** Averaging within a patient before averaging across
patients stops a patient with many cells from carrying the result, consistent with
the blocking logic of [Roberts et al.](https://doi.org/10.1111/ecog.02881)

### Open methodological points

A review of this protocol, against the published literature on predicting
expression from spatial context, listed eight points to settle before any
prediction is made. All eight are below, followed by the choice of baseline model.
Nothing in this list has been decided. It is written so that silence is not later
mistaken for a decision.

**Overlapping neighborhoods.** Two cells less than 40 µm apart share part of their
20 µm neighborhood, so their encoder inputs are not independent. Holding out whole
patients does not address dependence *inside* a field. Any standard error,
permutation scheme or resampling that treats cells as independent will be too
narrow. Fix the unit of resampling — field or patient — before fitting.

**Truncated neighborhoods.** A cell near a field boundary has part of its 20 µm
disc outside the imaged area, so its neighborhood is smaller for a reason that is
positional, not biological. The local comparison above already excludes malignant
centers closer than the radius to a boundary; encoding every cell does not. Either
exclude edge cells from the primary claim or carry the truncated fraction as a
covariate.

**Within-section batch effects.** Intensity, density and segmentation quality
drift across a single section, and neighboring cells share that drift — the
within-section case of the four that
[SpaBEAT](https://europepmc.org/article/MED/43145473) distinguishes. It can
therefore imitate a neighborhood signal. The comparison baseline must be fitted on
the same position-dependent nuisance features, without Laminar.

**Calibration reported separately.** A per-patient Brier score is defensible but
has no published precedent in single-cell spatial prediction. Report a calibration
curve beside the score rather than folding calibration and discrimination into one
number.

**The declared baseline.** Which model exactly is the comparison point? The
per-patient base rate is the floor. Add per-gene counts and counts per distance
band: the H&E literature shows an apparently large gain resting entirely on a weak
baseline — [REGEN](https://doi.org/10.20944/preprints202611.0744.v1) reports
Pearson r of 0.158 against 0.035 for its baseline on the 50 highest-expressed
genes, and far less across a 1,000-gene panel.

**Selection made without the held-out patient.** Thresholds, the choice of
neighboring genes and hyperparameters must all be fixed on training patients
alone. REGEN measures that up to 37% of a selected gene panel changes depending on
whether the evaluated patient is excluded from the selection.

**Cell labels derived from RNA.** If a cell type enters the predictors, the
circularity of [Gao, Bien and Witten](https://europepmc.org/article/MED/38660582)
applies: testing a difference between groups
that were themselves defined by clustering inflates the type I error, and the
problem persists even across two separate, independent datasets. Sample splitting
does not remove it.

**How many patients.** The two comparable works declare themselves exploratory
with 8 and 4 patients. This cohort has 13 tumors. That number bounds what any
conclusion can claim, whatever the measured difference.

**A baseline that is not a foundation model.** Laminar's published evaluation
covers HEST-1k, Visium and Xenium — not CosMx, not pancreas, not the prediction of
a single gene. This study sits outside that evaluated domain. The baseline to beat
is BANKSY: no training, runs on CPU, its neighborhood scale is a parameter, and
Laminar's own table already includes it. Two independent benchmarks report that no
foundation model dominates.

### Candidate cohorts for replication

Nothing here is decided, downloaded or scheduled. Two public datasets were
examined on GEO; what each record states is separated below from what was read
directly out of a deposited file, and from what was not re-checked.

**[GSE277782](https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE277782) —
replication on the same platform.** CosMx SMI, PMID 40269162. The seven samples
are Pt-8 primary with two liver metastases, Pt-5 primary with two liver
metastases, and Pt-13 primary: **three patients across two slides**. The header of
the deposited expression matrix carries **1,010 targets including IDO1**, together
with IFNG, STAT1, CXCL9, CXCL10 and LAMP3 — the genes the Shiau immune-context
analysis already uses. Two `tx_file` archives are deposited, one per slide, giving
one row per molecule with global coordinates, so the 20 µm encoding applies
without rewriting the preprocessing. Its limit is structural: three patients means
three blocks under patient-level holdout, far below what the point on patient
count above requires, and the two slides add a between-slide batch on top of the
within-section one. This dataset can test whether a prediction transfers, and
whether it holds away from the primary site, which the main cohort cannot ask. It
cannot carry a primary claim.

**[GSE274673](https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE274673) —
external validation on another platform.** Xenium, PMID 41005303. Six patients,
one section each; the sample records give the treatment arms directly — patients
1, 4 and 5 treatment-naive, patients 2, 3 and 6 after chemoradiotherapy. The
deposit is a single 48 GB archive of six Xenium bundles.

**The panel was read, on 26 December 2026, without downloading a bundle.** A
`.tar.gz` is a stream, so the first 24 MB of one sample — GSM8454448, requested by
byte range — decompress far enough to reach the per-cluster differential
expression table, which names every gene the panel carries. It lists **480 genes,
no control probes, and IDO1 among them**. The five genes the Shiau immune-context
analysis uses are there too: IFNG, STAT1, CXCL9, CXCL10 and LAMP3. This also
checks the repository's own `genes_communs.csv`, which turns out to match the
deposit exactly — 479 genes beside IDO1, none missing, none in excess.

The cost that remains is the panel itself. The encoder input rests on 959 genes,
and **276 of them are in this panel** — under a third. Validation there would run
on an input nearly three quarters of which is absent, which is a far stronger test
than the main cohort can pose, and a far easier one to fail for reasons that have
nothing to do with the biology. Adapting the preprocessing to the Xenium bundle
format is the other certain cost. Neither is a flaw of the dataset. The narrowness
is what would make a success there worth more.

**[GSE320290](https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE320290) —
the closest input, and the one that cannot validate anything.** CosMx, one
sample, read on 26 December 2026 from the deposit's own per-cell and expression
tables by byte range, the same way as above. Its panel is the Human RNA 6K
Discovery: the matrix carries 6,518 targets, 343 of them control probes, leaving
**6,175 genes**. IDO1 is there, so are IFNG, STAT1, CXCL9, CXCL10 and LAMP3, and
so are CD3D, CD3E and CD8A as RNA. Against the encoder input this is a different
world from the Xenium panel: **903 of the 959 genes are present**, 94 per cent,
where GSE274673 offers 276.

Three facts rule it out as validation all the same, and they are in the sample
record, not inferred. There is **one donor**. The disease is **undifferentiated
carcinoma of the pancreas**, not the ductal adenocarcinoma this study is about.
And the tissue is **post-mortem** — the record gives an age at autopsy. One donor
cannot support a patient-level holdout at all, and autopsy tissue brings RNA
degradation that would confound any comparison of absolute levels. What it could
serve is narrower and still worth naming: a technical check that the encoding and
the prediction run end to end on a 6K panel, on tissue nobody chose for us,
before the question of validation is raised.

**A fourth lead, left open.** The Stony Brook CosMx deposit
([Zenodo 25063596](https://doi.org/10.5281/zenodo.25063596), CC BY) states in its
README four patients on two slides, the 1,000-gene Universal Cell
Characterization panel, and 339,616 cells after quality control. Its section
table was checked here: 366 fields of view, 109 on slide 1 and 257 on slide 2,
which also shows that only 109 of the 138 fields the README names for slide 1 are
assigned to a section. The protein question that was left open is now settled, and
negatively: the README enumerates the per-cell stain intensities as PanCK, CD68,
CD45, membrane and DAPI, with **no CD3 channel**. Its gene list was not read — it
lives inside Seurat objects of 207 MB and 1.8 GB, and the first 28 MB of the
smaller one hold no feature names. Four patients on the same platform, openly
licensed, is the strongest candidate on paper; it stays a candidate until that
list is read.

**Order.** If both of the first two are used they answer different questions, and the order
matters. GSE277782 costs almost nothing to try and asks the metastasis question in
addition. GSE274673 belongs after the primary prediction is fixed, not before:
choosing thresholds while looking at it is exactly the second open point above.
Together they add nine patients to the thirteen tumors here, which still leaves
the work in the range the comparable studies call exploratory.


## Run locally

Run `python3 tools/offline.py` from the repository root and open `dist/succinylation-atlas.html` in a current browser. Keep `rna-v1/` beside the HTML file. To move the guide, copy `dist/succinylation-atlas.zip` and extract it first. All five sections and both languages work offline.

To serve the guide from source, use Git and Python 3.10 or later.

```sh
git clone https://github.com/mazy06/laminar-atlas.git
cd succinylation-atlas
python3 -m http.server 8000 --bind 127.0.0.1 --directory docs
```

Open [the local guide](http://127.0.0.1:8000/). The browser loads the selected section on demand. No model download or API key is required.

## Reproducing the displayed summaries

Run these commands from the repository root in a second terminal or stop the local server with `Ctrl+C` first. The scripts use only the Python standard library.

```sh
python3 tools/check.py
python3 tools/banner.py
python3 tools/figure.py
python3 tools/study.py
python3 tools/mobile.py
python3 tools/region_tour.py
python3 tools/pair_tour.py
python3 tools/section_tour.py
python3 tools/verona_tour.py
python3 tools/vr23_tour.py
python3 tools/blind_summary.py
python3 tools/blind_tour.py
python3 tools/research.py
python3 tools/offline.py
```

- `check.py` compares each CSV row with the embedded regional counts and AUC scores. It checks both language editions, the figures and the data blocks for all ten views.
- `banner.py` generates both animated SVG banners using the 10x cell polygons, the annotation palette and the per-cell Laminar colors. The ranking results come from `results/regions.csv`.
- `figure.py` redraws the comparison across the five Xenium sections. It uses `tissue.py` to reconstruct the 10x background and position the 170 scored regions.
- `study.py` redraws the study overview and the neighboring regions. It uses the 10x cell outlines and center coordinates to verify the proximity counts in Figure 1. The timing and RNA input totals come from [the encoding summary](results/study.json).
- `mobile.py` builds four figures for narrow screens.
- `region_tour.py` animates the 10x map in both README layouts. The simulated click selects D05. Its close-up uses the measured cell outlines, Laminar colors and nearest fibroblast links from Figure 1. Readers who prefer reduced motion see the static map.
- `pair_tour.py` rebuilds both D04 and D05 animations. It verifies the two ring averages per region, the two full-model AUCs, changes in pair order and each cell’s net change.
- `section_tour.py` cross-checks the French and English Figure 3 diagnostics, reconstructs the groups and exceptions, writes the 170-row CSV and draws animated and static views. It reads the precomputed split summaries from the guide. The regional CSV alone cannot reproduce cell-level splits.
- `verona_tour.py` renders four matched tissue maps and patient comparisons from the guide, writes both Verona tables and supplies a static comparison for readers who prefer reduced motion.
- `vr23_tour.py` rebuilds the VR23 animation and the static comparison for both screen sizes.
- `blind_summary.py` checks all 1,360 candidate locations across the four Verona windows and the separate 10x reference. `blind_tour.py` renders the four Verona maps and reveals the frozen selection. Its small color previews sample the cell polygons at 4 µm resolution with six display levels per channel. All numerical scores use the original eight-bit channels.
- `research.py` rebuilds the study module’s data from the published CSV files, D04 and D05 rankings and the five cell layers. The module provides the same maps, scores and CSV downloads in English and French. Run it after updating the results and before creating a new offline edition. `check.py` compares the package with a fresh reconstruction.
- `offline.py` builds the offline guide, copies the transcript tiles and packages both in `dist/succinylation-atlas.zip`.

The website is static. The files under `docs/guide/` are UTF-8 HTML fragments with styles and scripts. The files under `docs/data/` contain gzip-compressed JSON. The loader joins the chosen language and tissue section in the browser. The offline builder packages those same inputs into one HTML file. The repository provides precomputed results. The Verona comparison can be refitted from these cell layers. Repeating the original RNA encoding requires the instrument archives and model weights.

## Sources and attribution

| Material | Origin and use |
| :--- | :--- |
| Alice Newman | The profile uses [Newman et al. on autophagy (2012)](https://pubmed.ncbi.nlm.nih.gov/23209807/), [Newman and Maddocks on one-carbon metabolism (2017)](https://pubmed.ncbi.nlm.nih.gov/28472819/) and the [2021 author contributions](https://pmc.ncbi.nlm.nih.gov/articles/PMC8189438/). Glasgow is the affiliation reported for the paper. |
| Carbon tracer illustration | Figure N1 is an original explanatory diagram based on [Figure 5 of Newman et al.](https://pmc.ncbi.nlm.nih.gov/articles/PMC8189438/#fig5). It traces a single representative carbon atom. The diagram does not encode quantities, speed or a measured distance. |
| Formate exchange | [Newman et al., *Molecular Cell* (2021)](https://pubmed.ncbi.nlm.nih.gov/33831358/). The observed route was from pancreatic cancer cells to stellate cells in experimental models. |
| Molecular mechanism | [Nengroo et al., *Molecular Cell* (2025)](https://pmc.ncbi.nlm.nih.gov/articles/PMC12616479/), [Zhang et al., *Nature Chemical Biology* (2011)](https://pmc.ncbi.nlm.nih.gov/articles/PMC3065206/) and [Du et al., *Science* (2011)](https://pmc.ncbi.nlm.nih.gov/articles/PMC3217313/). The charge diagram shows the usual side-chain states at physiological pH and omits reaction byproducts. |
| Researcher profile | Portrait of [Issam Ben-Sahra](https://www.feinberg.northwestern.edu/faculty-profiles/az/profile.html?xid=36285) credited to Northwestern University. The career entries repeat only what that faculty page states: the 2010 doctorate, postdoctoral training in genetics completed in 2016, and the current rank. The [profile](https://mazy06.github.io/laminar-atlas/etude-v1.html?lang=en#chercheur) describes the team behind the molecular study. The Laminar analysis is a separate project. |
| 10x input files | The initial maps and scores came from `laminar_pancreas_large.html`. The comparison of one and eight grid offsets came from `laminar_offsets_comparaison.png`. Both are source filenames. The [interactive guide](https://mazy06.github.io/laminar-atlas/etude-v1.html?lang=en#sources) includes the data needed to view the comparisons. |
| 10x Genomics | [Pancreatic Cancer with Xenium Human Multi-Tissue and Cancer Panel](https://www.10xgenomics.com/datasets/pancreatic-cancer-with-xenium-human-multi-tissue-and-cancer-panel-1-standard), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Derived window, cell maps, cover illustration, fluorescence summaries and regional comparisons. |
| University of Verona | Vincenzo Corbo and Diego Rosa, [Zenodo v1](https://zenodo.org/records/14051632) and [v2](https://zenodo.org/records/17177555), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Four cropped windows, transferred labels, cluster matches and scores. See [Fiorini et al., *Nature* (2025)](https://doi.org/10.1038/s41586-025-08721-9). |
| Laminar | [Laminar-b](https://huggingface.co/Elihei/laminar-b/tree/6cba762e7a061b69dbe15e4ebcbaf6cca8fc826f), [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/), and [data provenance](https://huggingface.co/datasets/Elihei/laminar-data/blob/main/SOURCES.md). The atlas displays derived colors. |
| PanNuke | Gamper et al., University of Warwick TIA Centre, [paper](https://arxiv.org/abs/2003.10778) and [dataset](https://huggingface.co/datasets/MedOtter/PanNuke/tree/8bfedc274e5df3c5afcf258e4d05a968b197e88f). Derived pancreatic nuclear contours, coordinates, annotations and related PanNuke adaptations are shared under [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/). |
| Multiplex immunofluorescence | Jonathan Nowak, data accompanying Perez et al., [Zenodo v1.0.1](https://zenodo.org/records/17969216), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Derived pretreatment fibroblast marker and spatial summaries. |
| CosMx | [GEO GSE310352](https://www.ncbi.nlm.nih.gov/geo/query/acc.cgi?acc=GSE310352) and [associated article](https://pubmed.ncbi.nlm.nih.gov/41533516/). Derived spatial RNA and marker summaries, field maps and proximity comparisons. |
| Illustrations | [Bioicons](https://bioicons.com/), including color adaptations of Servier Medical Art under [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/) and CC0 assets. The guide lists individual contributors in [Sources and credits](https://mazy06.github.io/laminar-atlas/etude-v1.html?lang=en#sources). The opening cell illustration was generated with ImageGen. |

These secondary analyses and teaching materials are independent of the original data providers. Each source retains its own terms. No blanket license is granted for the entire collection.
