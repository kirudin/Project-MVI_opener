# AFM Quick Viewer Windows Setup

This folder is the Windows portable package source for `AFM Quick Viewer`.

## Windows Package Version

- Current: `v0.6.6`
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

## Patch Flow

To patch an existing Windows package, replace only the changed files inside:

```text
app_payload\
```

Typical patch targets:

- `app_payload\viewer_server.py`
- `app_payload\viewer_static\index.html`
- `app_payload\viewer_static\app.js`
- `app_payload\viewer_static\styles.css`

## Important

- Keep `AFMQuickViewer.exe`, `AFMQuickViewerServer.exe`, and `app_payload/` together
- Do not move only the `.exe` file by itself
- The default bundled dataset is `app_payload\empty_dataset`
