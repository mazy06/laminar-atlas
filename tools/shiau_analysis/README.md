# Reproduce the Shiau IDO1 analysis

Use the [Shiau et al. 2024 data](https://doi.org/10.17632/kx6b69n3cb.1) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The [methods](../../METHODS.md#shiau-ido1-analysis) describe the derived aggregates and the distinction between the matrix and raw transcript locations. No Laminar inference runs here.

From the repository root, use a Python 3.12 environment with the packages listed in [requirements.txt](requirements.txt). Create a separate working directory and place the original `SMI/raw_meta_data_final.h5ad` there. If you have not downloaded it, `extract.py` below attempts a range read of the public Mendeley v1 archive with curl. It checks SHA-256 before use. Keep Python assertions enabled.

```sh
mkdir -p dist/shiau
cd dist/shiau
scripts=../../tools/shiau_analysis
python3 "$scripts/extract.py"
python3 "$scripts/annotations.py"
python3 "$scripts/inputs.py" .
for step in summaries context local sensitivity attribution stability checks
do
  python3 "$scripts/$step.py" || exit 1
done
```

Compare the generated tables against [results/shiau](../../results/shiau/) by column name and key, allowing floating point rounding. The scripts also generate additional subgroup tables that are not needed for the guide. The panel and raw field inventory are separate inputs. To check the latter, use the [Zenodo transcript tables](https://doi.org/10.5281/zenodo.7963531) for the sample and FOV keys in `mask_coverage.csv`. Count every IDO1 detection, including cell ID zero. A nonzero ID is matched only if the same sample, field and cell appear in the released matrix. The filter test rows use the first 12 MiB of each compressed archive, keeping only complete rows from the CSV member. These excerpts are not biological samples.

From the repository root, `python3 tools/shiau.py` rebuilds the guide data and README figure from the checked-in aggregates. `python3 tools/without_ido1.py` tests separation of molecular inputs and outcomes without loading the encoder.
