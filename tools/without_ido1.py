"""Exclude IDO1 before Laminar reads a single field. Does not run a model or write data."""
from __future__ import annotations

import polars as pl


def split_field(field: pl.DataFrame, *, common_genes=None, aliases=()):
    """One FOV, one sample, biological targets only. x and y must be in micrometers.

    Supply a reviewed set of additional symbols if a panel uses any aliases.
    Returns (encoder input, outcome counts, audit). Only the first item goes to Laminar.
    The second uses local cell IDs. Add sample and field identifiers before pooling.
    """
    required = ['x', 'y', 'gene', 'cell_id']
    if any(field[k].n_unique() != 1 for k in ('sample_id', 'fov', 'slide') if k in field.columns):
        raise ValueError('Pass exactly one sample and one field per call')
    t = field.select(required).with_columns(pl.col('gene', 'cell_id').cast(pl.String))
    if not t.height or any(t.null_count().row(0)):
        raise ValueError('Empty field or missing values')
    if not all(t[k].is_finite().all() for k in ('x', 'y')):
        raise ValueError('Invalid coordinates')
    t = t.with_columns(pl.col('gene').str.strip_chars())
    marker = pl.col('gene').str.to_uppercase()
    if t.filter((marker == '') | marker.str.starts_with('NEGPRB')).height:
        raise ValueError('Remove negative controls and resolve unknown targets first')
    excluded = {'IDO1', *[a.strip().upper() for a in aliases]}
    # Drop every target position, even on unassigned and subsequently excluded cells.
    hide = marker.is_in(sorted(excluded))
    with_target = t.filter(hide)
    keep = t.filter(~hide)
    if keep.height + with_target.height != t.height:
        raise ValueError('Input and output sizes do not reconcile')
    if common_genes is not None:
        panel = sorted({str(g).strip().upper() for g in common_genes} - excluded)
        keep = keep.filter(marker.is_in(panel))
    if not keep.height or keep.filter(hide).height:
        raise ValueError('Invalid masked field')
    # The outcome table has no molecule positions and no total counts. Retain true
    # zeros by left joining it to independently eligible cells at evaluation time.
    assigned = ~pl.col('cell_id').str.to_uppercase().is_in(['UNASSIGNED', '0', ''])
    measured = with_target.filter(assigned).group_by('cell_id').len(name='IDO1')
    report = dict(input_rna=t.height, removed_ido1=with_target.height,
                  unassigned_ido1=with_target.filter(~assigned).height,
                  other_panel_exclusions=t.height-with_target.height-keep.height,
                  encoder_rows=keep.height)
    return keep, measured, report


def from_shiau(raw: pl.DataFrame, *, common_genes=None):
    """Adapt one Shiau Zenodo FOV. Convert local pixels using the study assumption."""
    if raw['fov'].n_unique() != 1 or ('sample_id' in raw.columns and raw['sample_id'].n_unique() != 1):
        raise ValueError('Do not pool fields or specimens')
    if raw['target'].null_count() or raw['cell_ID'].null_count():
        raise ValueError('Missing target or cell ID')
    field = raw.filter(~pl.col('target').str.strip_chars().str.to_uppercase().str.starts_with('NEGPRB')).select(
        (pl.col('x_local_px') * .18).alias('x'), (pl.col('y_local_px') * .18).alias('y'),
        pl.col('target').alias('gene'),
        pl.when(pl.col('cell_ID') == 0).then(pl.lit('UNASSIGNED'))
          .otherwise(pl.col('cell_ID').cast(pl.String)).alias('cell_id'))
    return split_field(field, common_genes=common_genes)


if __name__ == '__main__':
    test = pl.DataFrame({'x': [1., 2., 3., 4., 5.], 'y': [1., 1., 1., 1., 1.],
                         'cell_id': ['1', 'UNASSIGNED', '1', '2', '3'],
                         'gene': ['IDO1', ' ido1 ', 'STAT1', 'IDO2', 'CXCL9']})
    a, y, info = split_field(test)
    assert a['gene'].to_list() == ['STAT1', 'IDO2', 'CXCL9']
    assert y.rows() == [('1', 1)] and info['unassigned_ido1'] == 1
    assert split_field(test, common_genes=['STAT1', 'IDO1'])[0]['gene'].to_list() == ['STAT1']
    assert split_field(a)[0].equals(a)
    print('IDO1 exclusion and panel selection passed. No encoding performed.')
