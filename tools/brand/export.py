from datetime import datetime, timezone
from pathlib import Path
import hashlib
import html
import json
import os
import re
import subprocess
import zipfile

from fontTools.ttLib import TTFont
from PIL import Image
from outlines import Outlines, fmt

ROOT = Path(__file__).resolve().parents[2]
PUBLIC = ROOT / "apps/web/public"
OUT = PUBLIC / "brand"
PREVIEW = Path(os.environ.get("SCHOLION_BRAND_PREVIEW", "/tmp/scholion-colophon-preview"))
INK, PAPER, FOREST = "#282C30", "#FAFAF8", "#252D27"
STAMP = (2026, 12, 6, 0, 0, 0)
ENV = {**os.environ, "SOURCE_DATE_EPOCH": str(int(datetime(*STAMP, tzinfo=timezone.utc).timestamp()))}
PREVIEW.mkdir(parents=True, exist_ok=True)
path = re.search(r'colophonPath\s*=\s*"([^"]+)"', (ROOT / "apps/web/src/lib/brand.ts").read_text()).group(1)


def svg(body, title, width=64, height=64):
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="{fmt(width)}" height="{fmt(height)}" viewBox="0 0 {fmt(width)} {fmt(height)}" role="img" aria-labelledby="title"><title id="title">{html.escape(title)}</title>{body}</svg>\n'


def render(source, target, width=None, format="png"):
    args = ["rsvg-convert", "--format", format, "--output", str(target)]
    if width:
        args.extend(["--width", str(width)])
    subprocess.run([*args, str(source)], check=True, env=ENV)


crimson = TTFont(PUBLIC / "fonts/CrimsonPro-Regular.ttf")
instrument = TTFont(PUBLIC / "fonts/InstrumentSans-Regular.ttf")
letters = Outlines()
end = letters.text(crimson, "SCHOLION", 32, 64, 30, 1.8)
letters.text(instrument, "BIBLE", 9, 65, 48, 2.4)
for suffix, color in [("", INK), ("-inverse", PAPER)]:
    (OUT / f"mark{suffix}.svg").write_text(svg(f'<path fill="{color}" d="{path}"/>', "Scholion Bible colophon"))
    body = f'<g fill="{color}"><path transform="translate(0 3) scale(.8)" d="{path}"/>{letters.svg_paths()}</g>'
    (OUT / f"wordmark{suffix}.svg").write_text(svg(body, "Scholion Bible", end + 4, 56))
    render(OUT / f"mark{suffix}.svg", OUT / f"mark{suffix}-512.png", 512)
    render(OUT / f"wordmark{suffix}.svg", OUT / f"wordmark{suffix}-1200.png", 1200)

icon = f'<rect width="512" height="512" fill="{FOREST}"/><path fill="{PAPER}" transform="translate(64 64) scale(6)" d="{path}"/>'
(OUT / "app-icon.svg").write_text(svg(icon, "Scholion Bible", 512, 512))
for size in [192, 512]:
    render(OUT / "app-icon.svg", OUT / f"app-icon-{size}.png", size)
render(OUT / "app-icon.svg", OUT / "apple-touch-icon.png", 180)
favicon = f'<rect width="64" height="64" rx="14" fill="{FOREST}"/><path fill="{PAPER}" d="{path}"/>'
(OUT / "favicon.svg").write_text(svg(favicon, "Scholion Bible"))
render(OUT / "favicon.svg", PREVIEW / "favicon-master.png", 256)
Image.open(PREVIEW / "favicon-master.png").save(OUT / "favicon.ico", format="ICO", sizes=[(16, 16), (32, 32), (48, 48), (64, 64)])
for size in [16, 32]:
    render(OUT / "favicon.svg", PREVIEW / f"favicon-{size}.png", size)
render(OUT / "wordmark.svg", OUT / "wordmark.pdf", format="pdf")
subprocess.run(["pdftoppm", "-png", "-singlefile", "-scale-to-x", "1200", "-scale-to-y", "-1", str(OUT / "wordmark.pdf"), str(PREVIEW / "wordmark-pdf")], check=True)

(OUT / "CrimsonPro-OFL.txt").write_bytes((PUBLIC / "fonts/crimsonpro-OFL.txt").read_bytes())
(OUT / "InstrumentSans-OFL.txt").write_bytes((PUBLIC / "fonts/instrumentsans-OFL.txt").read_bytes())
(OUT / "LICENSE.txt").write_text("Original Scholion Bible brand artwork by Corey Haines, CC BY 4.0. https://creativecommons.org/licenses/by/4.0/\nWordmark outlines derive from Crimson Pro and Instrument Sans under SIL Open Font License 1.1. The font notices are included in this folder.\n")
(OUT / "README.txt").write_text("Scholion Bible / The colophon\nDirection D, selected by Corey on 6 December 2026.\n\nFour turned page corners leave a cross in the negative space. Every mark uses one solid ink. The stacked wordmark uses outlined Crimson Pro capitals and an Instrument Sans Bible label, with no installed font dependency.\n\nUse mark.svg or wordmark.svg on light backgrounds and inverse versions on dark backgrounds. PNG wordmarks and standalone marks have transparent backgrounds. App icons use paper on a solid forest background. The favicon has optical sizing for 16px use.\n\nMinimum standalone mark size: 16px. Leave at least one quarter of the visible mark width clear around it. Preserve proportions. Do not add gradients, shadows, outlines, or extra colors inside the mark.\n\nRegenerate from the repository with tools/brand/export.py using the pinned Python requirements, rsvg-convert, and pdftoppm. The reading palette and brick accent are unchanged.\n")


def digest(file):
    return hashlib.sha256(file.read_bytes()).hexdigest()


files = sorted(p for p in OUT.iterdir() if p.is_file() and p.name not in ["ASSETS.json", "scholion-bible-logo-kit.zip"])
metadata = {
    "identity": "colophon", "selectedAt": "2026-12-06", "geometrySha256": hashlib.sha256(path.encode()).hexdigest(),
    "colors": {"ink": INK, "paper": PAPER, "iconBackground": FOREST, "readingAccent": "#823D39"},
    "fonts": [{"file": f"fonts/{name}", "sha256": digest(PUBLIC / "fonts" / name), "license": "OFL-1.1"} for name in ["CrimsonPro-Regular.ttf", "InstrumentSans-Regular.ttf"]],
    "files": [{"file": p.name, "sha256": digest(p)} for p in files],
}
(OUT / "ASSETS.json").write_text(json.dumps(metadata, indent=2) + "\n")
with zipfile.ZipFile(OUT / "scholion-bible-logo-kit.zip", "w", compression=zipfile.ZIP_DEFLATED) as archive:
    for file in [*files, OUT / "ASSETS.json"]:
        info = zipfile.ZipInfo(f"Scholion Bible/{file.name}", STAMP)
        info.compress_type = zipfile.ZIP_DEFLATED
        info.external_attr = 0o644 << 16
        archive.writestr(info, file.read_bytes())

manifest_file = ROOT / "data/sources.json"
manifest = json.loads(manifest_file.read_text())
brand = next(source for source in manifest["sources"] if source["id"] == "scholion-brand")
brand.update({
    "title": "Scholion Bible colophon identity",
    "attribution": "Scholion Bible, Corey Haines. Letterforms derived from Crimson Pro and Instrument Sans under OFL-1.1.",
    "notes": "Direction D (The colophon), selected by Corey on 6 December 2026. Original one-ink mark; wordmarks contain outlined letterforms. Export packaging retains CC BY 4.0 and both font notices.",
    "files": [{"path": p.relative_to(ROOT).as_posix(), "sha256": digest(p)} for p in sorted(OUT.iterdir()) if p.is_file()],
})
manifest_file.write_text(json.dumps(manifest, ensure_ascii=False, sort_keys=True, separators=(",", ":")) + "\n")
print(f"Exported and pinned {len(brand['files'])} colophon assets. Outlined wordmark: {fmt(end + 4)} × 56.")
