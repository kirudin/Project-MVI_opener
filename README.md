# AFM Quick Viewer

`AFM Quick Viewer` is a lightweight local web viewer for quickly checking AFM, PiFM, spectra, and hyperspectral datasets without turning the workflow into a full analysis suite.

Current release: `v0.7.0`

## Release Update Rule

When the version changes, update these files together in the same work session:

1. `README.md` (`Current release`)
2. `docs/VERSION_CHANGELOG.txt` (new version entry)
3. `viewer_static/index.html` (UI `brand-version` text)
4. `viewer_server.py` (`server_version`)
5. Windows package folder version files:
   - `/Users/hwijewoo/Desktop/Project-MVI_opener/windows_setup_v0.7.0/VERSION.txt`
   - `/Users/hwijewoo/Desktop/Project-MVI_opener/windows_setup_v0.7.0/viewer_static/index.html`
   - `/Users/hwijewoo/Desktop/Project-MVI_opener/windows_setup_v0.7.0/viewer_server.py`
6. macOS package folder version files:
   - `/Users/hwijewoo/Desktop/Project-MVI_opener/mac_setup_v0.7.0/VERSION.txt`
   - `/Users/hwijewoo/Desktop/Project-MVI_opener/mac_setup_v0.7.0/viewer_static/index.html`
   - `/Users/hwijewoo/Desktop/Project-MVI_opener/mac_setup_v0.7.0/viewer_server.py`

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

- `/Users/hwijewoo/Desktop/Project-MVI_opener/windows_setup_v0.7.0`

Recommended steps on Windows:

1. Install Python 3
2. Copy only the `windows_setup_v0.7.0` folder to the Windows machine
3. Open `windows_setup_v0.7.0`
4. Run:

```bat
run_windows.bat
```

or:

```bat
py launch_windows.py
```

The launcher starts the local viewer server and opens the browser automatically.

`windows_setup_v0.7.0` already contains:

- `viewer_server.py`
- `viewer_static/`
- `gwyddion_sky.png`
- `empty_dataset/`

When the project version is bumped, rename this Windows package folder to match the new version and update this section in `README.md` together with `windows_setup_vX.Y.Z/VERSION.txt`.

`Browse Folder` uses the non-macOS path, so on Windows it falls back to the built-in `tkinter` folder picker.

## macOS Portable Package

If you want a standalone macOS folder that can be copied by itself, use:

- `/Users/hwijewoo/Desktop/Project-MVI_opener/mac_setup_v0.7.0`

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

The `mac_setup_v0.7.0` folder already includes:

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

## Overview Tab

- Main image view prioritizes selected primary channels
- Hidden channels can still be opened when needed
- `Auto Contrast` uses the `0.05% / 99.5%` distribution range
- `Full Contrast` resets to the full range
- Optional topography flattening is available

## Spectra Tab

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

- `/Users/hwijewoo/Desktop/Project-MVI_opener/docs/AFM_Quick_Viewer_v0.4.0_Presentation.md`
- `/Users/hwijewoo/Desktop/Project-MVI_opener/docs/SCREENSHOT_CHECKLIST.md`

These files are intended for preparing slides. A native `.pptx` file is not generated in this workspace.
