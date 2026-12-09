# Codex Handover (Project-MVI_opener)

## Main integration — 2026-12-09

- User confirmed the updated features work and requested merging/pushing main.
  Fast-forwarded main from `ecd2a07` to feature tip `e4bb1e4` without conflicts;
  all nine branch commits are retained. This includes Plan association/schema-3
  fixes, F–D/Sweep mode, time-resolved heatmaps and portable Windows build support.
- Application code is identical to the already verified feature branch; no new
  implementation changes during integration. Validation/package records below
  remain applicable. Their earlier "main unchanged" notes describe prior states.
- Continue new development from main. The merged temporary branch can be removed
  after confirming the remote main contains its tip.

## Time-resolved heatmap — 2026-12-09

- Enabled Spectra Heatmap for Time-resolved common-grid mode. A stale optical-only
  UI guard had disabled it. Raw time samples, generic seconds and F–D retain
  overlay-only behavior to avoid treating mismatched/reversing axes as a matrix.
- Heatmap uses the processed overlay/export bundles, excluding display offsets;
  selection order defines the trace axis. Missing/invalid samples remain NaN
  internally and blank in CSV. Transposed CSV time labels keep full precision.
  CSV records axes, common-grid spacing, time shift and processing; plot subtitle
  retains SavGol status. Y ticks now use actual cell centers/trace indices.
- Validation: new test_time_heatmap.cjs covers union grid, gaps, normalization,
  transpose precision and CSV blanks. Existing time-grid, F–D, Delay Plan and
  curve-export suites pass. Actual 160-curve Plan tested in Chrome against every
  processed matrix/CSV value; transpose/normalization, SG redraw, raw-mode/F–D
  guards and 1024px layout checked. Temporary data copy protects user state.
  Local artifacts: `/tmp/mvi-time-heatmap.png`, `/tmp/mvi-time-heatmap.csv`.
- Portable UI copies synchronized; app query 218. Feature commit `9941a28`
  pushed to `codex/plan-manifest-linking`; main unchanged. Native Windows build,
  Python source tests and frozen-server smoke tests passed:
  https://github.com/kirudin/Project-MVI_opener/actions/runs/48240792797
  Latest downloadable package:
  https://github.com/kirudin/Project-MVI_opener/actions/runs/48240792797/artifacts/16253328818
  Verified local copy: `outputs/AFMQuickViewer_Windows_v0.9.0_9941a28.zip`,
  20,032,513 bytes; SHA-256
  `793d2be06c00197ba3352cc8d2185093ffefe1c3e7211fd82be3099ba02b3133`.
  Source/assets match after line-ending normalization; both EXEs and BUILD_INFO
  checked; no user data/state bundled. Heatmap browser validation was on macOS;
  the user's interactive Windows session remains unverified.

## F–D / sweep mode — 2026-12-09

- Branch `codex/plan-manifest-linking`; v0.9.0, main unchanged. The December 9
  archive's 11 AFM files previously shown as seconds traces are actually
  ForceVsDistance acquisitions: 5 Scanner-Z (nm), 6 Bias (V). sample10001's six
  files comprise one Z and five Bias sweeps. Classification uses the FvD Region
  header; source metadata independently confirms SpectrumType=ForceVsDistance.
- Spectra now has optical, delay and F–D/Sweep modes. Generic seconds traces
  remain supported when present. Sweep-axis filtering prevents nm/V overlays;
  signals keep recorded units. No force calibration or tip–sample gap is inferred.
- Each recorded region/direction segment stays in acquisition order, including
  duplicate coordinates, invalid gaps and single-point holds. No common-grid
  interpolation/averaging is applied to sweeps. SavGol runs per finite segment;
  normalization and offsets are shared per file, preserving branch differences.
  CSV records source file, one-based sample index, segment/region, time, sweep
  coordinate and processed signal. Heatmap/reference division are disabled.
- Verification: 29 Python tests and six Node suites pass. Actual-data Chrome
  tests verify all 256 Z samples and 128 Bias samples against source, CSV row
  order/values, three primary modes, axis filtering, single-point holds, Plan
  groups and 1024px layout. Browser tests use a private temporary data copy.
  Screenshots/CSV: `/tmp/mvi-fd-*`. No raw user data is added to Git/packages.
- Canonical and portable source/assets synchronized (app query 217). Native
  Windows frozen-server smoke coverage includes synthetic Z and Bias sweeps,
  alongside optical and schema-3/legacy Plans.
- Feature committed/pushed as `95b61f8`. Native Windows build, source tests and
  actual frozen-server synthetic tests all passed:
  https://github.com/kirudin/Project-MVI_opener/actions/runs/48238674582
  Latest F–D-capable download (supersedes d4922a4):
  https://github.com/kirudin/Project-MVI_opener/actions/runs/48238674582/artifacts/16253368585
  Local Git-ignored copy: `outputs/AFMQuickViewer_Windows_v0.9.0_95b61f8.zip`,
  20,034,906 bytes; SHA-256
  `0185df3f658856d7a717e8c90a148ed014c7aeab4bfdc7cc3a5b025e426908cc`.
  Download digest, executable headers, source revision and payload/source equality
  verified (Windows line endings normalized); no user data/state in package.
  Actual measured files were tested on macOS; interactive Windows use remains
  user verification. Extract the complete new ZIP and run run_windows.bat.

## December 9 archive: actual schema-3 failure — 2026-12-09

- Fix committed/pushed as `d4922a4` on `codex/plan-manifest-linking`.
  New Windows build, source tests and schema-3 frozen-server smoke test passed:
  https://github.com/kirudin/Project-MVI_opener/actions/runs/48237108402
  Current downloadable artifact (replaces the older 555bf09 package):
  https://github.com/kirudin/Project-MVI_opener/actions/runs/48237108402/artifacts/16252089164
  Local verified copy: `outputs/AFMQuickViewer_Windows_v0.9.0_d4922a4.zip`,
  20,028,538 bytes; SHA-256
  `f976368f6b57a8c7664d82d9d6b363e75dae6006cfdb644ee290e21c91de5bef`.
  ZIP source text/assets match after Windows line-ending normalization; both
  executables are present, with no measurement files or persistent user state.
  Actual research ZIP was tested on macOS; CI uses synthetic data on Windows.
- User supplied `261209_WSe2_MoOCl2.zip` in the previously supplied Dropbox data
  directory. ZIP SHA-256: `5893f026de45c138b6d5d36acdb71deea4a7c337e229db0e9ca1f2972fed6ec3`.
  Source ZIP preserved; extraction/audit is Git-ignored under
  `test_data/audit_261209_20261209/`. Browser testing used a further temporary
  copy excluding persistent viewer state; no user favorites/logs were changed.
- Reproduced the user's failure against a4f8edd: all four manifests declare
  schema_version 3 and were rejected by the reader. Only 14 standalone curves
  appeared. This is distinct from the earlier legacy-manifest/AFM ownership
  fixes; the previously delivered 555bf09 Windows EXE does not read these Plans.
- Reader now accepts schema 3, uses point_index/repeat_index for association,
  preserves sequence_index, and keeps repeated curves separate with stable
  internal IDs and repeat-specific shape groups. No filename-number guessing.
  Both point-major and plan-major repetition are covered by synthetic tests;
  the actual ZIP has repeat count 1 for every Plan. Unsupported schemas now
  surface their errors in the dataset summary. Asset queries: app 216, Plan 213.
- Actual archive: 11 runs; four Line Plans, 317 available Plan curves; 11 AFM
  time-series curves (seconds) and 3 individual delay curves. No wavelength
  spectra or Grid Plan are present in this archive.
  Plan saved/total counts: sample10007 80/80 done; sample10009 1/160 stopped
  and 160/160 done; sample10011 76/80 acquiring. Its manifest references files
  77, 78, 79 absent from the ZIP; point 80 has not been recorded. These stay
  missing, never substituted. A stopped/incomplete curve is retained explicitly.
- `point097_repeat001.txt` belongs to sample10009's completed 160-point Plan.
  All 317 curves / 53,026 first-channel values and time samples were compared
  to TXT rows; manifest row counts and source association agree. All measured
  markers map inside their recorded image frames.
- Verification: 24 Python tests, five Node suites; Chrome on a private copy
  confirmed the four Plan groups, 160-point Line display, point 97 raw plot and
  CSV (167 rows) matching original data, four disabled missing/unmeasured points
  in the last Plan, separate AFM seconds view and visible Plan-read errors.
  Screenshots/CSV are local `/tmp/mvi-261209-*`; audit JSON is inside test_data.
- Canonical and portable source copies synchronized. Frozen Windows smoke test
  now loads a synthetic schema-3 Plan alongside a legacy Plan. Build result is
  recorded separately after completion; no measurement data is uploaded to CI.

## Windows rebuilt package — 2026-12-09

- User-authorized branch commits/push: `f99ae40` contains the association fixes,
  shortcut removal and CI build; `555bf09` fixes test process-tree cleanup.
  Branch is `codex/plan-manifest-linking`; main remains unchanged.
- Successful native Windows build and frozen-server HTTP smoke test:
  https://github.com/kirudin/Project-MVI_opener/actions/runs/48227553935
- Download artifact (expires January 8, 2027):
  https://github.com/kirudin/Project-MVI_opener/actions/runs/48227553935/artifacts/16248144824
  Source revision is `555bf09f0a836ee7ffe84db5f444082979e26061`, also recorded
  inside the bundle's BUILD_INFO.txt. Both launcher/server EXEs were rebuilt.
- Checked on Windows: source tests and actual frozen-server startup, UI assets,
  Korean/space-containing dataset path, explicit AFM ownership, legacy/current
  Plans, same-basename signal isolation. The first run passed functional checks
  but failed cleanup because PyInstaller's child kept a log handle open; the
  second run terminates its own process tree and completes all steps.
- Locally downloaded and verified ZIP SHA-256, payload/source equality, both
  PE executable headers, required assets and absence of user data/state:
  `outputs/AFMQuickViewer_Windows_v0.9.0_555bf09.zip` (Git-ignored, 20,026,865 bytes).
  SHA-256: `de8cc8c619953fa524407b17017b5258e6307670945d9ac18252a02ae92b7857`.
- Extract the entire ZIP into a fresh directory and run run_windows.bat after
  stopping old viewer processes on port 8123. The user's own Windows data and
  interactive browser/launcher flow still require their confirmation.

## Plan association correction — 2026-12-09

- Branch `codex/plan-manifest-linking`, based on main `ecd2a07`. User requested
  commit, push and Windows EXE rebuild; main merge has not been requested.
- `.github/workflows/windows-package.yml` builds both EXEs on windows-latest
  with Python 3.12 / PyInstaller 6.22.3 and publishes a 30-day portable artifact.
  `scripts/smoke_windows_package.py` exercises the frozen server over HTTP using
  synthetic mixed AFM / legacy / current Plan data and a Unicode directory.
  The build BAT supports unattended CI and an explicit Python command; ordinary
  double-click use still pauses. See the subsequent build record for execution
  results; adding the workflow alone does not establish a successful rebuild.
- Investigation corrected an earlier assumption: of sample10024's six files
  reported as individual curves, three belong to legacy Plans. The reader only
  discovered child `plan.json` (schema 2), ignoring root `<scan>_plan-*.json`
  with no schema field and `measurements[].saved.filename` references.
- `delay_plans.py` now reads both layouts, resolving paths relative to their
  manifest, retaining per-Plan labels and rejecting absolute/escaping paths.
  Old Windows `saved.path` values are never used to guess a local file. Legacy
  row counts come from `saved.row_count`. No raw measurement files were changed.
- The reference archive now yields 17 Plans / 32 saved curves (previously
  14 / 29). sample10024 has 6 Plans / 12 Plan curves + 3 individual curves.
  Earlier counts below reflect the incomplete adapter, not the entire archive.
- An additional synthetic reproduction found that a bare `afmspectrum0000.txt`
  was not attached to its image even when AFMSpectrumDesc explicitly referenced
  it. Summary now prefers a unique declared dataset-relative AFM file owner;
  VistaScanFile delay ownership and explicit Plan ownership still take precedence.
  Headers, not filenames, choose wavelength, seconds or delay curve types.
- Removed Open First Spectral Run HTML, listeners, state references and obsolete
  empty-view directions. Empty runs remain selected. app.js asset query is 215.
- Canonical backend and changed UI assets are synchronized to both portable
  source packages and app_payload copies. Source updates do not update old EXEs.
- Verification: 22 Python tests and five Node suites passed. New regressions
  cover legacy/current mixed layouts, repeat-style and duplicate basenames with
  different values, unsafe paths, and AFM wavelength/seconds alongside Plans.
  Chrome verified six separate Plan groups, legacy Plan navigation, independent
  measurement-type lists and removal of the empty-run shortcut. Browser work
  used a temporary copy of the reference data with two synthetic AFM curves.
- The user's Windows `point097_repeat001.txt` and its manifest have not been
  supplied. These are reproduced association defects; exact Windows behavior
  and any newer repeated-measurement schema remain unverified.

## v0.9.0 integration — 2026-12-09

- All Delay Plan, defaults, folding/selection and v0.9.0 version commits are
  merged into main. The merged source tree matches the validated release branch;
  earlier sections describing pending merges are historical.
- User requested main merge/push and version bump after the Plan folding commit
  `bf37657`. Release version is now 0.9.0 (UI/server/export metadata).
- Portable directories are `mac_setup_v0.9.0` and `windows_setup_v0.9.0`;
  `mac_setup_latest` points to the new macOS directory. Launchers, source/assets,
  VERSION.txt, package readmes and Windows build script were updated together.
  Older v0.8.0 references below describe historical steps.
- Upstream main was fetched before integration; it contained the symlink-history
  merge `da84994`, whose tree matches the previous `8ca81ed` base. Preserve that
  history in the main merge rather than resetting the branch.
- No measurement files are included. Windows EXE binaries, real Grid instrument
  verification and GitHub release assets are outside this source/package update.
- Release checks: 19 Python tests, five Node suites, JS syntax and diff checks
  passed. Both renamed portable payloads were started independently on macOS;
  HTTP server/UI report 0.9.0 and the Delay Plan asset loads. This does not verify
  Windows execution. Source/assets match canonical files and the latest symlink
  resolves to the new macOS payload.

## Plan list folding and selection — 2026-12-09

- Based on pushed `31521e4`, on `codex/delay-plan-hyperspectral`; these UI changes
  are included in the user-requested branch commit/push. Main remains unmerged.
- Spectra Plan groups use native details/summary with selected/total counts and
  a per-Plan Check All / Uncheck All button. The button works while collapsed,
  affects only its Plan, and does not toggle expansion. Collapse leaves selected
  spectra, plot, markers and export unchanged. Open/closed state is held in memory
  by dataset + run + manifest path, and survives redraws and set filtering.
- Default expansion shows groups with selected curves (or the explicitly chosen
  set). Empty Plans remain visible with disabled selection buttons, including
  runs with no saved spectra. Regular non-Plan spectra retain the previous list.
- Checked in Chrome with the actual reference data: 3-Plan selection isolation,
  keyboard expand/collapse, selected counts, expansion across redraw, and a
  7-Plan run containing 3 empty Plans. JS syntax / diff checks passed. Portable
  frontend copies synchronized. Screenshot `/tmp/mvi-plan-folders.png` is local.

## Delay defaults and set navigation — 2026-12-09 (follow-up)

- Previous implementation is committed and pushed as `a6fbab9` on
  `codex/delay-plan-hyperspectral`. This follow-up is recorded on the same
  branch for the user-requested commit/push. Main remains unmerged.
- Removed separate Apply SavGol switches from Spectra and Delay Plan views.
  Both use Window/Poly (default 2/1, effective window 3; 0/1 turns smoothing off).
  Advanced time shift / sample mode / manual step / diagnostics are collapsed.
- `alignTimeBundles` now spans the union (minimum start, maximum end), with
  explicit NaN guards outside each measured range. Auto step uses the widest
  curve's median positive spacing and fits both union endpoints exactly. No
  extrapolation, zero-fill, or smoothing across invalid gaps. Manual step stays
  literal and may end just below the maximum time. Million-value grid cap remains.
- Spectra passes all curves in the chosen set as axis references, so checkbox
  changes preserve the grid. Delay Plans use all eligible Plan curves as axis
  references, including when viewing one shape. Plot/CSV share processed arrays.
- Spectra's Measurement set selector lists all Plans (including failed/empty
  ones), saved/total and status; individual files remain separate. View Plan and
  Compare in Spectra preserve set identity. Plan point numbers now remain stable
  on image markers and PNG after deselection. Curve CSV labels identify Plan +
  point to distinguish duplicate filenames across Plans. Set preference is local
  to the active run view; it is not a durable saved workspace setting.
- Real archive contains 14 Plans: sample10024=3, sample10026=7, sample10027=1,
  sample10030=1, sample10032=2; 9 done, 4 error, 1 stopped; 29 saved curves.
- Validation: five Node suites; two Chrome workflows (existing Plan/Grid export
  flow and new `tests/delay_defaults.browser.cjs`). Tests cover -10..20 plus
  -50..300 ps => -50..300 union with missing tails, disjoint supports, fixed set
  axes after deselection, default smoothing/no extra checkbox, marker numbers,
  Plan navigation and 1440/1024 layout. Backend unchanged in this follow-up.
- Frontend/cache tags and both portable source trees synchronized. Current
  local preview remains port 8128 (actual data), 8129 (synthetic Grid).
  Screenshots: `/tmp/delay-spectra-defaults.png`, `/tmp/afm-delay-browser/`.

## Delay Plans — 2026-12-09 (local development)

- Branch `codex/delay-plan-hyperspectral`, created from the working tree of
  `codex/spectrum-marker-coordinates`. Earlier uncommitted marker fixes are
  preserved here and included in the branch commit requested by the user.
  Main merge, push and release/version changes remain pending.
- `delay_plans.py` adapts schema 2 `plan.json`: `measurements[index]` and relative
  `spectrum_file` are authoritative; stored absolute Windows paths are provenance
  only. Source basename comes from `scan_file` / `source`. Discovery covers the
  opened directory and immediate child Plan directories. Malformed manifests
  report `plan_issues` without discarding other runs. Missing files and incomplete
  measurements stay represented. Manifest mtime invalidates summary cache.
- `GET /api/delay-plan?path=<relative plan.json>` returns geometry, shape groups,
  every planned point, status/readback/target, and parsed saved curve payloads.
  Path escapes and duplicate file/index mappings are rejected/reported. Summary
  exposes `run.delay_plans`, includes their saved curves in `spectra`, and counts
  Grid shapes in `hyperspectral_count`; optical `.int` records are unchanged.
- Marker position uses calibrated Plan XY readback in um, center subtraction,
  inverse scan rotation and screen-Y inversion. Target positions remain separate.
  Grid cells use the validated shape's image coordinates, undo serpentine ordering
  and handle reversed corners. Disagreeing shapes/targets disable grid mapping
  while retaining available individual curves.
- `viewer_static/delay_plan.js` provides the Delay/TR workspace inside
  Hyperspectral. It uses the existing `alignTimeBundles` and segmented SavGol
  helpers. Selected curves, grid cells, line heatmap and CSV share processed data.
  Incomplete curves default off; no spatial interpolation or extrapolation.
  Time intervals intersect over usable curves in the chosen shape (not only the
  checked subset); changing shape can change the common time grid. Original TXT
  samples remain intact and available through Spectra. Phase values are processed
  numerically as recorded, without phase unwrapping or assumed angle units.
- Curves CSV has `time_ps` plus selected point columns; Grid slice CSV has Y rows
  and X columns. Comment headers preserve paths, target/readback coordinates,
  shape/grid indices, acquisition status, geometry and effective processing.
  Missing values export as empty cells. PNG preserves canvas aspect ratios.
- Negative delaySign is inferred only for the existing position-to-delay
  diagnostic when the TXT header lacks a sign. Recorded Delay is never rewritten.
- Local private fixtures: `test_data/261207_WSe2_MoOCl2_angle_2` (copied from the
  user ZIP), 32 image runs, 14 Plans, 29 saved Plan curves; no real Grid in this
  archive. Synthetic Grid fixture is `test_data/delay_grid_synthetic`, generated
  by `tests/test_delay_plans.py:write_fixture`. All `test_data/` is Git-ignored.
- Validation: 19 Python tests (including old PiFM/hyperspectral/export/marker
  regressions); five Node suites; Chrome browser checks at 1440/1024 widths for
  synthetic Grid and actual Line, channel selection retained on resize, curve
  selection, missing cells, delay slider, smoothing, CSV downloads reread and PNG.
  Windows runtime and a real Grid acquisition remain unverified. ROI averaging,
  grid line extraction, phase unwrap, and arbitrary nested folder search are not
  part of this first implementation. UI Plan preferences are in-memory only.
- Both v0.8.0 portable trees include synchronized backend, `delay_plans.py`,
  frontend and `delay_plan.js`; compiled executables were not rebuilt.
- Preview servers: 8128 = actual example, 8129 = synthetic Grid. Browser artifacts
  are local under `/tmp/afm-delay-browser` (not distributed).

Validation commands from the project root:

```sh
python3 -m unittest discover -s tests -p 'test_*.py' -v
node tests/test_delay_plan_view.cjs
node tests/test_time_grid.cjs
node tests/test_curve_export.cjs
node tests/test_marker_geometry.cjs
node tests/test_overview_export.cjs
```

Browser check: install Playwright in a temporary tools folder, generate the
synthetic fixture with `write_fixture(Path('test_data/delay_grid_synthetic'))`,
and run the viewer against it on port 8129. Run `tests/delay_plan.browser.cjs`
with `PLAYWRIGHT_MODULE` pointing to that Playwright installation; optionally
set `CHROME_PATH` to an installed Chrome and `AFM_TEST_REAL_URL` to port 8128.
`AFM_TEST_URL` and `AFM_TEST_OUTPUT` override synthetic URL and artifact folder.
Start a dataset-specific viewer with:

```sh
python3 -c 'from pathlib import Path; import viewer_server as v; v.set_data_dir(Path("test_data/delay_grid_synthetic").resolve()); v.main()' --port 8129
```

## Marker correction — 2026-12-08 (local branch)

- Branch `codex/spectrum-marker-coordinates`; no commit/merge/push yet.
- Actual `test_data/260318_PtSe2_hBN` audit: at Angle=328 degrees, 583
  adjacent GridX pairs agree with the recorded direction within 2e-11 degrees.
  Subtracting xCenter/yCenter and rotating by -Angle places 599/600 recorded
  positions inside the scan; +Angle gives 103/600, omitting center gives 0/600.
  This supports keeping the existing inverse rotation and center subtraction;
  it is not independent physical registration of each point to an image feature.
- Fixed the actual display defect: marker overlays now cover the fitted image
  rectangle, excluding canvas padding. Images are neither rotated nor flipped.
  PNG exports use the same rectangle and the active measurement kind.
- Missing/nonfinite coordinates are no longer treated as (0,0). Outside-scan
  positions are no longer clamped to an edge. Spectra remain available; the map
  reports how many curves have no mapped position. Raw measurements are unchanged.
- Canonical frontend/backend synchronized to both v0.8.0 package trees.
- Verification: 11 Python tests passed, including actual rotated grids; JS
  geometry tests cover wide/tall images, scale and the actual PNG export function.
  HTTP summary for the 328-degree run PtSe2_hBN0013 returns 82 valid markers.
  Browser interaction and Windows runtime were not tested (browser tool unavailable).
  Local test server: http://127.0.0.1:8127/ using the PtSe2 fixture folder.

## Latest integration — 2026-12-08

- Overview export commit `744b3f0`, based on released v0.8.0, merged into `main`
  by fast-forward on 2026-11-25.
- Overview channel cards now export displayed PNGs and full-resolution calibrated
  CSV data. CSV is a Y-row/X-column matrix with zero-based pixel indices, comment
  metadata for scan size/units and processing, and no flattening/contrast.
  `GET /api/int-preview?full=1` returns all source pixels.
- Canonical frontend/backend changes synchronized into both v0.8.0 packages.
- Validation: 9 Python tests passed; CSV JS test writes and rereads a rectangular
  synthetic grid. Browser exported a 150×25 test-data image: PNG inspected and CSV
  checked for 3,750 samples. Windows execution remains unverified.
- Overview export implementation, package copies, documentation and tests are
  included in the feature commit. On 2026-12-08, the remaining `mac_setup_latest`
  link update to `mac_setup_v0.8.0` was included at the user's request. Verified
  that the linked launcher, backend and frontend entry files exist.
  Version remains v0.8.0; no release tag was moved.
- Earlier baseline sections below are historical.

## Current Baseline

- Project: `AFM Quick Viewer`
- Current product version in UI: `v0.4.0`
- Frontend cache tag: `v=60`
- GitHub remote (origin): `https://github.com/kirudin/Project-MVI_opener.git`
- Branch tracking: `main -> origin/main`
- Main entry:
  - `/Users/hwijewoo/Desktop/Project-MVI_opener/viewer_server.py`
  - `/Users/hwijewoo/Desktop/Project-MVI_opener/viewer_static/index.html`
  - `/Users/hwijewoo/Desktop/Project-MVI_opener/viewer_static/app.js`
  - `/Users/hwijewoo/Desktop/Project-MVI_opener/viewer_static/styles.css`

## Immediate Run

```bash
cd /Users/hwijewoo/Desktop/Project-MVI_opener
python3 viewer_server.py
```

Open:

```text
http://127.0.0.1:8123
```

If frontend changes are not visible:

- hard refresh: `Cmd + Shift + R`

## User-Important Behavior (Do Not Regress)

- Favorite star toggles on run list
- Favorite star color must appear gold
- Favorite sort button works
- Spectra processing order:
  - `Reference division -> SavGol -> Normalize`
- SavGol controls are shown as one-line two-field input (`Window`, `Poly`)
- Spectra with no data should not auto-switch run unexpectedly
- Hyper clicked-point workflow and marker display should remain stable

## Known Packaging Setup

- Windows setup folder (standalone):
  - `/Users/hwijewoo/Desktop/Project-MVI_opener/windows_setup_v0.5.0`
- Build script for Windows exe:
  - `/Users/hwijewoo/Desktop/Project-MVI_opener/windows_setup_v0.5.0/build_exe.bat`
- Runtime starter:
  - `/Users/hwijewoo/Desktop/Project-MVI_opener/windows_setup_v0.5.0/run_windows.bat`

## Docs to Read First

- Environment setup:
  - `/Users/hwijewoo/Desktop/Project-MVI_opener/docs/CODEX_ENV_SETUP_MAC.md`
- Main usage:
  - `/Users/hwijewoo/Desktop/Project-MVI_opener/README.md`
- Presentation draft:
  - `/Users/hwijewoo/Desktop/Project-MVI_opener/docs/AFM_Quick_Viewer_v0.4.0_Presentation.md`

## Recommended First Checks in New Session

1. Confirm server boots (`python3 viewer_server.py`)
2. Confirm run list favorite toggling and persistence
3. Confirm Spectra order and controls
4. Confirm Hyperspectral click-to-trace behavior
5. If editing frontend, bump asset query version in `index.html`

## Backup Policy

Before large edits:

- create snapshot under:
  - `/Users/hwijewoo/Desktop/Project-MVI_opener/backup_versions/<label_timestamp>/`

Use this naming pattern:

- `v0.4.0-<topic>_<YYYYMMDD_HHMMSS>`
