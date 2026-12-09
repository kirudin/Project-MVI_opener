"""Read-only Delaylim Plan adapter. Paths are relative to the opened dataset."""
import json
import math
from pathlib import Path, PureWindowsPath


def basename(value):
    return PureWindowsPath(str(value or "")).name


def manifests(root):
    # Older acquisition stored <scan>_plan-<id>.json beside the curves. Version 2
    # puts each manifest and its curves in a dedicated folder. Keep both sets.
    candidates = set(root.glob("*/plan.json")) | set(root.glob("*_plan-*.json"))
    candidates.add(root / "plan.json")
    return sorted(path for path in candidates if path.is_file())


def scan_geometry(geometry):
    return {"x_center": geometry.get("x_center_um", 0), "y_center": geometry.get("y_center_um", 0),
            "x_range": geometry.get("x_range_um", 0), "y_range": geometry.get("y_range_um", 0),
            "angle_deg": geometry.get("angle_deg", 0), "x_unit": "um", "y_unit": "um"}


def image_position(position, geometry):
    try:
        x, y = float(position["x_um"]), float(position["y_um"])
        cx, cy = float(geometry["x_center_um"]), float(geometry["y_center_um"])
        w, h, a = float(geometry["x_range_um"]), float(geometry["y_range_um"]), math.radians(float(geometry["angle_deg"]))
        if not all(math.isfinite(v) for v in (x, y, cx, cy, w, h, a)) or min(w, h) <= 0:
            return None
        dx, dy = x - cx, y - cy
        u = .5 + (dx * math.cos(a) + dy * math.sin(a)) / w
        v = .5 - (-dx * math.sin(a) + dy * math.cos(a)) / h
        return {"x": x, "y": y, "norm_x": u, "norm_y": v,
                "in_bounds": -1e-9 <= u <= 1+1e-9 and -1e-9 <= v <= 1+1e-9}
    except (KeyError, TypeError, ValueError):
        return None


def shape_layout(shapes, geometry):
    """Expand the acquisition order while retaining image-ordered grid cells."""
    points, groups = [], []
    for shape_index, shape in enumerate(shapes):
        kind, a = shape["type"], shape["a"]
        b = shape.get("b", a)
        nx, ny = (int(shape["nx"]), int(shape["ny"])) if kind == "grid" else (int(shape["count"]), 1) if kind == "line" else (1, 1)
        if kind not in ("point", "line", "grid") or min(nx, ny) < 1 or nx*ny > 5000 or len(points)+nx*ny > 5000:
            raise ValueError("Unsupported shape or excessive Plan size")
        if kind == "grid" and (min(nx, ny) < 2 or a["u"] == b["u"] or a["v"] == b["v"]):
            raise ValueError("Degenerate grid")
        start = len(points)
        for j in range(ny):
            for i in (range(nx) if j % 2 == 0 else reversed(range(nx))):
                t = i / max(1, nx-1)
                u = a["u"] + t * (b["u"]-a["u"])
                v = a["v"] + (j/max(1, ny-1) if kind == "grid" else t) * (b["v"]-a["v"])
                if not all(math.isfinite(c) and 0 <= c <= 1 for c in (u, v)):
                    raise ValueError("Invalid shape coordinates")
                col = nx-1-i if kind == "grid" and b["u"] < a["u"] else i
                row = ny-1-j if kind == "grid" and b["v"] < a["v"] else j
                distance = math.hypot((u-a["u"])*geometry["x_range_um"], (v-a["v"])*geometry["y_range_um"])
                points.append({"shape": shape_index, "kind": kind, "col": col, "row": row,
                               "u": u, "v": v, "distance_um": distance})
        groups.append({"index": shape_index, "kind": kind, "nx": nx, "ny": ny,
                       "start": start, "count": nx*ny, "a": a, "b": b})
    return points, groups


def read_plan(path, root):
    path, root = path.resolve(), root.resolve()
    if not path.is_relative_to(root) or not (path.name == "plan.json" or path.match("*_plan-*.json")):
        raise ValueError("Plan must be inside the opened dataset")
    doc = json.loads(path.read_text(encoding="utf-8-sig"))
    if not isinstance(doc, dict) or doc.get("schema_version") not in (None, 1, 2, 3):
        raise ValueError("Unsupported Plan schema (expected legacy, 2 or 3)")
    repeated = doc.get("schema_version") == 3
    legacy = doc.get("schema_version") in (None, 1)
    if legacy and (not doc.get("scan_file") or not all(field in doc for field in ("geometry", "shapes", "positions", "measurements"))):
        raise ValueError("Missing legacy Plan acquisition fields")
    geometry = doc.get("geometry") or {}
    for field in ("geometry", "source", "status"):
        if not isinstance(doc.get(field, {}), dict):
            raise ValueError(f"Invalid Plan {field}")
    for field in ("shapes", "positions", "measurements"):
        if not isinstance(doc.get(field, []), list) or not all(isinstance(v, dict) for v in doc.get(field, [])):
            raise ValueError(f"Invalid Plan {field}")
    issues = []
    positions = doc.get("positions") or []
    if not isinstance(positions, list) or len(positions) > 5000:
        raise ValueError("Invalid Plan positions")
    repeat = doc.get("repeat", {}) if repeated else {"mode": "plan", "count": 1}
    if not isinstance(repeat, dict) or type(repeat.get("count")) is not int or repeat["count"] < 1 or repeat.get("mode") not in ("plan", "point"):
        raise ValueError("Invalid Plan repeat settings")
    repeat_count = repeat["count"]
    if len(positions) * repeat_count > 5000:
        raise ValueError("Excessive repeated Plan size")
    try:
        layout, groups = shape_layout(doc.get("shapes") or [], geometry)
        if len(layout) != len(positions):
            raise ValueError("Shape/position counts disagree")
        for target, cell in zip(positions, layout):
            norm = image_position(target, geometry)
            if norm is None or abs(norm["norm_x"]-cell["u"]) > 1e-5 or abs(norm["norm_y"]-cell["v"]) > 1e-5:
                raise ValueError("Shape/target coordinates disagree; grid mapping disabled")
    except (KeyError, TypeError, ValueError, OverflowError) as exc:
        issues.append(str(exc))
        layout, groups = [{} for _ in positions], []
    base_groups = groups
    groups = [{**group, "index": r * len(base_groups) + group["index"],
               "shape_index": group["index"], "repeat_index": r + 1,
               "start": r * len(positions) + group["start"]}
              for r in range(repeat_count) for group in base_groups]
    measurements, sequences = {}, set()
    for entry in doc.get("measurements") or []:
        index = entry.get("index")
        point_index = entry.get("point_index") if repeated else index
        repeat_index = entry.get("repeat_index") if repeated else 1
        if type(index) is not int or not 1 <= index <= len(positions) * repeat_count or index in sequences:
            issues.append("Invalid or duplicate measurement index")
            continue
        if type(point_index) is not int or not 1 <= point_index <= len(positions) or type(repeat_index) is not int or not 1 <= repeat_index <= repeat_count:
            issues.append(f"Measurement {index}: invalid point/repeat index")
            continue
        key = (point_index, repeat_index)
        if key in measurements:
            issues.append(f"Measurement {index}: duplicate point/repeat pair")
            continue
        sequences.add(index)
        measurements[key] = entry
    points, used_paths = [], set()
    # Stable IDs are repeat-major, independent of the acquisition sequence.
    # Recorded point/repeat fields bind data; names and sequence order do not.
    scheduled = [(r, p, target, cell) for r in range(1, repeat_count + 1)
                 for p, (target, cell) in enumerate(zip(positions, layout), 1)]
    for i, (repeat_index, point_index, target, base_cell) in enumerate(scheduled, 1):
        cell = dict(base_cell)
        if "shape" in cell:
            cell["shape"] += (repeat_index - 1) * len(base_groups)
        entry = measurements.get((point_index, repeat_index), {})
        relative, error = None, entry.get("error") or ""
        filename = entry.get("spectrum_file")
        saved = entry.get("saved") if isinstance(entry.get("saved"), dict) else {}
        if legacy and not filename:
            # The saved absolute Windows path is historical. Only the recorded
            # relative filename is portable; never guess by basename or index.
            filename = saved.get("filename")
        if filename:
            candidate = (path.parent / str(filename).replace("\\", "/")).resolve()
            if PureWindowsPath(str(filename)).is_absolute() or not candidate.is_relative_to(path.parent) or candidate.suffix.lower() != ".txt":
                error = "Invalid spectrum path"
            elif not candidate.is_file():
                error = "Saved spectrum file missing"
            elif candidate in used_paths:
                error = "Spectrum file referenced more than once"
            else:
                relative = candidate.relative_to(root).as_posix()
                used_paths.add(candidate)
        elif entry:
            error = error or "No saved spectrum file"
        if error:
            issues.append(f"Point {i}: {error}")
        readback = entry.get("position")
        marker = image_position(readback, geometry) if readback else None
        label = f"Point {point_index}" + (f" · Repeat {repeat_index}" if repeat_count > 1 else "")
        points.append({**cell, "index": i, "point_index": point_index, "repeat_index": repeat_index,
                       "sequence_index": entry.get("index"), "label": label,
                       "target": target, "readback": readback,
                       "position": marker if marker and marker["in_bounds"] else None,
                       "target_position": image_position(target, geometry), "path": relative,
                       "incomplete": bool(entry.get("incomplete") or entry.get("stopped")),
                       "sampling_shortfall": bool(entry.get("sampling_shortfall")),
                       "requested_points": entry.get("requested_points"),
                       "actual_points": entry.get("actual_points", saved.get("row_count") if legacy else None),
                       "warning": entry.get("warning") or "", "error": error,
                       "status": "missing" if not relative else "incomplete" if entry.get("incomplete") or entry.get("stopped") else "saved"})
    source = doc.get("source") or {}
    source_name = basename(doc.get("scan_file") or source.get("recent_filename") or source.get("base"))
    return {"path": path.relative_to(root).as_posix(), "label": path.parent.name if path.name == "plan.json" else path.stem,
            "source_run": Path(source_name).stem or path.parent.name,
            "repeat": repeat,
            "geometry": geometry, "groups": groups, "points": points, "channels": doc.get("channels") or [],
            "phase": (doc.get("status") or {}).get("phase", "unknown"), "issues": issues,
            "total": len(points), "saved_count": sum(p["path"] is not None for p in points),
            "shortfall_count": sum(p["sampling_shortfall"] for p in points)}


def discover(root):
    plans, issues = [], []
    for path in manifests(root):
        try:
            plans.append(read_plan(path, root))
        except (OSError, ValueError, TypeError, KeyError) as exc:
            issues.append(f"{path.relative_to(root)}: {exc}")
    return plans, issues


def plan_payload(path, root, parse_table):
    plan = read_plan(path, root)
    for point in plan["points"]:
        if point["path"]:
            try:
                payload = parse_table(root / point["path"])
                if payload.get("measurement_kind") != "time_resolved":
                    raise ValueError("Expected Delay (ps) data")
                point["data"] = payload
            except (ValueError, OSError) as exc:
                point["error"] = str(exc)
                plan["issues"].append(f"Point {point['index']}: {exc}")
    return plan
