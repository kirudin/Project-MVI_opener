from __future__ import annotations

import argparse
import json
import shutil
import sys
import tempfile
import urllib.request
import zipfile
from pathlib import Path

DEFAULT_REPO = "kirudin/Project-MVI_opener"
ASSET_PREFIX = "mac_setup_v"


def read_local_version(root: Path) -> str:
    version_file = root / "VERSION.txt"
    if not version_file.exists():
        return "unknown"
    for line in version_file.read_text(encoding="utf-8", errors="ignore").splitlines():
        if "Version:" in line:
            return line.split("Version:", 1)[1].strip()
    return "unknown"


def fetch_latest_release(repo: str) -> dict:
    url = f"https://api.github.com/repos/{repo}/releases/latest"
    req = urllib.request.Request(
        url,
        headers={
            "Accept": "application/vnd.github+json",
            "User-Agent": "AFMQuickViewerUpdater/1.0",
        },
    )
    with urllib.request.urlopen(req, timeout=20) as response:
        return json.loads(response.read().decode("utf-8"))


def pick_asset(release: dict) -> dict | None:
    for asset in release.get("assets", []):
        name = asset.get("name", "")
        if name.startswith(ASSET_PREFIX) and name.endswith(".zip"):
            return asset
    return None


def download(url: str, out_path: Path) -> None:
    with urllib.request.urlopen(url, timeout=60) as response, out_path.open("wb") as handle:
        shutil.copyfileobj(response, handle)


def install_zip(zip_path: Path, target_parent: Path) -> Path:
    with zipfile.ZipFile(zip_path, "r") as zf:
        top_levels = {name.split("/", 1)[0] for name in zf.namelist() if name.strip()}
        if len(top_levels) != 1:
            raise RuntimeError("Unexpected zip layout: expected one top-level folder")
        top_folder = next(iter(top_levels))
        target_path = target_parent / top_folder
        if target_path.exists():
            backup = target_parent / f"{top_folder}_backup"
            if backup.exists():
                shutil.rmtree(backup)
            target_path.rename(backup)
        zf.extractall(target_parent)
        return target_path


def main() -> int:
    parser = argparse.ArgumentParser(description="Update AFM Quick Viewer mac package from GitHub release")
    parser.add_argument("--repo", default=DEFAULT_REPO, help="GitHub repo in owner/name format")
    args = parser.parse_args()

    root = Path(__file__).resolve().parent
    local_version = read_local_version(root)
    print(f"Local package version: {local_version}")

    release = fetch_latest_release(args.repo)
    latest_tag = release.get("tag_name", "unknown")
    print(f"Latest release tag: {latest_tag}")

    asset = pick_asset(release)
    if not asset:
        print("No mac_setup_v*.zip asset found in latest release.")
        print("Action needed: upload mac_setup_vX.Y.Z.zip to GitHub Releases.")
        return 2

    asset_name = asset.get("name", "")
    asset_url = asset.get("browser_download_url", "")
    if not asset_url:
        print("Release asset URL is missing.")
        return 2

    print(f"Downloading: {asset_name}")
    with tempfile.TemporaryDirectory(prefix="afmviewer_update_") as tmp:
        zip_path = Path(tmp) / asset_name
        download(asset_url, zip_path)
        installed = install_zip(zip_path, root.parent)

    print(f"Updated package installed at: {installed}")
    print("Done. Launch the new package folder and run run_mac.command.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
