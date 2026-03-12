from __future__ import annotations

import re
import struct
import zipfile
from pathlib import Path
from xml.sax.saxutils import escape


ROOT = Path(__file__).resolve().parent.parent
TEMPLATE_PATH = ROOT / "docs" / "ppt_probe.pptx"
OUT_PATH = ROOT / "docs" / "AFM_Quick_Viewer_v0.4.0_Usage.pptx"

SCREENSHOTS = [
    ROOT / "스크린샷 2026-03-05 오전 12.00.01.png",
    ROOT / "스크린샷 2026-03-05 오전 12.00.12.png",
    ROOT / "스크린샷 2026-03-05 오전 12.00.20.png",
]

SLIDE_W = 12192000
SLIDE_H = 6858000
EMU_PER_INCH = 914400


def png_size(path: Path) -> tuple[int, int]:
    with path.open("rb") as f:
        header = f.read(24)
    if len(header) < 24 or header[:8] != b"\x89PNG\r\n\x1a\n":
        raise ValueError(f"Not a PNG: {path}")
    width, height = struct.unpack(">II", header[16:24])
    return width, height


def text_paragraph_xml(text: str, level: int = 0, size: int = 2200, bold: bool = False) -> str:
    attrs = f' sz="{size}"'
    if bold:
        attrs += ' b="1"'
    return (
        f'<a:p><a:pPr lvl="{level}"/>'
        f'<a:r><a:rPr lang="en-US"{attrs}/><a:t>{escape(text)}</a:t></a:r>'
        f'<a:endParaRPr lang="en-US" sz="{size}"/></a:p>'
    )


def textbox_xml(shape_id: int, name: str, x: int, y: int, cx: int, cy: int, paragraphs: list[str]) -> str:
    body = "".join(paragraphs)
    return f"""
    <p:sp>
      <p:nvSpPr>
        <p:cNvPr id="{shape_id}" name="{escape(name)}"/>
        <p:cNvSpPr txBox="1"/>
        <p:nvPr/>
      </p:nvSpPr>
      <p:spPr>
        <a:xfrm><a:off x="{x}" y="{y}"/><a:ext cx="{cx}" cy="{cy}"/></a:xfrm>
        <a:prstGeom prst="rect"><a:avLst/></a:prstGeom>
        <a:noFill/>
        <a:ln><a:noFill/></a:ln>
      </p:spPr>
      <p:txBody>
        <a:bodyPr wrap="square" rtlCol="0" anchor="t"/>
        <a:lstStyle/>
        {body}
      </p:txBody>
    </p:sp>
    """.strip()


def picture_xml(shape_id: int, rel_id: str, x: int, y: int, cx: int, cy: int, name: str) -> str:
    return f"""
    <p:pic>
      <p:nvPicPr>
        <p:cNvPr id="{shape_id}" name="{escape(name)}"/>
        <p:cNvPicPr/>
        <p:nvPr/>
      </p:nvPicPr>
      <p:blipFill>
        <a:blip r:embed="{rel_id}"/>
        <a:stretch><a:fillRect/></a:stretch>
      </p:blipFill>
      <p:spPr>
        <a:xfrm><a:off x="{x}" y="{y}"/><a:ext cx="{cx}" cy="{cy}"/></a:xfrm>
        <a:prstGeom prst="rect"><a:avLst/></a:prstGeom>
      </p:spPr>
    </p:pic>
    """.strip()


def base_slide_xml(shapes: list[str]) -> str:
    joined = "\n".join(shapes)
    return f"""<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<p:sld xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"
       xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"
       xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main">
  <p:cSld>
    <p:spTree>
      <p:nvGrpSpPr>
        <p:cNvPr id="1" name=""/>
        <p:cNvGrpSpPr/>
        <p:nvPr/>
      </p:nvGrpSpPr>
      <p:grpSpPr>
        <a:xfrm>
          <a:off x="0" y="0"/>
          <a:ext cx="0" cy="0"/>
          <a:chOff x="0" y="0"/>
          <a:chExt cx="0" cy="0"/>
        </a:xfrm>
      </p:grpSpPr>
      {joined}
    </p:spTree>
  </p:cSld>
  <p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr>
</p:sld>
"""


def build_title_slide() -> tuple[str, str]:
    shapes = [
        textbox_xml(
            2,
            "Title",
            int(0.7 * EMU_PER_INCH),
            int(1.05 * EMU_PER_INCH),
            int(11.5 * EMU_PER_INCH),
            int(0.9 * EMU_PER_INCH),
            [text_paragraph_xml("AFM Quick Viewer", size=3400, bold=True)],
        ),
        textbox_xml(
            3,
            "Subtitle",
            int(0.9 * EMU_PER_INCH),
            int(2.1 * EMU_PER_INCH),
            int(10.8 * EMU_PER_INCH),
            int(2.8 * EMU_PER_INCH),
            [
                text_paragraph_xml("Version 0.4.0", size=2200, bold=True),
                text_paragraph_xml("Lightweight AFM / PiFM / Spectra / Hyperspectral review tool", size=1800),
                text_paragraph_xml("Made by HJWoo", size=1700),
                text_paragraph_xml("Prepared with current screenshots", size=1500),
            ],
        ),
    ]
    slide_xml = base_slide_xml(shapes)
    rels_xml = """<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideLayout" Target="../slideLayouts/slideLayout1.xml"/>
</Relationships>
"""
    return slide_xml, rels_xml


def build_image_slide(title: str, subtitle: str, image_path: Path, media_rel_id: str) -> tuple[str, str]:
    img_w, img_h = png_size(image_path)
    max_w = SLIDE_W - int(1.1 * EMU_PER_INCH)
    max_h = SLIDE_H - int(1.7 * EMU_PER_INCH)
    scale = min(max_w / img_w, max_h / img_h)
    draw_w = int(img_w * scale)
    draw_h = int(img_h * scale)
    x = (SLIDE_W - draw_w) // 2
    y = int(1.05 * EMU_PER_INCH)

    shapes = [
        textbox_xml(
            2,
            "Title",
            int(0.45 * EMU_PER_INCH),
            int(0.18 * EMU_PER_INCH),
            int(8.0 * EMU_PER_INCH),
            int(0.45 * EMU_PER_INCH),
            [text_paragraph_xml(title, size=2600, bold=True)],
        ),
        textbox_xml(
            3,
            "Subtitle",
            int(8.35 * EMU_PER_INCH),
            int(0.2 * EMU_PER_INCH),
            int(4.2 * EMU_PER_INCH),
            int(0.35 * EMU_PER_INCH),
            [text_paragraph_xml(subtitle, size=1300)],
        ),
        picture_xml(4, media_rel_id, x, y, draw_w, draw_h, image_path.name),
    ]
    slide_xml = base_slide_xml(shapes)
    rels_xml = f"""<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideLayout" Target="../slideLayouts/slideLayout1.xml"/>
  <Relationship Id="{media_rel_id}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="../media/{image_path.name}"/>
</Relationships>
"""
    return slide_xml, rels_xml


def build_summary_slide() -> tuple[str, str]:
    shapes = [
        textbox_xml(
            2,
            "Title",
            int(0.55 * EMU_PER_INCH),
            int(0.25 * EMU_PER_INCH),
            int(8.0 * EMU_PER_INCH),
            int(0.5 * EMU_PER_INCH),
            [text_paragraph_xml("Usage Summary", size=2800, bold=True)],
        ),
        textbox_xml(
            3,
            "Body",
            int(0.9 * EMU_PER_INCH),
            int(1.2 * EMU_PER_INCH),
            int(10.9 * EMU_PER_INCH),
            int(4.8 * EMU_PER_INCH),
            [
                text_paragraph_xml("Browse Folder: choose the dataset directory", size=1900),
                text_paragraph_xml("Overview: inspect image channels and contrast quickly", size=1900),
                text_paragraph_xml("Spectra: overlay, smooth, normalize, reference, export", size=1900),
                text_paragraph_xml("Hyperspectral: move slices and click pixels to accumulate traces", size=1900),
                text_paragraph_xml("Shortcuts: 1 / 2 / 3, A, F, C, X, V", size=1900),
            ],
        ),
    ]
    slide_xml = base_slide_xml(shapes)
    rels_xml = """<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slideLayout" Target="../slideLayouts/slideLayout1.xml"/>
</Relationships>
"""
    return slide_xml, rels_xml


def inject_presentation(xml_text: str, slide_count: int) -> str:
    slide_ids = "".join(
        f'<p:sldId id="{255 + idx}" r:id="rId{5 + idx}"/>' for idx in range(1, slide_count + 1)
    )
    if "<p:sldIdLst>" in xml_text:
        return re.sub(r"<p:sldIdLst>.*?</p:sldIdLst>", f"<p:sldIdLst>{slide_ids}</p:sldIdLst>", xml_text, flags=re.S)
    return xml_text.replace("<p:sldSz ", f"<p:sldIdLst>{slide_ids}</p:sldIdLst><p:sldSz ", 1)


def inject_presentation_rels(xml_text: str, slide_count: int) -> str:
    rels = "".join(
        f'<Relationship Id="rId{5 + idx}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/slide" Target="slides/slide{idx}.xml"/>'
        for idx in range(1, slide_count + 1)
    )
    if rels in xml_text:
        return xml_text
    return xml_text.replace("</Relationships>", rels + "</Relationships>")


def inject_content_types(xml_text: str, slide_count: int) -> str:
    updated = xml_text
    if 'Extension="png"' not in updated:
        updated = updated.replace(
            '<Default Extension="jpeg" ContentType="image/jpeg"/>',
            '<Default Extension="jpeg" ContentType="image/jpeg"/><Default Extension="png" ContentType="image/png"/>',
            1,
        )
    slide_overrides = "".join(
        f'<Override PartName="/ppt/slides/slide{idx}.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slide+xml"/>'
        for idx in range(1, slide_count + 1)
    )
    if "/ppt/slides/slide1.xml" in updated:
        updated = re.sub(
            r'(<Override PartName="/docProps/core\.xml" ContentType="application/vnd\.openxmlformats-package\.core-properties\+xml"/>)',
            slide_overrides + r"\1",
            updated,
            count=1,
        )
    else:
        updated = updated.replace(
            '<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/>',
            slide_overrides + '<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/>',
            1,
        )
    return updated


def build_package() -> None:
    if not TEMPLATE_PATH.exists():
        raise SystemExit(f"Missing PowerPoint template created by the app: {TEMPLATE_PATH}")
    for image in SCREENSHOTS:
        if not image.exists():
            raise SystemExit(f"Missing screenshot: {image}")

    slides: list[tuple[str, str]] = [
        build_title_slide(),
        build_image_slide("Run Navigation & Overview", "Current viewer screenshot", SCREENSHOTS[0], "rId2"),
        build_image_slide("Spectra Workflow", "Current viewer screenshot", SCREENSHOTS[1], "rId2"),
        build_image_slide("Hyperspectral Workflow", "Current viewer screenshot", SCREENSHOTS[2], "rId2"),
        build_summary_slide(),
    ]

    base_files: dict[str, bytes] = {}
    with zipfile.ZipFile(TEMPLATE_PATH, "r") as src:
        for info in src.infolist():
            base_files[info.filename] = src.read(info.filename)

    base_files["[Content_Types].xml"] = inject_content_types(base_files["[Content_Types].xml"].decode("utf-8"), len(slides)).encode("utf-8")
    base_files["ppt/presentation.xml"] = inject_presentation(base_files["ppt/presentation.xml"].decode("utf-8"), len(slides)).encode("utf-8")
    base_files["ppt/_rels/presentation.xml.rels"] = inject_presentation_rels(base_files["ppt/_rels/presentation.xml.rels"].decode("utf-8"), len(slides)).encode("utf-8")

    for idx, (slide_xml, rels_xml) in enumerate(slides, start=1):
        base_files[f"ppt/slides/slide{idx}.xml"] = slide_xml.encode("utf-8")
        base_files[f"ppt/slides/_rels/slide{idx}.xml.rels"] = rels_xml.encode("utf-8")

    for image in SCREENSHOTS:
        base_files[f"ppt/media/{image.name}"] = image.read_bytes()

    OUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    with zipfile.ZipFile(OUT_PATH, "w", compression=zipfile.ZIP_DEFLATED) as dst:
        for name, data in base_files.items():
            dst.writestr(name, data)


if __name__ == "__main__":
    build_package()
    print(OUT_PATH)
