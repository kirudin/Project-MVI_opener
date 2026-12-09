# AFM Quick Viewer

`AFM Quick Viewer` is a lightweight local web viewer for quickly checking AFM, PiFM, spectra, and hyperspectral datasets without turning the workflow into a full analysis suite.

Current release: `v0.9.0`

## Spectrum and sweep modes

The Spectra tab offers **Wavelength / Wavenumber**, **Time-resolved (ps)** and
**F–D / Sweep**. Headers determine the mode. Generic acquisition-time traces
without sweep metadata retain a separate Time trace (s) option when present.
F–D files with a `FvD Region` column use **Scanner-Z (nm)** or **Bias (V)** as
their horizontal axis; the Sweep axis selector keeps these units separate.
Scanner-Z is the recorded actuator coordinate, not a calibrated tip–sample gap.
Signals retain their recorded units, without conversion to force.

Sweep regions and direction reversals form separate colored traces in acquisition
order. Repeated coordinates are retained; no time-grid interpolation or averaging
merges the outward/return branches. SavGol applies within each valid segment,
with normalization and trace offset shared across one file's segments.
Window 0 or 1 displays raw signals. Heatmap and reference division are disabled
for sweeps. CSV stores file, sample index, segment, region, acquisition time,
sweep coordinate and processed signal in acquisition order, without display offset.

## Delay / TR Plans

Open the extracted acquisition folder with **Browse Folder**. Delaylim schema 2/3
`plan.json` files immediately below that folder and legacy `<scan>_plan-*.json`
files beside the measurements connect saved curves to the source image, even
after moving the data from Windows. A Plan folder can also
be opened by itself; without the source image it shows the recorded scan frame.
Legacy connections use `measurements[].saved.filename`; schemas 2/3 use
`measurements[].spectrum_file`. Absolute historical save paths are not followed.
Schema 3 uses the recorded point/repeat indices to keep repeated curves separate
regardless of acquisition order. Repeat labels appear in curves/CSV, and each
repeat has its own shape selection in Hyperspectral. Unreadable Plans are listed
under the dataset summary instead of silently disappearing.
AFM spectra use the source image's `AFMSpectrumDesc` file references when unique,
including files named simply `afmspectrum0000.txt`. Axis headers determine
optical spectrum, Time-resolved (ps), F–D / Sweep or generic Time (s),
independently of the file name.

- **Spectra:** choose a measurement set (all sets, individual files or a Plan),
  with calibrated readback markers and incomplete / sampling-shortfall labels.
  **View Plan** opens that exact set in Hyperspectral.
  Plan headers expand/collapse their curve lists and show selected/total counts.
  Each header has its own Check All / Uncheck All; collapsing keeps selection
  and plotted curves intact. Expansion is remembered per dataset/run/Plan for
  the current browser session, including across redraws and set filters.
- **Hyperspectral → Measurement → Delay / TR Plan:** select a Plan, shape and
  signal. Grid shapes show a delay slice; Line shapes show distance × delay.
  Click map markers or cells to select curves, scrub delay with the slider,
  click the curve plot to select time, and scroll the plot to zoom.
- Common time samples default to the full set's earliest-to-latest time range.
  Auto spacing follows the widest curve's median positive step, adjusted to fit
  both endpoints. Duplicate-valid means precede linear interpolation; values
  outside each curve's measured support remain empty. Unchecking a curve does
  not change the set's grid. SavGol follows Window/Poly just like Spectrum
  (default Window 2 rounds to 3; Poly 1; Window 0 or 1 disables smoothing).
  Time shift, manual step and raw samples live under **Time settings**.
  Invalid gaps and unmeasured
  grid cells stay empty. Incomplete curves are excluded until explicitly enabled.
  Color limits stay fixed across delay. Phase channels are not unwrapped.
- **Curves CSV:** `time_ps` index column and one column per selected point.
  **Slice CSV:** Y-row/X-column grid matrix with delay, coordinates, source and
  processing metadata in `#` comment lines. PNG uses the displayed processing.
- **Spectra → Time-resolved → Heatmap:** delay (ps) × selected curve index,
  using the same common grid and SavGol values as the overlay, without trace
  offsets. Missing samples stay blank. Supports X/Y normalization, Transpose,
  PNG and matrix CSV export with processing metadata. Original-sample mode
  uses overlay only; select Common grid in Time settings to enable Heatmap.

Local validation: 17 real Point/Line Plans (32 saved curves), including three
legacy Plans previously misclassified as individual files, plus a synthetic
rotated, serpentine Grid with missing and incomplete measurements. Real Grid
acquisition remains unverified. No measurement data is
included in Git or portable packages. See `docs/CODEX_HANDOVER.md` for checks.

The December 9 reference additionally validates four schema-3 Line Plans with
317 available curves, 5 distance and 6 Bias sweeps alongside delay curves, and
explicit missing-file handling. Windows frozen-server synthetic tests run in CI;
real Grid acquisition and the user's interactive Windows session remain unverified.

## Release Update Rule

When the version changes, update these files together in the same work session:

1. `README.md` (`Current release`)
2. `docs/VERSION_CHANGELOG.txt` (new version entry)
3. `viewer_static/index.html` (UI `brand-version` text)
4. `viewer_server.py` (`server_version`)
5. Windows package folder version files:
   - `windows_setup_v0.9.0/VERSION.txt`
   - `windows_setup_v0.9.0/viewer_static/index.html`
   - `windows_setup_v0.9.0/viewer_server.py`
6. macOS package folder version files:
   - `mac_setup_v0.9.0/VERSION.txt`
   - `mac_setup_v0.9.0/viewer_static/index.html`
   - `mac_setup_v0.9.0/viewer_server.py`

## Purpose

- Fast review of AFM runs inside a selected dataset folder
- Quick comparison of image channels, spectra, and hyperspectral slices
- Lightweight visual inspection before detailed analysis elsewhere

## Main Features

- Dataset folder picker (`Browse Folder`) with recent-folder memory
- Run search, favorite toggle, and favorite-first sorting
- Overview tab for AFM image channels with quick contrast controls
- Gallery Browser tab for full-folder run browsing with multi-channel previews,
  inline grouping/favorite note actions, and gallery-wide contrast controls
- Spectra tab with:
  - multi-select overlay
  - signal selection
  - normalize
  - Savitzky-Golay smoothing
  - reference normalization
  - trace offset
  - x/y axis limits
  - pinned vertical guides
  - CSV export
  - PNG copy to clipboard
- Power spectra listed separately from normal spectra
- Hyperspectral tab with:
  - slice browsing
  - clicked-pixel spectra accumulation
  - global mean spectrum
  - per-point markers on the image
  - the same core trace controls used in spectra viewing
- Separate image and spectrum colormap controls
- UI theme palette and plot background palette
- Session restore for key UI state

## Supported Data

- `*.int` image channels
- `*.txt` metadata files
- AFM spectra (`*_afmspectrum*.txt`)
- power spectra (`powerspectrum*.txt`)
- hyperspectral sweep data such as:
  - `Sweep PiFM...`
  - `Sweep PiFM Fit Peak...`
  - `Sweep Group_Laser Block...`

The viewer groups files by run prefix using the metadata filename as the primary run key. It is not limited to `PtSe####` naming.

## Run

```bash
python3 viewer_server.py
```

Open:

```text
http://127.0.0.1:8123
```

For a quick dataset scan only:

```bash
python3 viewer_server.py --scan
```

## Windows Quick Start

If you want to use this project on Windows with Python installed, use the standalone Windows package in:

- `windows_setup_v0.9.0`

Recommended steps on Windows:

1. Install Python 3
2. Copy only the `windows_setup_v0.9.0` folder to the Windows machine
3. Open `windows_setup_v0.9.0`
4. Run:

```bat
run_windows.bat
```

or:

```bat
py launch_windows.py
```

The launcher starts the local viewer server and opens the browser automatically.

`windows_setup_v0.9.0` already contains:

- `viewer_server.py`
- `viewer_static/`
- `gwyddion_sky.png`
- `empty_dataset/`

When the project version is bumped, rename this Windows package folder to match the new version and update this section in `README.md` together with `windows_setup_vX.Y.Z/VERSION.txt`.

`Browse Folder` uses the non-macOS path, so on Windows it falls back to the built-in `tkinter` folder picker.

## macOS Portable Package

If you want a standalone macOS folder that can be copied by itself, use:

- `mac_setup_v0.9.0`

Inside that folder:

- Double-click `run_mac.command`

or run:

```bash
python3 launch_mac.py
```

To build an application-style bundle (`.app`):

```bash
chmod +x build_mac_app.sh
./build_mac_app.sh
```

Then double-click `AFM Quick Viewer.app`.

The `mac_setup_v0.9.0` folder already includes:

- `viewer_server.py`
- `viewer_static/`
- `gwyddion_sky.png`
- `empty_dataset/`

Use `Browse Folder` after launch to choose the real dataset directory.

For patch/update to the latest GitHub release asset:

```bash
python3 update_mac.py
```

To publish the mac patch asset in a new release:

```bash
./build_release_zip.sh
```

## Basic Workflow

1. Launch the server.
2. Open the viewer in the browser.
3. Click `Browse Folder` to choose a dataset directory.
4. Select a run from the left navigator or use `Gallery Browser` to scan the full folder.
5. Use:
  - `Overview` for image inspection
  - `Gallery Browser` for folder-wide run browsing
  - `Spectra` for multi-trace comparison
  - `Hyperspectral` for slice browsing and clicked-pixel traces

## Gallery Browser

- Image grid is the default; choose `Detail list` to show metadata alongside previews.
- Adjust `Card size` from 180–620px to control density; sizes up to 260px use compact spacing. View and size preferences persist locally.
- Click a card or channel image to enlarge in place. Use Previous/Next or arrow keys;
  Escape closes the preview and restores focus without leaving the gallery.
- Cards show spectrum and hyperspectral counts. Runs with spectra provide a direct
  `Spectra` shortcut; image-only runs retain the `Overview` shortcut.
- Sort runs by name or measured time in either direction. Favorite-first sorting
  can be layered on top of the selected order.
- `+ Multi` adds the run for comparison.
- Note (with Edit) and Wavenumber (cm⁻¹) are always visible below the images.
- Other metadata and groups remain available under `Details & groups`.
- Cards appear immediately and previews load near the viewport with bounded concurrency.
  Auto Contrast may still scan the selected dataset when no processed previews are cached.
- Local development preview: `python3 viewer_server.py --port 8124`.

## Overview Tab

- Main image view prioritizes selected primary channels
- Hidden channels can still be opened when needed
- `Auto Contrast` uses the `0.05% / 99.5%` distribution range
- `Full Contrast` resets to the full range
- Optional topography flattening is available
- Each displayed Overview channel (including promoted hidden channels) has
  `Export PNG` and `Export CSV (full)` buttons. PNG saves the current colored
  preview and its range/processing labels. CSV exports all calibrated source
  pixels without flattening, downsampling, or contrast clipping as a 2D matrix
  (rows=Y, columns=X, zero-based pixel indices, original array order).
  Comment headers record source, channel, direction, value unit, pixel dimensions,
  scan sizes/units, layout, processing, missing-value convention and viewer version.
  In pandas, use `read_csv(path, comment='#', index_col=0)`.
  Existing export-directory settings apply.

## Spectra Tab

The Measurement selector separates Spectrum, Time-resolved (ps), and Time (s).
Kinds are detected from column headers, not filenames. DelayLim comment metadata
is retained and its VistaScanFile links curves to image runs even when the metadata
file is absent (curve-only runs open in Spectra). Valid scanner coordinates are converted from metres to scan units
before placing measurement markers; out-of-bounds locations are not clamped onto
an image edge.

Spectrum marker positions subtract the recorded scan center, rotate by negative
scan Angle, and invert Y for screen coordinates. The image itself stays unchanged.
Markers and PNG exports account for image padding inside the canvas. Curves with
missing, invalid or outside-scan coordinates remain selectable without a map marker.

`Sampling checks` shows per-file spacing, repeated-delay rows, direction changes,
invalid signals, calibration consistency and declared row-count checks. Malformed
DelayLim rows are rejected rather than silently truncated.

Time-resolved curves use stored Delay (ps) values and omit invalid signal samples.
The default common-grid view averages valid duplicate-time samples, linearly
interpolates each trace over their shared time range, and optionally applies
SavGol smoothing. The grid step can be automatic or user supplied. Original
samples remain available without interpolation. Time-zero shift displays recorded
delay minus shift, with a 0 ps guide. Plot and DataFrame-style CSV export share the
same processed time index and one column per selected curve. Unknown signal units
are left unspecified. Selections remain separated by measurement kind so seconds,
picoseconds, and wavenumber are not mixed on one plot.


- `Check All` selects normal spectra only (power spectra excluded)
- Individual selection follows click order
- `Check All` follows file order
- `Export CSV` includes:
  - signal selection
  - PiFM / power spectrum scaling
  - smoothing
  - reference normalization
  - normalize
- `Export CSV` excludes:
  - display-only trace offset
- `Copy as PNG` copies the current plot to the clipboard

## Hyperspectral Tab

- Click the image to accumulate clicked-pixel spectra
- Each clicked point is marked on the image
- Global mean spectrum is displayed below the image
- Slice slider updates both the shown slice and its vertical indicator
- Hyper plots support guide lines, pinning, export, and image contrast controls

## Keyboard Shortcuts

- `1` / `2` / `3` / `4` / `5`: switch to Overview / Gallery Browser / Multi / Spectra / Hyperspectral
- `A`: `Check All / Uncheck All` in Spectra
- `F`: `Auto Fit` for the active spectrum-style plot
- `C`: `Auto Contrast` for the current tab
- `X`: `Full Contrast` for the current tab
- `V`: toggle vertical guide

Shortcuts are disabled while an `input`, `select`, or `textarea` element is focused.

## Notes

- If frontend changes do not appear immediately, use a hard refresh:
  - macOS: `Cmd + Shift + R`
- Backend changes require restarting `viewer_server.py`
- `Copy as PNG` depends on browser clipboard image support

## Documentation For Presentation

PPT-ready usage notes are included here:

- `docs/AFM_Quick_Viewer_v0.4.0_Presentation.md`
- `docs/SCREENSHOT_CHECKLIST.md`

These files are intended for preparing slides. A native `.pptx` file is not generated in this workspace.
