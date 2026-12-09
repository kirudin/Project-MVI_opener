# AFM Quick Viewer macOS Setup

This folder is the macOS package source for `AFM Quick Viewer`.

## macOS Package Version

- Current: `v0.9.0`
- Source of truth: `VERSION.txt` in this folder

## Package Layout

```text
app_payload/
  viewer_server.py
  viewer_static/
  gwyddion_sky.png
  empty_dataset/
launch_mac.py
run_mac.command
```

`run_mac.command` is the supported macOS launcher. The files expected to change during patches live in `app_payload/`.

## Option 1: Run With Python

1. Double-click `run_mac.command`
2. The launcher starts `app_payload/viewer_server.py`
3. The browser opens automatically
4. Use `Browse Folder` to choose the real dataset directory

## Patch Flow

To patch an existing macOS package, replace only the changed files inside:

```text
app_payload/
```

Typical patch targets:

- `app_payload/viewer_server.py`
- `app_payload/viewer_static/index.html`
- `app_payload/viewer_static/app.js`
- `app_payload/viewer_static/styles.css`

## Create Release Asset

```bash
./build_release_zip.sh
```

This creates a zip of the full `mac_setup_v0.9.0/` package, including `run_mac.command` and `app_payload/`.

## Important

- Python 3 must still be available on macOS for this launcher style
- `run_mac.command` and `app_payload/` must stay together in the same folder
- The default bundled dataset is `app_payload/empty_dataset`
