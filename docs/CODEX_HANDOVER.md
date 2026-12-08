# Codex Handover (Project-MVI_opener)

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
