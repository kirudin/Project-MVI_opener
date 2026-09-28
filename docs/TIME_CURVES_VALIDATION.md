# Spectra / time curves integration — v0.8.0

Release verification completed on 2026-09-28 before merging to `main`.

## Actual local datasets

- test_data/260318_PtSe2_hBN: 63 runs, 1,212 spectrum files (including power spectra).
  All parsed headers, rows, preferred signals and series values compared equal to
  the pre-change parser. Browser checked PtSe2_hBN0013: PiF (V), Wavenumber (1/cm),
  three-curve overlay and existing marker map.
- test_data/20260923_WSe2_MoOCl2_UF: 76 DelayLim curves and 3 seconds-based traces.
  All 79 curve tables parsed. Browser checked WSe2_810_6140013: three curves,
  Delay (ps), GenLockin R/Theta/LIA3 R selector, time-zero shift, and image markers.
  WSe2_800_6080024 exercises ps/s switching in the same run.
- test_data/250327-PtSe2: 36 hyperspectral files. First slice and pixel (0,0)
  spectrum matched the pre-change implementation for every file; run summaries
  also matched.

## Checks

- python3 -m unittest discover -s tests -v: 8 passed.
- node tests/test_curve_export.cjs and node tests/test_time_grid.cjs: passed.
- node --check viewer_static/app.js and git diff --check passed.
- Browser inspected both actual datasets; no warning/error console entries in
  checked sessions. Time-zero control changed displayed shift to 6 ps and was
  restored to 0 ps. Per-kind signal selection restored on returning to a run.

Local data and activity files are not release assets. test_data is gitignored.
Tests using research data/baseline backup skip when those local fixtures are absent.

## Limits

Time curves support overlay, normalization, display offset, guides, axis limits,
existing PNG export, and time-indexed CSV export. Delay curves support a shared
linear interpolation grid and optional SavGol; the Original samples mode keeps
the unprocessed observations available. Reference remains disabled, and all time
curves disable Heatmap. Signal units absent from DelayLim headers remain unspecified.
There is no lifetime fitting.
Mode-specific view settings live in page memory, not a new persistent schema.
Windows portable source synchronized; Windows execution is not verified.
PNG download and lifetime/physical signal interpretation were not independently tested.

Preview servers: localhost:8125 (WSe2), localhost:8126 (PtSe2).
Launch any instance with python3 viewer_server.py --port <port>, then Browse Folder.

## Delay import audit and hardening

76 DelayLim files audited: all nonuniform; 18 files contain repeated delays
(25 extra observations); 10 files contain direction reversals. No Position-to-Delay
conversion mismatches (tolerance 1e-6 ps) or Actual data points mismatches.
The local per-file audit is test_data/delay_sampling_audit.json (gitignored).

Example WSe2_810_6140013_delaylim_spectrum0003.txt: 249 samples, 247 distinct delays;
nonzero absolute steps min/median/max 0.313333/0.746667/0.793333 ps. Data rows
247–249 have the same -17.9333333333 ps and 47498 um position but different signals.
The duplicate observations are present in the input file, not created by parsing.
Hardware/acquisition cause is unconfirmed; no acquisition code was supplied.

The parser now rejects malformed DelayLim rows and non-finite delay/position with
row context instead of silently dropping data/truncating all columns. Non-finite
signals are represented as JSON null plus invalid masks. The loader attaches
sampling diagnostics without modifying observation order, delays or signal values.
The Spectra tab exposes Sampling checks with duplicate row groups, sign reversals,
nonzero step statistics, invalid signal counts, calibration and row-count checks.
Exact equal delay values count as duplicates; spacing uniformity allows floating
roundoff max(1e-8 ps, median step * 1e-6). Import never changes the source samples;
duplicate averaging and interpolation occur only in the selected common-grid view.

Validation after hardening: 8 Python tests passed in 8.806s; CSV regression test,
JavaScript syntax and diff checks passed. Browser expanded the report for all three
WSe2_810_6140013 curves and confirmed the known duplicate rows/calibration results.

Curve-only grouping fix: missing VistaScan metadata no longer prevents header-based
Run grouping. WSe2_800_6080000 contains both delay curves and opens Spectra directly
from the run list or gallery. No fabricated image position is generated.

## Time-indexed CSV

Time curves export one `time (ps)` (or `time (s)`) index column and one column
per selected curve, using the selected signal. Common-grid mode exports the same
interpolated and optionally smoothed values shown on screen. Original mode sorts
and outer-aligns exact times; repeated observations remain separate index rows.
Read with `pandas.read_csv(path, index_col=0)`.

## Common delay grid and SavGol

Time-resolved display defaults to a shared uniform grid over the selected curves'
intersection. Auto step is the largest per-curve median positive unique-time gap.
Users may specify a positive step or select Original samples. Duplicate times
are averaged over valid values before linear interpolation. Invalid-only times
remain gaps, and extrapolation is excluded. SavGol is opt-in after interpolation;
contiguous valid segments shorter than its window remain unchanged. Normalization
follows smoothing. CSV uses the same processed values, without visual trace offsets.
`node tests/test_time_grid.cjs` covers alignment, duplicate averaging, gaps and
segmented smoothing; `node tests/test_curve_export.cjs` covers CSV layout.
