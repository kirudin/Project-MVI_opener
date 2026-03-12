# Codex Environment Setup (Mac)

This guide recreates a workflow as close as possible to the current setup used in this project.

## 1) Goal

- Use another Mac with the same project structure
- Run and edit `AFM Quick Viewer` the same way
- Preserve backup/version workflow

## 2) What You Need

- macOS
- Terminal access
- Python 3 (`python3`)
- Codex environment (same client/agent workflow you are using now)
- Browser (Safari/Chrome/Edge)

## 3) Copy Project

Copy the full folder:

- `/Users/hwijewoo/Desktop/Project-MVI_opener`

Recommended: include these subfolders as-is:

- `viewer_static/`
- `backup_versions/`
- `windows_setup_v0.5.0/`
- `docs/`
- `scripts/`

## 4) Verify Basic Runtime

In Terminal:

```bash
cd /Users/hwijewoo/Desktop/Project-MVI_opener
python3 viewer_server.py
```

Open:

```text
http://127.0.0.1:8123
```

If UI updates do not appear:

- hard refresh: `Cmd + Shift + R`

## 5) Keep Folder Layout Identical

Do not move these files:

- `viewer_server.py`
- `viewer_static/index.html`
- `viewer_static/app.js`
- `viewer_static/styles.css`
- `gwyddion_sky.png`

Many paths in this project assume this layout.

## 6) Recommended Codex Workflow

1. Open the project root as workspace:
   - `/Users/hwijewoo/Desktop/Project-MVI_opener`
2. Before major edits, create a backup in:
   - `backup_versions/<version_or_label_timestamp>/`
3. Edit code
4. Restart server if backend changed
5. Hard refresh browser if frontend changed
6. Re-run quick checks

## 7) Quick Validation Checklist

- Server starts: `python3 viewer_server.py`
- Overview tab loads
- Spectra tab loads and plots selected traces
- Hyperspectral tab slice slider works
- Favorite toggle works and appears gold
- `Browse Folder` selects dataset correctly

## 8) Cross-Mac Behavior Notes

- `localStorage` settings are per browser/per machine
  - favorites, recent folders, recent runs, palette settings may differ
- Project files are shared by copy/sync, browser state is not
- If something looks wrong on a new Mac, clear browser storage or hard refresh first

## 9) Version/Backup Practice

Recommended pattern:

- Product version: `v0.x.0-beta`
- Backup folder:
  - `backup_versions/v0.x.0-beta_<label>_<YYYYMMDD_HHMMSS>/`

Always backup before:

- large UI refactor
- processing-order changes (reference/savgol/normalize)
- packaging changes (`windows_setup_v0.5.0`, portable launchers)

## 10) Optional: Portable Folders

Current project already includes:

- Windows setup folder:
  - `/Users/hwijewoo/Desktop/Project-MVI_opener/windows_setup_v0.5.0`

If you need a separate mac portable folder, keep the same internal structure and launch script pattern used in this repository.

## 11) GitHub Sync Workflow (Beginner-Friendly)

Use this when you want to sync this project between multiple computers.

### 11.1 One-time setup on first Mac

```bash
cd /Users/hwijewoo/Desktop/Project-MVI_opener
git init
git branch -M main
```

Create `.gitignore` (recommended):

```bash
cat > .gitignore << 'EOF'
__pycache__/
*.pyc
.DS_Store
backup_versions/
EOF
```

First commit:

```bash
git add .
git commit -m "Initial commit"
```

Create GitHub repo from browser, then connect and push:

```bash
git remote add origin https://github.com/<your-id>/Project-MVI_opener.git
git push -u origin main
```

### 11.2 Daily workflow on same Mac

After edits:

```bash
cd /Users/hwijewoo/Desktop/Project-MVI_opener
git add .
git commit -m "Describe what changed"
git push
```

### 11.3 Using another Mac/PC

Clone once:

```bash
git clone https://github.com/<your-id>/Project-MVI_opener.git
cd Project-MVI_opener
```

Before starting work on another machine:

```bash
git pull
```

### 11.4 Command meaning

- `fetch`: download remote update info only (no working-file merge)
- `pull`: fetch + apply remote changes to local branch
- `push`: upload local commits to GitHub

### 11.5 Authentication note

For HTTPS push, GitHub no longer accepts account password for Git operations.
Use a Personal Access Token (PAT) as the password field when prompted.
