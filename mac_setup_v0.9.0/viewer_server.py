#!/usr/bin/env python3
from __future__ import annotations

import argparse
import base64
import datetime as dt
import json
import math
import re
import struct
import statistics
import subprocess
import sys
import threading
import urllib.parse
from contextlib import contextmanager
from dataclasses import dataclass
from functools import lru_cache
from http import HTTPStatus
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import delay_plans


BASE_ROOT = Path(sys.executable).resolve().parent if getattr(sys, "frozen", False) else Path(__file__).resolve().parent
PAYLOAD_ROOT = BASE_ROOT / "app_payload"
ROOT = PAYLOAD_ROOT if PAYLOAD_ROOT.exists() else BASE_ROOT
DEFAULT_DATA_DIR = ROOT / "260220_PtSe2"
STATIC_DIR = ROOT / "viewer_static"
RUN_ID_RE = re.compile(r"^(PtSe\d+)")
DISPLAY_SUFFIX_RE = re.compile(r"(?:\.int(?:\.cache\.bmp|\.datasw)?|\.txt(?:\.datasw)?)$")
METADATA_MARKERS = ("FileDescBegin", "FileDesc2Begin", "AFMSpectrumDescBegin", "XScanRange:")
PERSIST_FILE_NAME = ".afm_viewer_activity.json"
PERSIST_SCHEMA_VERSION = 1
PERSIST_MAX_EVENTS = 1200
KST = dt.timezone(dt.timedelta(hours=9), name="KST")


def pick_initial_data_dir() -> Path:
    if DEFAULT_DATA_DIR.exists() and DEFAULT_DATA_DIR.is_dir():
        return DEFAULT_DATA_DIR

    ignored = {"viewer_static", "docs", "scripts", "backup_versions", "windows_setup", "__pycache__", ".git"}
    candidates = [path for path in sorted(ROOT.iterdir()) if path.is_dir() and path.name not in ignored and not path.name.startswith(".")]
    preferred = []
    fallback = []
    for path in candidates:
        file_names: list[str] = []
        try:
            file_names = [child.name for child in path.iterdir() if child.is_file()]
        except OSError:
            continue
        has_afm_files = any(name.endswith(".int") or name.endswith(".txt") for name in file_names)
        if not has_afm_files:
            continue
        name = path.name
        if name.startswith(("260", "250", "24", "23")) or "PtSe" in name or "sample" in name.lower():
            preferred.append(path)
        else:
            fallback.append(path)
    for path in preferred + fallback:
        return path
    return ROOT


DATA_DIR = pick_initial_data_dir()
SUMMARY_CACHE_KEY: tuple[str, int, tuple[tuple[str, int], ...]] | None = None
SUMMARY_CACHE_VALUE: dict | None = None
DATA_DIR_LOCK = threading.RLock()


@dataclass
class IntPreview:
    width: int
    height: int
    min_value: float
    max_value: float
    values: list[float]
    source_points: int
    unit: str = "a.u."


@lru_cache(maxsize=1)
def metadata_run_ids() -> tuple[str, ...]:
    if not DATA_DIR.exists() or not DATA_DIR.is_dir():
        return tuple()
    run_ids: list[str] = []
    for path in sorted(DATA_DIR.glob("*.txt")):
        if path.name.startswith("."):
            continue
        if is_wavelength_list(path.name):
            continue
        try:
            text = path.read_text(encoding="latin-1", errors="ignore")
        except OSError:
            continue
        if any(marker in text for marker in METADATA_MARKERS):
            run_ids.append(path.stem)
    return tuple(sorted(set(run_ids), key=lambda value: (-len(value), value)))


def fallback_run_id(name: str) -> str:
    base = strip_display_suffix(name)
    match = RUN_ID_RE.match(base)
    if match:
        return match.group(1)
    generic = re.split(r"(Topography|PiFM|Phase|Amplitude|ZSensor|Current|Potential|PowerSpectrum)", base, maxsplit=1)[0]
    generic = generic.rstrip(" ._-")
    return generic or "UNGROUPED"


def get_run_id(name: str) -> str:
    base = strip_display_suffix(name)
    for run_id in metadata_run_ids():
        if base.startswith(run_id):
            return run_id
    return fallback_run_id(base)


def strip_display_suffix(name: str) -> str:
    return DISPLAY_SUFFIX_RE.sub("", name)


def display_name(name: str) -> str:
    base = strip_display_suffix(name)
    run_id = get_run_id(base)
    return base[len(run_id) :].lstrip(" _-") if base.startswith(run_id) else base


def direction_of(name: str) -> str:
    if "Fwd" in name:
        return "Fwd"
    if "Bwd" in name:
        return "Bwd"
    return ""


def mime_type(path: Path) -> str:
    if path.suffix == ".js":
        return "application/javascript; charset=utf-8"
    if path.suffix == ".css":
        return "text/css; charset=utf-8"
    if path.suffix == ".html":
        return "text/html; charset=utf-8"
    if path.suffix == ".bmp":
        return "image/bmp"
    if path.suffix == ".png":
        return "image/png"
    return "application/octet-stream"


def score_dimension_pair(width: int, height: int) -> tuple[int, int, int]:
    larger = max(width, height)
    smaller = min(width, height)
    preferred = {26, 32, 50, 64, 80, 92, 100, 125, 128, 150, 160, 200, 250, 256, 500, 650, 1000}
    square_penalty = larger - smaller
    preferred_penalty = (0 if width in preferred else 8) + (0 if height in preferred else 8)
    aspect_penalty = 50 if larger / max(1, smaller) > 5 else 0
    return (square_penalty + preferred_penalty + aspect_penalty, square_penalty, larger)


def infer_dimensions(point_count: int) -> tuple[int, int]:
    best_pair: tuple[int, int] | None = None
    best_score: tuple[int, int, int] | None = None
    limit = int(math.sqrt(point_count))
    for candidate in range(1, limit + 1):
        if point_count % candidate:
            continue
        height = candidate
        width = point_count // candidate
        score = score_dimension_pair(width, height)
        if best_score is None or score < best_score:
            best_score = score
            best_pair = (width, height)
    return best_pair if best_pair else (point_count, 1)


def downsample_grid(values: list[float], source_width: int, source_height: int, max_edge: int = 256, unit: str = "a.u.") -> IntPreview:
    if source_width <= max_edge and source_height <= max_edge:
        return IntPreview(source_width, source_height, min(values), max(values), values, len(values), unit)

    scale = max(source_width / max_edge, source_height / max_edge)
    target_width = max(1, int(round(source_width / scale)))
    target_height = max(1, int(round(source_height / scale)))
    sampled: list[float] = []
    for ty in range(target_height):
        sy = min(source_height - 1, int(ty * source_height / target_height))
        row_offset = sy * source_width
        for tx in range(target_width):
            sx = min(source_width - 1, int(tx * source_width / target_width))
            sampled.append(values[row_offset + sx])
    return IntPreview(target_width, target_height, min(values), max(values), sampled, len(values), unit)


def is_numeric_token(token: str) -> bool:
    try:
        float(token)
        return True
    except ValueError:
        return False


def split_row(line: str) -> list[str]:
    if "\t" in line:
        return [part.strip() for part in line.split("\t")]
    return [part for part in re.split(r"\s+", line.strip()) if part]


def parse_block(block: str) -> dict[str, str]:
    data: dict[str, str] = {}
    for raw_line in block.splitlines():
        line = raw_line.strip()
        if not line or ":" not in line:
            continue
        key, value = line.split(":", 1)
        data[key.strip()] = value.strip()
    return data


def parse_float(value: str | None, default: float = 0.0) -> float:
    if value is None:
        return default
    token = value.split(";", 1)[0].strip()
    try:
        return float(token)
    except ValueError:
        return default


def parse_int(value: str | None, default: int = 0) -> int:
    if value is None:
        return default
    token = value.split(";", 1)[0].strip()
    try:
        return int(float(token))
    except ValueError:
        return default


def format_recorded_at(date_value: str | None, time_value: str | None) -> str:
    if not date_value or not time_value:
        return ""
    date_text = date_value.strip()
    time_text = time_value.strip()
    date_match = re.match(r"^(\d{1,2})/(\d{1,2})/(\d{4})$", date_text)
    time_match = re.match(r"^(\d{1,2}):(\d{2})(?::\d{2})?\s*([AP]M)$", time_text, re.I)
    if not date_match or not time_match:
        return ""
    month = int(date_match.group(1))
    day = int(date_match.group(2))
    year = int(date_match.group(3))
    hour = int(time_match.group(1))
    minute = int(time_match.group(2))
    meridiem = time_match.group(3).upper()
    if meridiem == "PM" and hour != 12:
        hour += 12
    if meridiem == "AM" and hour == 12:
        hour = 0
    return f"{year:04d}-{month:02d}-{day:02d}, {hour:02d}:{minute:02d}"


def clean_user_note(value: str | None) -> str:
    if not value:
        return ""
    return " ".join(value.replace("{NEWLINE}", " ").split())


@lru_cache(maxsize=64)
def load_run_metadata(run_id: str) -> dict:
    meta_path = DATA_DIR / f"{run_id}.txt"
    if not meta_path.exists():
        return {
            "available": False,
            "favorite": False,
            "scan": {},
            "file_desc": {},
            "file_desc2": {},
            "spectra": {},
        }

    text = meta_path.read_text(encoding="latin-1", errors="ignore")
    head = re.split(r"FileDescBegin|FileDesc2Begin|AFMSpectrumDescBegin", text, maxsplit=1)[0]
    global_data = parse_block(head)

    file_desc: dict[str, dict] = {}
    for block in re.findall(r"FileDescBegin(.*?)FileDescEnd", text, re.S):
        info = parse_block(block)
        name = info.get("FileName")
        if name:
            file_desc[name] = info

    file_desc2: dict[str, dict] = {}
    for block in re.findall(r"FileDesc2Begin(.*?)FileDesc2End", text, re.S):
        info = parse_block(block)
        name = info.get("FileName")
        if name:
            file_desc2[name] = info

    spectra: dict[str, dict] = {}
    for block in re.findall(r"AFMSpectrumDescBegin(.*?)AFMSpectrumDescEnd", text, re.S):
        info = parse_block(block)
        name = info.get("FileName")
        if name:
            spectra[name] = info

    scan = {
        "x_range": parse_float(global_data.get("XScanRange")),
        "y_range": parse_float(global_data.get("YScanRange")),
        "x_center": parse_float(global_data.get("xCenter")),
        "y_center": parse_float(global_data.get("yCenter")),
        "angle_deg": parse_float(global_data.get("Angle")),
        "x_pixel": parse_int(global_data.get("xPixel")),
        "y_pixel": parse_int(global_data.get("yPixel")),
        "x_unit": global_data.get("XPhysUnit", "").replace("�", "u"),
        "y_unit": global_data.get("YPhysUnit", "").replace("�", "u"),
        "laser_frequency_hz": parse_float(global_data.get("Laser1Frequency")),
        "laser_wavelength_nm": parse_float(global_data.get("Laser1LaserWavelength")),
    }
    if scan["laser_wavelength_nm"]:
        scan["laser_wavenumber_cm1"] = 1.0e7 / scan["laser_wavelength_nm"]
    elif scan["laser_frequency_hz"]:
        scan["laser_wavenumber_cm1"] = scan["laser_frequency_hz"] / 2.99792458e10
    else:
        scan["laser_wavenumber_cm1"] = 0.0

    return {
        "available": True,
        "favorite": global_data.get("Favorite", "").lower() == "true",
        "recorded_at": format_recorded_at(global_data.get("Date"), global_data.get("Time")),
        "note": clean_user_note(global_data.get("UserNotes")),
        "scan": scan,
        "file_desc": file_desc,
        "file_desc2": file_desc2,
        "spectra": spectra,
    }


def transform_position(scan: dict, x_value: float, y_value: float) -> dict | None:
    x_range = scan.get("x_range", 0.0)
    y_range = scan.get("y_range", 0.0)
    if not all(math.isfinite(value) for value in (x_range, y_range, x_value, y_value,
               scan.get("x_center", 0.0), scan.get("y_center", 0.0), scan.get("angle_deg", 0.0))):
        return None
    if x_range <= 0 or y_range <= 0:
        return None

    dx = x_value - scan.get("x_center", 0.0)
    dy = y_value - scan.get("y_center", 0.0)
    angle = math.radians(scan.get("angle_deg", 0.0))
    local_x = dx * math.cos(-angle) - dy * math.sin(-angle)
    local_y = dx * math.sin(-angle) + dy * math.cos(-angle)
    norm_x = (local_x + x_range / 2.0) / x_range
    norm_y = 1.0 - ((local_y + y_range / 2.0) / y_range)
    return {
        "x": x_value,
        "y": y_value,
        "norm_x": norm_x,
        "norm_y": norm_y,
        "in_bounds": 0.0 <= norm_x <= 1.0 and 0.0 <= norm_y <= 1.0,
    }


@lru_cache(maxsize=512)
def load_int_values(path_str: str) -> tuple[int, ...]:
    path = Path(path_str)
    raw = path.read_bytes()
    if len(raw) % 4 != 0:
        raise ValueError(f"Unsupported binary size for {path.name}")
    return struct.unpack(f"<{len(raw) // 4}i", raw)


def preferred_dimensions(path: Path, point_count: int) -> tuple[int, int]:
    run_meta = load_run_metadata(get_run_id(path.name))
    scan = run_meta.get("scan", {})
    x_pixel = scan.get("x_pixel", 0)
    y_pixel = scan.get("y_pixel", 0)
    if x_pixel and y_pixel and x_pixel * y_pixel == point_count:
        return x_pixel, y_pixel
    return infer_dimensions(point_count)


def set_data_dir(path: Path) -> None:
    global DATA_DIR
    global SUMMARY_CACHE_KEY
    global SUMMARY_CACHE_VALUE
    resolved = path.expanduser().resolve()
    if not resolved.exists() or not resolved.is_dir():
        raise FileNotFoundError(str(resolved))
    DATA_DIR = resolved
    load_run_metadata.cache_clear()
    load_int_values.cache_clear()
    parse_text_table.cache_clear()
    read_curve_header.cache_clear()
    metadata_run_ids.cache_clear()
    SUMMARY_CACHE_KEY = None
    SUMMARY_CACHE_VALUE = None


def persist_file_path() -> Path:
    return DATA_DIR / PERSIST_FILE_NAME


def iso_now() -> str:
    return dt.datetime.now(KST).isoformat(timespec="seconds")


def default_persist_payload() -> dict:
    return {
        "schema": PERSIST_SCHEMA_VERSION,
        "updated_at": iso_now(),
        "state": {},
        "events": [],
    }


def load_persist_payload() -> dict:
    path = persist_file_path()
    if not path.exists():
        return default_persist_payload()
    try:
        payload = json.loads(path.read_text(encoding="utf-8"))
    except Exception:
        return default_persist_payload()
    if not isinstance(payload, dict):
        return default_persist_payload()
    state = payload.get("state")
    events = payload.get("events")
    return {
        "schema": PERSIST_SCHEMA_VERSION,
        "updated_at": str(payload.get("updated_at") or iso_now()),
        "state": state if isinstance(state, dict) else {},
        "events": events[-PERSIST_MAX_EVENTS:] if isinstance(events, list) else [],
    }


def write_persist_payload(payload: dict) -> None:
    path = persist_file_path()
    safe = {
        "schema": PERSIST_SCHEMA_VERSION,
        "updated_at": str(payload.get("updated_at") or iso_now()),
        "state": payload.get("state") if isinstance(payload.get("state"), dict) else {},
        "events": payload.get("events")[-PERSIST_MAX_EVENTS:] if isinstance(payload.get("events"), list) else [],
    }
    temp_path = path.with_suffix(path.suffix + ".tmp")
    temp_path.write_text(json.dumps(safe, ensure_ascii=False, indent=2), encoding="utf-8")
    temp_path.replace(path)


def update_persist_state(partial_state: dict) -> dict:
    payload = load_persist_payload()
    current = payload.get("state", {})
    current.update(partial_state)
    payload["state"] = current
    payload["updated_at"] = iso_now()
    write_persist_payload(payload)
    return payload


def reset_persist_state() -> dict:
    payload = default_persist_payload()
    write_persist_payload(payload)
    return payload


def append_persist_event(action: str, run_id: str = "", details: dict | None = None) -> dict:
    payload = load_persist_payload()
    events = payload.get("events", [])
    event = {
        "timestamp": iso_now(),
        "action": action,
        "run_id": run_id or "",
        "details": details if isinstance(details, dict) else {},
    }
    events.append(event)
    payload["events"] = events[-PERSIST_MAX_EVENTS:]
    payload["updated_at"] = iso_now()
    write_persist_payload(payload)
    return event


def pick_dataset_dir() -> Path:
    if sys.platform == "darwin":
        result = subprocess.run(
            [
                "osascript",
                "-e",
                'set chosenFolder to choose folder with prompt "Select dataset folder"',
                "-e",
                "POSIX path of chosenFolder",
            ],
            check=True,
            capture_output=True,
            text=True,
        )
        selected = result.stdout.strip()
        if not selected:
            raise FileNotFoundError("No dataset directory selected")
        return Path(selected).resolve()

    try:
        import tkinter as tk
        from tkinter import filedialog
    except Exception as exc:  # pragma: no cover
        raise RuntimeError("Native folder picker is unavailable on this platform") from exc

    root = tk.Tk()
    root.withdraw()
    root.update()
    try:
        selected = filedialog.askdirectory(initialdir=str(DATA_DIR), mustexist=True, title="Select dataset folder")
    finally:
        root.destroy()
    if not selected:
        raise FileNotFoundError("No dataset directory selected")
    return Path(selected).resolve()


def pick_dataset_dirs() -> list[Path]:
    if sys.platform == "darwin":
        result = subprocess.run(
            [
                "osascript",
                "-e",
                'set chosenFolders to choose folder with prompt "Select dataset folders" with multiple selections allowed true',
                "-e",
                "set output to \"\"",
                "-e",
                "repeat with chosenFolder in chosenFolders",
                "-e",
                "set output to output & POSIX path of chosenFolder & linefeed",
                "-e",
                "end repeat",
                "-e",
                "return output",
            ],
            check=True,
            capture_output=True,
            text=True,
        )
        selected = [Path(line.strip()).resolve() for line in result.stdout.splitlines() if line.strip()]
        if not selected:
            raise FileNotFoundError("No dataset directories selected")
        return selected

    return [pick_dataset_dir()]


def pick_save_dir() -> Path:
    if sys.platform == "darwin":
        result = subprocess.run(
            [
                "osascript",
                "-e",
                'set chosenFolder to choose folder with prompt "Select save directory"',
                "-e",
                "POSIX path of chosenFolder",
            ],
            check=True,
            capture_output=True,
            text=True,
        )
        selected = result.stdout.strip()
        if not selected:
            raise FileNotFoundError("No save directory selected")
        return Path(selected).resolve()

    try:
        import tkinter as tk
        from tkinter import filedialog
    except Exception as exc:  # pragma: no cover
        raise RuntimeError("Native folder picker is unavailable on this platform") from exc

    root = tk.Tk()
    root.withdraw()
    root.update()
    try:
        selected = filedialog.askdirectory(initialdir=str(ROOT), mustexist=True, title="Select save directory")
    finally:
        root.destroy()
    if not selected:
        raise FileNotFoundError("No save directory selected")
    return Path(selected).resolve()


def sanitize_export_filename(value: str) -> str:
    name = Path(str(value or "").strip()).name
    safe = re.sub(r"[^A-Za-z0-9._-]+", "_", name).strip("._")
    if not safe:
        raise ValueError("Missing filename")
    return safe[:180]


@contextmanager
def dataset_context(raw_dir: str | None):
    normalized = urllib.parse.unquote(raw_dir).strip() if raw_dir else ""
    with DATA_DIR_LOCK:
        if not normalized:
            yield
            return
        previous_dir = DATA_DIR
        target_dir = Path(normalized).expanduser().resolve()
        if previous_dir.resolve() == target_dir:
            yield
            return
        set_data_dir(target_dir)
        try:
            yield
        finally:
            set_data_dir(previous_dir)


def parse_int_preview(path: Path, full_resolution: bool = False) -> IntPreview:
    raw_values = list(load_int_values(str(path)))
    width, height = preferred_dimensions(path, len(raw_values))
    run_meta = load_run_metadata(get_run_id(path.name))
    scale, offset, unit = get_channel_calibration(run_meta, path.name)
    values = [float(value) * scale + offset for value in raw_values]
    return downsample_grid(values, width, height, max_edge=max(width, height) if full_resolution else 256, unit=unit)


def flatten_topography(values: list[int], width: int, height: int) -> list[float]:
    rows = [list(map(float, values[row * width : (row + 1) * width])) for row in range(height)]
    row_corrected: list[list[float]] = []
    for row in rows:
        row_mean = sum(row) / width
        row_corrected.append([value - row_mean for value in row])

    overall_mean = sum(sum(row) for row in row_corrected) / (width * height)
    flattened: list[float] = []
    for row in row_corrected:
        flattened.extend(value - overall_mean for value in row)
    return flattened


def normalize_unit_text(value: str | None) -> str:
    text = (value or "").strip()
    if not text:
        return "a.u."
    if text == "�":
        return "deg"
    text = text.replace("µ", "u").replace("�m", "um").replace("�", "u")
    return text or "a.u."


def get_channel_calibration(run_meta: dict, file_name: str) -> tuple[float, float, str]:
    for key in ("file_desc", "file_desc2"):
        block = run_meta.get(key, {}).get(file_name)
        if not block:
            continue
        scale = parse_float(block.get("Scale"), 1.0)
        offset = parse_float(block.get("Offset"), 0.0)
        if not math.isfinite(scale):
            scale = 1.0
        if not math.isfinite(offset):
            offset = 0.0
        return scale, offset, normalize_unit_text(block.get("PhysUnit"))
    return 1.0, 0.0, "a.u."


def parse_hyperspectral_preview(path: Path, slice_index: int) -> dict:
    run_id = get_run_id(path.name)
    run_meta = load_run_metadata(run_id)
    desc = run_meta.get("file_desc2", {}).get(path.name)
    if not desc:
        raise ValueError(f"No hyperspectral metadata for {path.name}")

    scan = run_meta.get("scan", {})
    width = scan.get("x_pixel", 0)
    height = scan.get("y_pixel", 0)
    if not width or not height:
        raise ValueError("Missing scan dimensions")

    bytes_per_pixel = parse_int(desc.get("BytesPerPixel"))
    bytes_per_reading = parse_int(desc.get("BytesPerReading"), 4)
    if not bytes_per_pixel or not bytes_per_reading or bytes_per_pixel % bytes_per_reading:
        raise ValueError("Invalid hyperspectral metadata")

    samples_per_pixel = bytes_per_pixel // bytes_per_reading
    if slice_index < 0 or slice_index >= samples_per_pixel:
        raise ValueError("Slice index out of range")

    flat_values = list(load_int_values(str(path)))
    expected = width * height * samples_per_pixel
    if len(flat_values) != expected:
        raise ValueError("Unexpected hyperspectral data size")

    scale, offset, signal_unit = get_channel_calibration(run_meta, path.name)
    slice_values = [float(value) * scale + offset for value in flat_values[slice_index::samples_per_pixel]]
    preview = downsample_grid(slice_values, width, height, unit=signal_unit)

    axis = load_hyperspectral_axis(desc)
    wavelengths = axis["values"]

    label = None
    if 0 <= slice_index < len(wavelengths):
        label = wavelengths[slice_index]

    return {
        "width": preview.width,
        "height": preview.height,
        "source_width": width,
        "source_height": height,
        "min": preview.min_value,
        "max": preview.max_value,
        "values": preview.values,
        "source_points": preview.source_points,
        "slice_index": slice_index,
        "slice_count": samples_per_pixel,
        "wavelengths": wavelengths,
        "wavelength_label": label,
        "caption": desc.get("Caption", display_name(path.name)),
        "wavelength_unit": axis["unit"],
        "wavelength_axis_label": axis["label"],
        "signal_unit": signal_unit,
        "selection_type": "point",
    }


def parse_hyperspectral_preview_range(path: Path, start_index: int, end_index: int) -> dict:
    run_id = get_run_id(path.name)
    run_meta = load_run_metadata(run_id)
    desc = run_meta.get("file_desc2", {}).get(path.name)
    if not desc:
        raise ValueError(f"No hyperspectral metadata for {path.name}")

    scan = run_meta.get("scan", {})
    width = scan.get("x_pixel", 0)
    height = scan.get("y_pixel", 0)
    if not width or not height:
        raise ValueError("Missing scan dimensions")

    bytes_per_pixel = parse_int(desc.get("BytesPerPixel"))
    bytes_per_reading = parse_int(desc.get("BytesPerReading"), 4)
    if not bytes_per_pixel or not bytes_per_reading or bytes_per_pixel % bytes_per_reading:
        raise ValueError("Invalid hyperspectral metadata")

    samples_per_pixel = bytes_per_pixel // bytes_per_reading
    start = max(0, min(samples_per_pixel - 1, start_index))
    end = max(0, min(samples_per_pixel - 1, end_index))
    if end < start:
        start, end = end, start

    flat_values = list(load_int_values(str(path)))
    expected = width * height * samples_per_pixel
    if len(flat_values) != expected:
        raise ValueError("Unexpected hyperspectral data size")

    scale, offset, signal_unit = get_channel_calibration(run_meta, path.name)
    averaged_values: list[float] = []
    divisor = end - start + 1
    total_pixels = width * height
    for pixel_index in range(total_pixels):
        pixel_offset = pixel_index * samples_per_pixel
        sample_sum = 0.0
        for sample_index in range(start, end + 1):
            sample_sum += float(flat_values[pixel_offset + sample_index]) * scale + offset
        averaged_values.append(sample_sum / divisor)

    preview = downsample_grid(averaged_values, width, height, unit=signal_unit)
    axis = load_hyperspectral_axis(desc)
    wavelengths = axis["values"]
    start_label = wavelengths[start] if 0 <= start < len(wavelengths) else float(start)
    end_label = wavelengths[end] if 0 <= end < len(wavelengths) else float(end)

    return {
        "width": preview.width,
        "height": preview.height,
        "source_width": width,
        "source_height": height,
        "min": preview.min_value,
        "max": preview.max_value,
        "values": preview.values,
        "source_points": preview.source_points,
        "slice_index": start,
        "slice_count": samples_per_pixel,
        "wavelengths": wavelengths,
        "wavelength_label": start_label,
        "start_index": start,
        "end_index": end,
        "start_label": start_label,
        "end_label": end_label,
        "caption": desc.get("Caption", display_name(path.name)),
        "wavelength_unit": axis["unit"],
        "wavelength_axis_label": axis["label"],
        "signal_unit": signal_unit,
        "selection_type": "range",
    }


def load_hyperspectral_axis(desc: dict) -> dict:
    wavelengths_name = desc.get("FileNameWavelengths", "")
    if wavelengths_name and (DATA_DIR / wavelengths_name).exists():
        table = parse_text_table(DATA_DIR / wavelengths_name)
        if table["rows"]:
            headers = table.get("headers", [])
            if len(headers) == 2 and headers[0] == "Index" and table.get("series"):
                axis_values = list(table["series"][0]["values"])
                axis_header = headers[1]
            else:
                axis_index = max(0, min(len(headers) - 1, table.get("x_index", 0)))
                axis_values = [row[axis_index] for row in table["rows"]]
                axis_header = headers[axis_index] if headers else "Index"
            unit = (desc.get("PhysUnitWavelengths", "") or "").strip()
            lowered_unit = unit.lower()
            lowered_header = axis_header.lower()
            if "1/cm" in lowered_unit or "cm-1" in lowered_unit:
                axis_label = "Wavenumber"
            elif lowered_unit == "hz" or "frequency" in lowered_header:
                axis_label = "Frequency"
            elif "position" in lowered_header:
                axis_label = "Position"
            else:
                axis_label = axis_header
            return {
                "values": axis_values,
                "label": axis_label,
                "unit": unit or axis_header,
            }
    return {
        "values": [],
        "label": "Index",
        "unit": "Index",
    }


def parse_hyperspectral_trace(path: Path, x_index: int, y_index: int) -> dict:
    run_id = get_run_id(path.name)
    run_meta = load_run_metadata(run_id)
    desc = run_meta.get("file_desc2", {}).get(path.name)
    if not desc:
        raise ValueError(f"No hyperspectral metadata for {path.name}")

    scan = run_meta.get("scan", {})
    width = scan.get("x_pixel", 0)
    height = scan.get("y_pixel", 0)
    if not width or not height:
        raise ValueError("Missing scan dimensions")

    bytes_per_pixel = parse_int(desc.get("BytesPerPixel"))
    bytes_per_reading = parse_int(desc.get("BytesPerReading"), 4)
    if not bytes_per_pixel or not bytes_per_reading or bytes_per_pixel % bytes_per_reading:
        raise ValueError("Invalid hyperspectral metadata")

    samples_per_pixel = bytes_per_pixel // bytes_per_reading
    x = max(0, min(width - 1, x_index))
    y = max(0, min(height - 1, y_index))

    flat_values = list(load_int_values(str(path)))
    expected = width * height * samples_per_pixel
    if len(flat_values) != expected:
        raise ValueError("Unexpected hyperspectral data size")

    pixel_offset = (y * width + x) * samples_per_pixel
    scale, offset, signal_unit = get_channel_calibration(run_meta, path.name)
    trace = [float(value) * scale + offset for value in flat_values[pixel_offset : pixel_offset + samples_per_pixel]]
    mean_trace = compute_hyperspectral_mean_trace(path, width, height, samples_per_pixel, scale, offset)

    axis = load_hyperspectral_axis(desc)
    wavelengths = axis["values"]
    x_values = wavelengths if len(wavelengths) == samples_per_pixel else [float(index) for index in range(samples_per_pixel)]
    return {
        "x": x_values,
        "trace": trace,
        "mean_trace": mean_trace,
        "x_unit": axis["unit"] if len(wavelengths) == samples_per_pixel else "Index",
        "x_label": axis["label"] if len(wavelengths) == samples_per_pixel else "Index",
        "pixel_x": x,
        "pixel_y": y,
        "width": width,
        "height": height,
        "caption": desc.get("Caption", display_name(path.name)),
        "y_unit": signal_unit,
    }


@lru_cache(maxsize=64)
def compute_hyperspectral_mean_trace(
    path: Path, width: int, height: int, samples_per_pixel: int, scale: float, offset: float
) -> tuple[float, ...]:
    flat_values = load_int_values(str(path))
    total_pixels = width * height
    mean_trace: list[float] = []
    for sample_index in range(samples_per_pixel):
        sample_sum = 0.0
        for pixel_index in range(total_pixels):
            raw = flat_values[pixel_index * samples_per_pixel + sample_index]
            sample_sum += float(raw) * scale + offset
        mean_trace.append(sample_sum / total_pixels)
    return tuple(mean_trace)


def get_line_pixels(x0: int, y0: int, x1: int, y1: int) -> list[tuple[int, int]]:
    points: list[tuple[int, int]] = []
    x = int(round(x0))
    y = int(round(y0))
    tx = int(round(x1))
    ty = int(round(y1))
    dx = abs(tx - x)
    sx = 1 if x < tx else -1
    dy = -abs(ty - y)
    sy = 1 if y < ty else -1
    err = dx + dy
    while True:
        points.append((x, y))
        if x == tx and y == ty:
            break
        e2 = 2 * err
        if e2 >= dy:
            err += dy
            x += sx
        if e2 <= dx:
            err += dx
            y += sy
    return points


def clamp_line_thickness(value: int) -> int:
    return max(1, min(21, int(value)))


def build_line_band_points(
    center_x: int,
    center_y: int,
    start_x: int,
    start_y: int,
    end_x: int,
    end_y: int,
    thickness: int,
    width: int,
    height: int,
) -> list[tuple[int, int]]:
    safe_thickness = clamp_line_thickness(thickness)
    if safe_thickness <= 1 or width <= 1 or height <= 1:
        return [(center_x, center_y)]
    dx = end_x - start_x
    dy = end_y - start_y
    length = math.hypot(dx, dy) or 1.0
    normal_x = -dy / length
    normal_y = dx / length
    half = (safe_thickness - 1) / 2.0
    seen: set[tuple[int, int]] = set()
    points: list[tuple[int, int]] = []
    for index in range(safe_thickness):
        offset = index - half
        x = max(0, min(width - 1, round(center_x + normal_x * offset)))
        y = max(0, min(height - 1, round(center_y + normal_y * offset)))
        point = (x, y)
        if point in seen:
            continue
        seen.add(point)
        points.append(point)
    return points or [(center_x, center_y)]


def parse_hyperspectral_line_traces(path: Path, start_x: int, start_y: int, end_x: int, end_y: int, thickness: int = 1) -> dict:
    run_id = get_run_id(path.name)
    run_meta = load_run_metadata(run_id)
    desc = run_meta.get("file_desc2", {}).get(path.name)
    if not desc:
        raise ValueError(f"No hyperspectral metadata for {path.name}")

    scan = run_meta.get("scan", {})
    width = scan.get("x_pixel", 0)
    height = scan.get("y_pixel", 0)
    if not width or not height:
        raise ValueError("Missing scan dimensions")

    bytes_per_pixel = parse_int(desc.get("BytesPerPixel"))
    bytes_per_reading = parse_int(desc.get("BytesPerReading"), 4)
    if not bytes_per_pixel or not bytes_per_reading or bytes_per_pixel % bytes_per_reading:
        raise ValueError("Invalid hyperspectral metadata")

    samples_per_pixel = bytes_per_pixel // bytes_per_reading
    flat_values = load_int_values(str(path))
    expected = width * height * samples_per_pixel
    if len(flat_values) != expected:
        raise ValueError("Unexpected hyperspectral data size")

    scale, offset, signal_unit = get_channel_calibration(run_meta, path.name)
    axis = load_hyperspectral_axis(desc)
    wavelengths = axis["values"]
    x_values = wavelengths if len(wavelengths) == samples_per_pixel else [float(index) for index in range(samples_per_pixel)]

    clamped_start_x = max(0, min(width - 1, start_x))
    clamped_start_y = max(0, min(height - 1, start_y))
    clamped_end_x = max(0, min(width - 1, end_x))
    clamped_end_y = max(0, min(height - 1, end_y))
    safe_thickness = clamp_line_thickness(thickness)
    points = get_line_pixels(clamped_start_x, clamped_start_y, clamped_end_x, clamped_end_y)

    traces = []
    for x, y in points:
        band_points = build_line_band_points(
            x,
            y,
            clamped_start_x,
            clamped_start_y,
            clamped_end_x,
            clamped_end_y,
            safe_thickness,
            width,
            height,
        )
        trace = [0.0] * samples_per_pixel
        for sample_x, sample_y in band_points:
            pixel_offset = (sample_y * width + sample_x) * samples_per_pixel
            source_values = flat_values[pixel_offset : pixel_offset + samples_per_pixel]
            for index, value in enumerate(source_values):
                trace[index] += float(value) * scale + offset
        average_count = max(1, len(band_points))
        trace = [value / average_count for value in trace]
        traces.append(
            {
                "pixel_x": x,
                "pixel_y": y,
                "trace": trace,
                "average_count": average_count,
            }
        )

    return {
        "x": x_values,
        "x_unit": axis["unit"] if len(wavelengths) == samples_per_pixel else "Index",
        "x_label": axis["label"] if len(wavelengths) == samples_per_pixel else "Index",
        "width": width,
        "height": height,
        "caption": desc.get("Caption", display_name(path.name)),
        "y_unit": signal_unit,
        "start_x": clamped_start_x,
        "start_y": clamped_start_y,
        "end_x": clamped_end_x,
        "end_y": clamped_end_y,
        "thickness": safe_thickness,
        "count": len(traces),
        "traces": traces,
    }


@lru_cache(maxsize=512)
def read_curve_header(path: Path) -> tuple[dict, list[str]]:
    metadata = {}
    headers = []
    with path.open(encoding="latin-1", errors="replace") as stream:
        for raw in stream:
            line = raw.strip()
            if not line:
                continue
            if line.startswith(";"):
                key, sep, value = line[1:].partition(":")
                if sep:
                    metadata[key.strip()] = value.strip()
                continue
            parts = split_row(line)
            if not all(is_numeric_token(token) for token in parts):
                headers = [token.lstrip("#").strip() for token in parts]
            break
    return metadata, headers


def curve_axis(headers: list[str]) -> dict:
    first = headers[0] if headers else "Index"
    region = next((i for i, name in enumerate(headers) if name.lower().startswith("fvd region")), None)
    if region is not None:
        index = next((i for prefix in ("scanner-z (", "bias (")
                      for i, name in enumerate(headers) if name.lower().startswith(prefix)), 0)
        label = "Time (s)" if index == 0 and first.lower() in ("s", "time (s)", "time(s)") else headers[index]
        unit = re.search(r"\(([^)]+)\)", label)
        return {"measurement_kind": "force_distance", "x_index": index,
                "x_label": label, "x_unit": unit.group(1) if unit else "",
                "fd_region_index": region}
    if first.lower() == "delay (ps)":
        return {"measurement_kind": "time_resolved", "x_label": "Delay (ps)", "x_unit": "ps"}
    if first.lower() in ("s", "time (s)", "time(s)"):
        return {"measurement_kind": "time_series", "x_label": "Time (s)", "x_unit": "s"}
    unit = "cm-1" if first.lower() in ("cm-1", "1/cm", "wavenumber", "wavenumber (cm-1)", "wavenumber (1/cm)") else "nm" if first.lower() in ("wavelength (nm)", "wavelength(nm)", "nm") else ""
    return {"measurement_kind": "spectrum", "x_label": first, "x_unit": unit}


def force_distance_segments(rows, axis):
    """Partition acquisition rows without sorting/averaging a hysteresis loop."""
    segments = []
    start, direction = 0, 0
    x_index, region_index = axis['x_index'], axis['fd_region_index']
    for i in range(1, len(rows) + 1):
        if i < len(rows):
            delta = rows[i][x_index] - rows[i-1][x_index]
            sign = 1 if delta > 0 else -1 if delta < 0 else 0
            boundary = rows[i][region_index] != rows[i-1][region_index] or (direction and sign and sign != direction)
            if not boundary:
                direction = sign or direction
                continue
        region = rows[start][region_index]
        segments.append({'start': start, 'end': i, 'region': region if math.isfinite(region) else None,
                         'direction': 'increasing' if direction > 0 else 'decreasing' if direction < 0 else 'hold'})
        start, direction = i, 0
    return segments


def diagnose_delay_sampling(headers: list[str], rows: list[list[float]], metadata: dict) -> dict:
    """Describe recorded sampling without sorting, merging or resampling observations."""
    x = [row[0] for row in rows]
    by_delay: dict[float, list[int]] = {}
    for index, value in enumerate(x, 1):
        by_delay.setdefault(value, []).append(index)
    groups = [{"delay_ps": value, "data_rows": indices}
              for value, indices in by_delay.items() if len(indices) > 1]
    deltas = [b - a for a, b in zip(x, x[1:])]
    nonzero = [abs(value) for value in deltas if value != 0]
    median = statistics.median(nonzero) if nonzero else None
    previous_sign = 0
    reversal_rows = []
    for index, delta in enumerate(deltas, 2):
        sign = 1 if delta > 0 else -1 if delta < 0 else 0
        if sign and previous_sign and sign != previous_sign:
            reversal_rows.append(index)
        if sign:
            previous_sign = sign
    tail = 0
    if x:
        for value in reversed(x[:-1]):
            if value != x[-1]:
                break
            tail += 1
    conversion_error = None
    conversion_sign = None
    conversion_mismatch_rows = []
    zero = parse_float(metadata.get("Time zero (um)"), float("nan"))
    scale = parse_float(metadata.get("um per ps"), float("nan"))
    if "Position (um)" in headers and math.isfinite(zero) and math.isfinite(scale) and scale > 0:
        pos = headers.index("Position (um)")
        # Older TXT headers omit delaySign. Diagnose both conventions without
        # changing the authoritative recorded Delay column.
        candidates = {sign: [abs(row[0] - sign * (row[pos] - zero) / scale) for row in rows] for sign in (1, -1)}
        conversion_sign = min(candidates, key=lambda sign: max(candidates[sign], default=0))
        errors = candidates[conversion_sign]
        conversion_error = max(errors, default=0)
        conversion_mismatch_rows = [i for i, error in enumerate(errors, 1) if error > 1e-6]
    declared_count = parse_int(metadata.get("Actual data points"), -1)
    return {
        "point_count": len(x), "unique_delay_count": len(by_delay),
        "duplicate_extra_count": len(x) - len(by_delay), "duplicate_groups": groups,
        "trailing_duplicate_extra_count": tail,
        "direction": "mixed" if reversal_rows else "increasing" if any(d > 0 for d in deltas) else "decreasing" if any(d < 0 for d in deltas) else "constant",
        "reversal_data_rows": reversal_rows,
        "step_min_ps": min(nonzero) if nonzero else None,
        "step_median_ps": median, "step_max_ps": max(nonzero) if nonzero else None,
        "uniform_nonzero_spacing": bool(nonzero) and all(abs(step - median) <= max(1e-8, median * 1e-6) for step in nonzero),
        "conversion_max_error_ps": conversion_error,
        "conversion_sign_inferred": conversion_sign,
        "conversion_mismatch_data_rows": conversion_mismatch_rows,
        "declared_point_count": declared_count if declared_count >= 0 else None,
        "point_count_matches": declared_count == len(x) if declared_count >= 0 else None,
    }


@lru_cache(maxsize=512)
def parse_text_table(path: Path) -> dict:
    lines = [line.strip() for line in path.read_text(encoding="latin-1", errors="ignore").splitlines() if line.strip()]
    if not lines:
        return {"headers": [], "rows": [], "series": [], "preferred_series": [], "x_index": 0}

    metadata, _ = read_curve_header(path)
    lines = [line for line in lines if not line.startswith(";")]
    if not lines:
        return {"headers": [], "rows": [], "series": [], "preferred_series": [], "x_index": 0}
    first = split_row(lines[0])
    header_present = not all(is_numeric_token(token) for token in first)
    headers: list[str] = []
    rows: list[list[float]] = []

    if header_present:
        headers = [token.lstrip("#").strip() or f"Column {index + 1}" for index, token in enumerate(first)]
        data_lines = lines[1:]
    else:
        data_lines = lines

    axis = curve_axis(headers)
    delay_table = axis["measurement_kind"] == "time_resolved"
    fd_table = axis["measurement_kind"] == "force_distance"
    strict_table = delay_table or fd_table
    for data_line_number, line in enumerate(data_lines, 1):
        if strict_table and line.startswith("#"):
            continue
        parts = split_row(line)
        if strict_table and (len(parts) != len(headers) or not all(is_numeric_token(token) for token in parts)):
            raise ValueError(f"{path.name}: malformed curve row {data_line_number}; expected {len(headers)} numeric columns")
        if not parts:
            continue
        numeric: list[float] = []
        for token in parts:
            if not is_numeric_token(token):
                numeric = []
                break
            numeric.append(float(token))
        if numeric:
            if delay_table and (not math.isfinite(numeric[0]) or ("Position (um)" in headers and not math.isfinite(numeric[headers.index("Position (um)")]))):
                raise ValueError(f"{path.name}: non-finite delay/position at data row {data_line_number}")
            if fd_table and not all(math.isfinite(numeric[i]) for i in (0, axis['x_index'])):
                raise ValueError(f"{path.name}: non-finite time/sweep axis at data row {data_line_number}")
            rows.append(numeric)

    if rows and not headers:
        headers = [f"Column {index + 1}" for index in range(len(rows[0]))]

    if not rows:
        return {"headers": headers, "rows": [], "series": [], "preferred_series": [], "x_index": 0}

    column_count = min(len(headers), min(len(row) for row in rows))
    headers = headers[:column_count]
    trimmed_rows = [row[:column_count] for row in rows]

    if column_count == 1:
        headers = ["Index", headers[0]]
        data_rows = [[float(index), row[0]] for index, row in enumerate(trimmed_rows)]
        series = [{"name": headers[1], "index": 1, "values": [row[1] for row in data_rows]}]
        return {"headers": headers, "rows": data_rows, "series": series, "preferred_series": [headers[1]], "x_index": 0}

    axis = curve_axis(headers)
    series = []
    preferred_series = []
    for index in range(1, column_count):
        name = headers[index]
        values = [row[index] for row in trimmed_rows]
        if axis["measurement_kind"] == "time_resolved" and (name.lower().startswith("valid:") or name == "Position (um)"):
            continue
        if fd_table and (index in (axis['x_index'], axis['fd_region_index']) or name.lower().startswith('valid:')):
            continue
        valid_name = f"Valid:{name}"
        valid_index = headers.index(valid_name) if valid_name in headers else None
        valid = [row[valid_index] == 1 for row in trimmed_rows] if valid_index is not None else [True] * len(values)
        if strict_table:
            valid = [flag and math.isfinite(value) for flag, value in zip(valid, values)]
        series.append({"name": name, "index": index, "values": [value if math.isfinite(value) else None for value in values] if strict_table else values, "valid": valid})
        if not name.lower().startswith("valid:"):
            preferred_series.append(name)

    if not preferred_series:
        preferred_series = [series[0]["name"]] if series else []

    return {
        **axis,
        "metadata": metadata,
        "delay_diagnostics": diagnose_delay_sampling(headers, trimmed_rows, metadata) if axis["measurement_kind"] == "time_resolved" else None,
        **({"fd_segments": force_distance_segments(trimmed_rows, axis)} if fd_table else {}),
        "headers": headers,
        "rows": [[value if math.isfinite(value) else None for value in row] for row in trimmed_rows] if strict_table else trimmed_rows,
        "series": series,
        "preferred_series": preferred_series,
        "x_index": axis.get("x_index", 0),
    }


def is_metadata_text(path: Path) -> bool:
    return path.suffix == ".txt" and not is_wavelength_list(path.name) and path.stem in metadata_run_ids()


def is_wavelength_list(name: str) -> bool:
    return name.endswith("Wavelengths.txt")


def is_primary_image(label: str) -> bool:
    lowered = label.lower()
    return lowered.startswith("topography") or lowered.startswith("pifm")


def sort_images(records: list[dict]) -> list[dict]:
    primary = [record for record in records if record["is_primary"]]
    hidden = [record for record in records if not record["is_primary"]]
    return sorted(primary, key=lambda item: (0, item["display_name"], item["direction"])) + sorted(
        hidden, key=lambda item: (item["display_name"], item["direction"], item["name"])
    )


def build_run_summary() -> dict:
    global SUMMARY_CACHE_KEY
    global SUMMARY_CACHE_VALUE

    plan_stamp = tuple((str(p), p.stat().st_mtime_ns) for p in delay_plans.manifests(DATA_DIR))
    cache_key = (str(DATA_DIR), int(DATA_DIR.stat().st_mtime_ns) if DATA_DIR.exists() else -1, plan_stamp)
    if SUMMARY_CACHE_KEY == cache_key and SUMMARY_CACHE_VALUE is not None:
        return SUMMARY_CACHE_VALUE

    if not DATA_DIR.exists() or not DATA_DIR.is_dir():
        result = {
            "dataset_dir": str(DATA_DIR),
            "dataset_error": f"Dataset directory not found: {DATA_DIR}",
            "run_count": 0,
            "runs": [],
        }
        SUMMARY_CACHE_KEY = cache_key
        SUMMARY_CACHE_VALUE = result
        return result
    plans, plan_issues = delay_plans.discover(DATA_DIR)
    plan_points = {point["path"]: (plan, point) for plan in plans for point in plan["points"] if point["path"]}
    # AFMSpectrumDesc declares the owner even when a file is simply named
    # afmspectrum0000.txt. Match the dataset-relative path, never a Plan basename.
    spectrum_owners: dict[str, set[str]] = {}
    for source_run in metadata_run_ids():
        for file_name in load_run_metadata(source_run).get("spectra", {}):
            spectrum_owners.setdefault(file_name.replace("\\", "/"), set()).add(source_run)
    runs: dict[str, dict] = {}
    paths = set(DATA_DIR.iterdir()) | {DATA_DIR / relative for relative in plan_points}
    for path in sorted(paths):
        if not path.is_file():
            continue

        name = path.name
        relative = path.relative_to(DATA_DIR).as_posix()
        plan, plan_point = plan_points.get(relative, (None, None))
        if name.startswith("."):
            continue
        if name.endswith(".cache.bmp") or name.endswith(".datasw"):
            continue
        if is_metadata_text(path):
            continue
        # Ignore non-AFM artifacts (for example persistent app state JSON files).
        is_int_channel = name.endswith(".int")
        is_text_channel = name.endswith(".txt") and not is_wavelength_list(name)
        if not (is_int_channel or is_text_channel):
            continue

        curve_meta, curve_headers = read_curve_header(path) if is_text_channel else ({}, [])
        axis_info = curve_axis(curve_headers)
        run_id = get_run_id(name)
        owners = spectrum_owners.get(relative, set())
        if len(owners) == 1:
            run_id = next(iter(owners))
        linked_run = Path(delay_plans.basename(curve_meta.get("VistaScanFile", ""))).stem
        if axis_info["measurement_kind"] == "time_resolved" and linked_run:
            run_id = linked_run
        if plan:
            run_id = plan["source_run"]
        run_meta = load_run_metadata(run_id)
        run = runs.setdefault(
            run_id,
            {
                "id": run_id,
                "favorite": run_meta.get("favorite", False),
                "recorded_at": run_meta.get("recorded_at", ""),
                "note": run_meta.get("note", ""),
                "images": [],
                "spectra": [],
                "hyperspectral": [],
                "channels": set(),
                "scan": run_meta.get("scan", {}),
            },
        )

        label = display_name(name)
        record = {
            "name": name,
            "display_name": label,
            "direction": direction_of(name),
            "size_bytes": path.stat().st_size,
            "path": relative,
            "pixel_width": run["scan"].get("x_pixel", 0),
            "pixel_height": run["scan"].get("y_pixel", 0),
            "size_x": run["scan"].get("x_range", 0),
            "size_y": run["scan"].get("y_range", 0),
            "size_unit_x": run["scan"].get("x_unit", ""),
            "size_unit_y": run["scan"].get("y_unit", ""),
        }

        run["channels"].add(label)

        if name.endswith(".int"):
            if name in run_meta.get("file_desc2", {}):
                desc2 = run_meta["file_desc2"][name]
                slice_count = 0
                bytes_per_pixel = parse_int(desc2.get("BytesPerPixel"))
                bytes_per_reading = parse_int(desc2.get("BytesPerReading"), 4)
                if bytes_per_pixel and bytes_per_reading:
                    slice_count = bytes_per_pixel // bytes_per_reading
                run["hyperspectral"].append(
                    {
                        **record,
                        "display_name": desc2.get("Caption", label),
                        "slice_count": slice_count,
                        "wavelengths_path": desc2.get("FileNameWavelengths", ""),
                    }
                )
            else:
                record["has_cache_preview"] = (DATA_DIR / f"{name}.cache.bmp").exists()
                record["is_primary"] = is_primary_image(label)
                if label.lower().startswith("pifm"):
                    record["wavenumber_cm1"] = run["scan"].get("laser_wavenumber_cm1", 0.0)
                run["images"].append(record)
        elif name.endswith(".txt") and not is_wavelength_list(name):
            spec_meta = run_meta.get("spectra", {}).get(name, {})
            position = None
            if axis_info["measurement_kind"] == "time_resolved":
                raw_x = curve_meta.get("MVI Scanner X raw")
                raw_y = curve_meta.get("MVI Scanner Y raw")
                if raw_x is not None and raw_y is not None:
                    scan = run_meta.get("scan", {})
                    # Scanner raw coordinates are metres; scan metadata carries its own units.
                    unit_scale = {"m": 1.0, "um": 1e6, "nm": 1e9}
                    sx = unit_scale.get(normalize_unit_text(scan.get("x_unit")))
                    sy = unit_scale.get(normalize_unit_text(scan.get("y_unit")))
                    if sx is not None and sy is not None:
                        position = transform_position(scan, parse_float(raw_x, math.nan) * sx, parse_float(raw_y, math.nan) * sy)
                    if position is not None and not position.get("in_bounds", False):
                        position = None
                calibrated = {"x_um": parse_float(curve_meta.get("MVI Scanner X (um)"), math.nan),
                              "y_um": parse_float(curve_meta.get("MVI Scanner Y (um)"), math.nan)}
                scan = run_meta.get("scan", {})
                units = {"m": 1e-6, "um": 1.0, "nm": 1e3}
                sx, sy = units.get(normalize_unit_text(scan.get("x_unit"))), units.get(normalize_unit_text(scan.get("y_unit")))
                if sx and sy and all(math.isfinite(v) for v in calibrated.values()):
                    position = transform_position(scan, calibrated["x_um"] * sx, calibrated["y_um"] * sy)
                if plan_point:
                    # Plan readback is explicitly calibrated in um; targets are
                    # retained separately and never presented as a readback.
                    position = plan_point["position"]
            elif spec_meta:
                position = transform_position(
                    run_meta.get("scan", {}),
                    parse_float(spec_meta.get("PositionX"), math.nan),
                    parse_float(spec_meta.get("PositionY"), math.nan),
                )
            if position is not None and not position["in_bounds"]:
                position = None
            run["spectra"].append(
                {
                    **record,
                    **axis_info,
                    "curve_metadata": curve_meta,
                    "position": position,
                    "grid_x": parse_int(spec_meta.get("GridX"), -1) if spec_meta else -1,
                    "grid_y": parse_int(spec_meta.get("GridY"), -1) if spec_meta else -1,
                    "has_position": position is not None,
                    **({"plan_path": plan["path"], "plan_label": plan["label"],
                        "plan_index": plan_point["index"], "plan_status": plan_point["status"],
                        "plan_point_label": plan_point["label"],
                        "plan_point_index": plan_point["point_index"],
                        "plan_repeat_index": plan_point["repeat_index"],
                        "sampling_shortfall": plan_point["sampling_shortfall"],
                        "display_name": f"{plan_point['label']} · {plan['label']}"} if plan else {}),
                }
            )

    for plan in plans:
        meta = load_run_metadata(plan["source_run"])
        run = runs.setdefault(plan["source_run"], {"id": plan["source_run"], "favorite": meta.get("favorite", False),
            "note": meta.get("note", ""), "recorded_at": meta.get("recorded_at", ""),
            "scan": meta.get("scan") or delay_plans.scan_geometry(plan["geometry"]),
            "images": [], "spectra": [], "hyperspectral": [], "channels": set()})
        run.setdefault("delay_plans", []).append({k: v for k, v in plan.items() if k != "points"})
        if not run["scan"].get("x_range") or not run["scan"].get("y_range"):
            run["scan"] = {**run["scan"], **delay_plans.scan_geometry(plan["geometry"])}

    ordered_runs = []
    for run_id in sorted(runs):
        run = runs[run_id]
        sorted_images = sort_images(run["images"])
        ordered_runs.append(
            {
                "id": run["id"],
                "favorite": run["favorite"],
                "recorded_at": run.get("recorded_at", ""),
                "note": run.get("note", ""),
                "scan": run["scan"],
                "images": sorted_images,
                "primary_images": [item for item in sorted_images if item["is_primary"]],
                "hidden_images": [item for item in sorted_images if not item["is_primary"]],
                "spectra": sorted(run["spectra"], key=lambda item: item["name"]),
                "hyperspectral": sorted(run["hyperspectral"], key=lambda item: item["name"]),
                "channel_count": len(run["channels"]),
                "image_count": len(run["images"]),
                "spectrum_count": len(run["spectra"]),
                "hyperspectral_count": len(run["hyperspectral"]) + sum(g["kind"] == "grid" for p in run.get("delay_plans", []) for g in p["groups"]),
                **({"delay_plans": run["delay_plans"]} if "delay_plans" in run else {}),
            }
        )

    result = {
        "dataset_dir": str(DATA_DIR),
        "run_count": len(ordered_runs),
        "runs": ordered_runs,
        **({"plan_issues": plan_issues} if plan_issues else {}),
    }
    SUMMARY_CACHE_KEY = cache_key
    SUMMARY_CACHE_VALUE = result
    return result


def resolve_dataset_path(query: str | None) -> Path:
    if not query:
        raise FileNotFoundError("Missing path")
    decoded = urllib.parse.unquote(query)
    target = (DATA_DIR / decoded).resolve()
    if not DATA_DIR.exists() or not DATA_DIR.is_dir():
        raise FileNotFoundError(f"Dataset directory not found: {DATA_DIR}")
    if DATA_DIR not in target.parents or not target.is_file():
        raise FileNotFoundError(decoded)
    return target


class ViewerHandler(BaseHTTPRequestHandler):
    server_version = "AFMQuickViewer/0.9.0"

    def do_GET(self) -> None:
        parsed = urllib.parse.urlparse(self.path)
        path = parsed.path
        params = urllib.parse.parse_qs(parsed.query)

        if path == "/":
            self.serve_static(STATIC_DIR / "index.html")
            return
        if path == "/app.js":
            self.serve_static(STATIC_DIR / "app.js")
            return
        if path == "/delay_plan.js":
            self.serve_static(STATIC_DIR / "delay_plan.js")
            return
        if path == "/styles.css":
            self.serve_static(STATIC_DIR / "styles.css")
            return
        if path == "/gwyddion_sky.png":
            self.serve_static(ROOT / "gwyddion_sky.png")
            return
        if path == "/favicon.ico":
            self.send_response(HTTPStatus.NO_CONTENT)
            self.end_headers()
            return
        if path == "/api/summary":
            self.serve_summary(params.get("dir", [None])[0])
            return
        if path == "/api/set-dataset":
            self.serve_set_dataset(params.get("dir", [None])[0])
            return
        if path == "/api/pick-dataset":
            self.serve_pick_dataset()
            return
        if path == "/api/pick-datasets":
            self.serve_pick_datasets()
            return
        if path == "/api/pick-save-directory":
            self.serve_pick_save_directory()
            return
        if path == "/api/cache-preview":
            self.serve_cache_preview(params.get("path", [None])[0])
            return
        if path == "/api/int-preview":
            self.serve_int_preview(params.get("path", [None])[0], params.get("dir", [None])[0], params.get("full", ["0"])[0] == "1")
            return
        if path == "/api/text-data":
            self.serve_text_data(params.get("path", [None])[0])
            return
        if path == "/api/delay-plan":
            try:
                source = resolve_dataset_path(params.get("path", [None])[0])
                self.serve_json(delay_plans.plan_payload(source, DATA_DIR, parse_text_table))
            except Exception as exc:
                self.send_error(HTTPStatus.BAD_REQUEST, str(exc))
            return
        if path == "/api/hyper-preview":
            self.serve_hyper_preview(params.get("path", [None])[0], params.get("index", ["0"])[0])
            return
        if path == "/api/hyper-preview-range":
            self.serve_hyper_preview_range(
                params.get("path", [None])[0],
                params.get("start", ["0"])[0],
                params.get("end", ["0"])[0],
            )
            return
        if path == "/api/hyper-trace":
            self.serve_hyper_trace(
                params.get("path", [None])[0],
                params.get("x", ["0"])[0],
                params.get("y", ["0"])[0],
            )
            return
        if path == "/api/hyper-line-trace":
            self.serve_hyper_line_trace(
                params.get("path", [None])[0],
                params.get("x1", ["0"])[0],
                params.get("y1", ["0"])[0],
                params.get("x2", ["0"])[0],
                params.get("y2", ["0"])[0],
                params.get("thickness", ["1"])[0],
            )
            return
        if path == "/api/persistent-state":
            self.serve_json(load_persist_payload())
            return

        self.send_error(HTTPStatus.NOT_FOUND, "Not Found")

    def do_POST(self) -> None:
        parsed = urllib.parse.urlparse(self.path)
        path = parsed.path
        try:
            payload = self.read_json_body()
            if path == "/api/persistent-state":
                state = payload.get("state") if isinstance(payload, dict) else None
                if not isinstance(state, dict):
                    raise ValueError("Missing state payload")
                updated = update_persist_state(state)
                self.serve_json({"ok": True, "updated_at": updated.get("updated_at", "")})
                return
            if path == "/api/persistent-event":
                if not isinstance(payload, dict):
                    raise ValueError("Missing payload")
                action = str(payload.get("action") or "").strip()
                if not action:
                    raise ValueError("Missing action")
                run_id = str(payload.get("run_id") or "").strip()
                details = payload.get("details") if isinstance(payload.get("details"), dict) else {}
                event = append_persist_event(action, run_id, details)
                self.serve_json({"ok": True, "event": event})
                return
            if path == "/api/reset-persistent-state":
                updated = reset_persist_state()
                self.serve_json({"ok": True, "updated_at": updated.get("updated_at", "")})
                return
            if path == "/api/text-data-batch":
                file_names = payload.get("paths") if isinstance(payload, dict) else None
                if not isinstance(file_names, list):
                    raise ValueError("Missing paths payload")
                self.serve_text_data_batch(file_names)
                return
            if path == "/api/save-file":
                if not isinstance(payload, dict):
                    raise ValueError("Missing payload")
                target_dir = Path(str(payload.get("dir") or "").strip()).expanduser().resolve()
                if not target_dir.exists() or not target_dir.is_dir():
                    raise ValueError("Invalid save directory")
                filename = sanitize_export_filename(str(payload.get("filename") or ""))
                content_base64 = str(payload.get("content_base64") or "")
                if not content_base64:
                    raise ValueError("Missing file content")
                data = base64.b64decode(content_base64, validate=True)
                output_path = target_dir / filename
                output_path.write_bytes(data)
                self.serve_json({"ok": True, "path": str(output_path)})
                return
            self.send_error(HTTPStatus.NOT_FOUND, "Not Found")
        except Exception as exc:  # pragma: no cover
            self.send_error(HTTPStatus.BAD_REQUEST, str(exc))

    def log_message(self, format: str, *args) -> None:
        return

    def serve_static(self, path: Path) -> None:
        if not path.exists():
            self.send_error(HTTPStatus.NOT_FOUND, "Missing static asset")
            return
        data = path.read_bytes()
        self.send_response(HTTPStatus.OK)
        self.send_header("Content-Type", mime_type(path))
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def serve_json(self, payload: dict) -> None:
        data = json.dumps(payload).encode("utf-8")
        self.send_response(HTTPStatus.OK)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def read_json_body(self) -> dict:
        length = int(self.headers.get("Content-Length", "0"))
        if length <= 0:
            return {}
        raw = self.rfile.read(length)
        if not raw:
            return {}
        parsed = json.loads(raw.decode("utf-8"))
        if isinstance(parsed, dict):
            return parsed
        raise ValueError("JSON body must be an object")

    def serve_set_dataset(self, raw_dir: str | None) -> None:
        try:
            if not raw_dir:
                raise FileNotFoundError("Missing dataset directory")
            decoded = urllib.parse.unquote(raw_dir)
            with DATA_DIR_LOCK:
                set_data_dir(Path(decoded))
                summary = build_run_summary()
            self.serve_json(
                {
                    "ok": True,
                    "dataset_dir": summary["dataset_dir"],
                    "run_count": summary["run_count"],
                }
            )
        except Exception as exc:  # pragma: no cover
            self.send_error(HTTPStatus.BAD_REQUEST, str(exc))

    def serve_pick_dataset(self) -> None:
        try:
            selected = pick_dataset_dir()
            self.serve_json({"ok": True, "dir": str(selected)})
        except Exception as exc:  # pragma: no cover
            self.send_error(HTTPStatus.BAD_REQUEST, str(exc))

    def serve_pick_datasets(self) -> None:
        try:
            selected = pick_dataset_dirs()
            self.serve_json({"ok": True, "dirs": [str(path) for path in selected]})
        except Exception as exc:  # pragma: no cover
            self.send_error(HTTPStatus.BAD_REQUEST, str(exc))

    def serve_pick_save_directory(self) -> None:
        try:
            selected = pick_save_dir()
            self.serve_json({"ok": True, "dir": str(selected)})
        except Exception as exc:  # pragma: no cover
            self.send_error(HTTPStatus.BAD_REQUEST, str(exc))

    def serve_summary(self, raw_dir: str | None) -> None:
        try:
            with dataset_context(raw_dir):
                self.serve_json(build_run_summary())
        except Exception as exc:  # pragma: no cover
            self.send_error(HTTPStatus.BAD_REQUEST, str(exc))

    def serve_cache_preview(self, file_name: str | None) -> None:
        source_path = resolve_dataset_path(file_name)
        preview_path = source_path.with_name(f"{source_path.name}.cache.bmp")
        if not preview_path.exists():
            self.send_error(HTTPStatus.NOT_FOUND, "Cache preview not found")
            return
        data = preview_path.read_bytes()
        self.send_response(HTTPStatus.OK)
        self.send_header("Content-Type", "image/bmp")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def serve_int_preview(self, file_name: str | None, raw_dir: str | None = None, full_resolution: bool = False) -> None:
        try:
            with dataset_context(raw_dir):
                source_path = resolve_dataset_path(file_name)
                preview = parse_int_preview(source_path, full_resolution=full_resolution)
            self.serve_json(
                {
                    "width": preview.width,
                    "height": preview.height,
                    "min": preview.min_value,
                    "max": preview.max_value,
                    "values": preview.values,
                    "source_points": preview.source_points,
                    "unit": preview.unit,
                }
            )
        except Exception as exc:  # pragma: no cover
            self.send_error(HTTPStatus.BAD_REQUEST, str(exc))

    def serve_text_data(self, file_name: str | None) -> None:
        try:
            source_path = resolve_dataset_path(file_name)
            payload = dict(parse_text_table(source_path))
            payload["name"] = source_path.name
            self.serve_json(payload)
        except Exception as exc:  # pragma: no cover
            self.send_error(HTTPStatus.BAD_REQUEST, str(exc))

    def serve_text_data_batch(self, file_names: list[str] | None) -> None:
        try:
            items: list[dict] = []
            for raw_path in file_names if isinstance(file_names, list) else []:
                file_name = str(raw_path or "").strip()
                if not file_name:
                    continue
                source_path = resolve_dataset_path(file_name)
                payload = dict(parse_text_table(source_path))
                payload["name"] = source_path.name
                items.append({"path": file_name, "payload": payload})
            self.serve_json({"items": items})
        except Exception as exc:  # pragma: no cover
            self.send_error(HTTPStatus.BAD_REQUEST, str(exc))

    def serve_hyper_preview(self, file_name: str | None, raw_index: str) -> None:
        try:
            source_path = resolve_dataset_path(file_name)
            slice_index = max(0, int(raw_index))
            self.serve_json(parse_hyperspectral_preview(source_path, slice_index))
        except Exception as exc:  # pragma: no cover
            self.send_error(HTTPStatus.BAD_REQUEST, str(exc))

    def serve_hyper_preview_range(self, file_name: str | None, raw_start: str, raw_end: str) -> None:
        try:
            source_path = resolve_dataset_path(file_name)
            start_index = max(0, int(raw_start))
            end_index = max(0, int(raw_end))
            self.serve_json(parse_hyperspectral_preview_range(source_path, start_index, end_index))
        except Exception as exc:  # pragma: no cover
            self.send_error(HTTPStatus.BAD_REQUEST, str(exc))

    def serve_hyper_trace(self, file_name: str | None, raw_x: str, raw_y: str) -> None:
        try:
            source_path = resolve_dataset_path(file_name)
            x_index = max(0, int(raw_x))
            y_index = max(0, int(raw_y))
            self.serve_json(parse_hyperspectral_trace(source_path, x_index, y_index))
        except Exception as exc:  # pragma: no cover
            self.send_error(HTTPStatus.BAD_REQUEST, str(exc))

    def serve_hyper_line_trace(
        self, file_name: str | None, raw_x1: str, raw_y1: str, raw_x2: str, raw_y2: str, raw_thickness: str
    ) -> None:
        try:
            source_path = resolve_dataset_path(file_name)
            x1 = max(0, int(raw_x1))
            y1 = max(0, int(raw_y1))
            x2 = max(0, int(raw_x2))
            y2 = max(0, int(raw_y2))
            thickness = clamp_line_thickness(int(raw_thickness))
            self.serve_json(parse_hyperspectral_line_traces(source_path, x1, y1, x2, y2, thickness))
        except Exception as exc:  # pragma: no cover
            self.send_error(HTTPStatus.BAD_REQUEST, str(exc))


def print_summary() -> None:
    summary = build_run_summary()
    print(f"Dataset: {summary['dataset_dir']}")
    print(f"Runs: {summary['run_count']}")
    for run in summary["runs"]:
        favorite = " favorite" if run["favorite"] else ""
        print(
            f"- {run['id']}{favorite}: primary={len(run['primary_images'])}, "
            f"hidden={len(run['hidden_images'])}, spectra={run['spectrum_count']}, hyper={run['hyperspectral_count']}"
        )


def main() -> None:
    parser = argparse.ArgumentParser(description="Local AFM data viewer")
    parser.add_argument("--host", default="127.0.0.1")
    parser.add_argument("--port", type=int, default=8123)
    parser.add_argument("--scan", action="store_true", help="Print dataset summary and exit")
    args = parser.parse_args()

    if args.scan:
        print_summary()
        return

    server = ThreadingHTTPServer((args.host, args.port), ViewerHandler)
    print(f"Serving AFM viewer on http://{args.host}:{args.port}")
    print(f"Dataset: {DATA_DIR}")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
