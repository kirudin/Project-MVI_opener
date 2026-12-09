# AFM Quick Viewer Windows Setup

This folder is the Windows portable package source for `AFM Quick Viewer`.

## Windows Package Version

- Current: `v0.9.0`
- Source of truth: `VERSION.txt` in this folder

## Package Layout

```text
AFMQuickViewer.exe
AFMQuickViewerServer.exe
app_payload/
  viewer_server.py
  viewer_static/
  gwyddion_sky.png
  empty_dataset/
```

`AFMQuickViewer.exe` is the launcher. `AFMQuickViewerServer.exe` runs the local server. `app_payload/` contains the files that are expected to change during patches.

## Option 1: Run With Python

If Python 3 is installed on Windows:

1. Double-click `run_windows.bat`
2. The launcher starts `app_payload/viewer_server.py`
3. The browser opens automatically
4. Use `Browse Folder` to choose the real dataset directory

## Option 2: Build Portable EXE Package

Prebuilt branch packages are available from successful **Windows portable
package** runs in the repository's GitHub Actions tab. Download the artifact,
extract the whole ZIP into a new folder, and run `run_windows.bat`. Keep both
EXEs and `app_payload` together. `BUILD_INFO.txt` identifies the source commit.
Artifacts expire after 30 days. Close an older viewer server before launching
the new bundle so the browser does not connect to an old process on port 8123.

The workflow builds on Windows and runs a synthetic mixed AFM/Plan loading
check against the frozen server. No user measurements are included.

Double-click:

- `build_exe.bat`

What it does:

1. Checks whether `PyInstaller` is installed
2. Builds `AFMQuickViewer.exe` from `launch_windows.py`
3. Builds `AFMQuickViewerServer.exe` from `viewer_server.py`
4. Creates:

```text
dist\AFMQuickViewer_Windows\
```

After assembly, intermediate top-level exe outputs in `dist\` are cleaned up so the final deliverable is the `dist\AFMQuickViewer_Windows\` folder.

Build note:

- `AFMQuickViewerServer.exe` is a frozen copy of `viewer_server.py`
- If `viewer_server.py` changes, rebuild the exe bundle; updating only `app_payload/` will not update the built server exe
- Keep the frozen server path logic based on `sys.executable` so the exe can still find adjacent `app_payload/` and `viewer_static/`

## Patch Flow

Patch behavior depends on how the package is launched.

### If the package is run with Python

Replace the changed files inside:

```text
app_payload\
```

Typical patch targets:

- `app_payload\viewer_server.py`
- `app_payload\viewer_static\index.html`
- `app_payload\viewer_static\app.js`
- `app_payload\viewer_static\styles.css`

### If the package is run from the built EXE bundle

Frontend-only updates can still be patched through:

- `app_payload\viewer_static\index.html`
- `app_payload\viewer_static\app.js`
- `app_payload\viewer_static\styles.css`

If backend/server Python changed, rebuild and replace:

- `AFMQuickViewerServer.exe`

If the launcher changed, rebuild and replace:

- `AFMQuickViewer.exe`

## Important

- Keep `AFMQuickViewer.exe`, `AFMQuickViewerServer.exe`, and `app_payload/` together
- Do not move only the `.exe` file by itself
- The default bundled dataset is `app_payload\empty_dataset`
