from pathlib import Path
import hashlib, json, struct, subprocess, zipfile, xml.etree.ElementTree as ET
import uharfbuzz as hb
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'apps/web/public/brand'
OUT.mkdir(parents=True, exist_ok=True)
FONT = ROOT / 'apps/web/public/fonts/CrimsonPro-Regular.ttf'
DATA = FONT.read_bytes()
TT = TTFont(FONT)
GLYPHS = TT.getGlyphSet()
FACE = hb.Face(DATA)
HB = hb.Font(FACE)
HB.scale = (FACE.upem, FACE.upem)
hb.ot_font_set_funcs(HB)
MARK = ET.parse(ROOT / 'apps/web/public/brand-concepts/reference.svg').getroot()[0].attrib['d']

def text_path(text, size, x, baseline):
    buf = hb.Buffer(); buf.add_str(text); buf.guess_segment_properties()
    hb.shape(HB, buf, {'kern': True, 'liga': True})
    scale = size / FACE.upem
    pen = SVGPathPen(GLYPHS)
    for info, pos in zip(buf.glyph_infos, buf.glyph_positions):
        transform = (scale, 0, 0, -scale, x + pos.x_offset * scale, baseline - pos.y_offset * scale)
        GLYPHS[TT.getGlyphOrder()[info.codepoint]].draw(TransformPen(pen, transform))
        x += pos.x_advance * scale
    return pen.getCommands(), x

def svg(width, height, body):
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="{width}" height="{height}" viewBox="0 0 {width} {height}" role="img" aria-label="Scholion Bible">{body}</svg>\n'

def mark(ink): return f'<path fill="{ink}" d="{MARK}"/>'
for name, ink in [('mark', '#282c30'), ('mark-inverse', '#ffffff')]:
    (OUT / f'{name}.svg').write_text(svg(64, 64, mark(ink)))
major, end = text_path('Scholion', 58, 72, 69)
minor, end = text_path('Bible', 38, end + 11, 69)
width = round(end + 4, 2)
for name, ink in [('wordmark', '#282c30'), ('wordmark-inverse', '#ffffff')]:
    (OUT / f'{name}.svg').write_text(svg(width, 96, f'<g transform="translate(0 18) scale(.875)">{mark(ink)}</g><path fill="{ink}" d="{major} {minor}"/>'))
icon = svg(64, 64, f'<rect width="64" height="64" fill="#282c30"/><g transform="translate(7 9) scale(.78)">{mark("#ffffff")}</g>')
(OUT / 'app-icon.svg').write_text(icon)
favicon = svg(64, 64, f'<rect width="64" height="64" rx="11" fill="#fafaf8"/>{mark("#282c30")}')
(OUT / 'favicon.svg').write_text(favicon)

def render(source, dest, width):
    subprocess.run(['rsvg-convert', '-w', str(width), str(source), '-o', str(dest)], check=True)
for size in [192, 512]: render(OUT / 'app-icon.svg', OUT / f'app-icon-{size}.png', size)
render(OUT / 'app-icon.svg', OUT / 'apple-touch-icon.png', 180)
render(OUT / 'mark.svg', OUT / 'mark-512.png', 512)
render(OUT / 'mark-inverse.svg', OUT / 'mark-inverse-512.png', 512)
render(OUT / 'wordmark.svg', OUT / 'wordmark-1200.png', 1200)
render(OUT / 'wordmark-inverse.svg', OUT / 'wordmark-inverse-1200.png', 1200)
subprocess.run(['rsvg-convert', '-f', 'pdf', str(OUT / 'wordmark.svg'), '-o', str(OUT / 'wordmark.pdf')], check=True)
cache = ROOT / '.data-cache/brand-icons'; cache.mkdir(parents=True, exist_ok=True)
images = []
for size in [16, 32, 48]:
    file = cache / f'favicon-{size}.png'; render(OUT / 'favicon.svg', file, size); images.append((size, file.read_bytes()))
header = struct.pack('<HHH', 0, 1, len(images)); entries = b''; pixels = b''; offset = 6 + 16 * len(images)
for size, content in images:
    entries += struct.pack('<BBBBHHII', size, size, 0, 0, 1, 32, len(content), offset)
    pixels += content; offset += len(content)
(OUT / 'favicon.ico').write_bytes(header + entries + pixels)
(OUT / 'LICENSE.txt').write_text('Original Scholion Bible brand artwork by Corey Haines, CC BY 4.0. https://creativecommons.org/licenses/by/4.0/\nWordmark outlines derived from Crimson Pro (SIL Open Font License 1.1). The font license is in apps/web/public/fonts/crimsonpro-OFL.txt.\n')
(OUT / 'CrimsonPro-OFL.txt').write_bytes((ROOT / 'apps/web/public/fonts/crimsonpro-OFL.txt').read_bytes())
(OUT / 'README.txt').write_text('Scholion Bible / The reference mark\nApproved direction C, 6 December 2026.\nUse mark.svg or wordmark.svg on light backgrounds; inverse versions on dark backgrounds. SVG wordmarks are outlined and require no installed font. PNG exports are transparent. App icons use the inverse mark on solid ink. Preserve proportions; minimum standalone mark size 16px. Leave at least 1/4 of the mark width clear around the mark. Do not add gradients, shadows, outlines, or extra colors to the mark.\n')
archive = OUT / 'scholion-bible-logo-kit.zip'
with zipfile.ZipFile(archive, 'w', zipfile.ZIP_DEFLATED) as bundle:
    for file in sorted(OUT.iterdir()):
        if file.is_file() and file != archive:
            info = zipfile.ZipInfo(file.name, (2026, 12, 6, 0, 0, 0)); info.compress_type = zipfile.ZIP_DEFLATED
            bundle.writestr(info, file.read_bytes())
manifest_path = ROOT / 'data/sources.json'; manifest = json.loads(manifest_path.read_text())
source = next(source for source in manifest['sources'] if source['id'] == 'scholion-brand')
source['title'] = 'Scholion Bible reference-mark identity'
source['notes'] = 'Direction C (The reference mark), selected by Corey on 6 December 2026. Original one-ink mark; wordmarks are outlined Crimson Pro letterforms. Export packaging retains CC BY 4.0 and the font attribution.'
source['files'] = [{'path': str(file.relative_to(ROOT)), 'sha256': hashlib.sha256(file.read_bytes()).hexdigest()} for file in sorted(OUT.iterdir()) if file.is_file()]
manifest_path.write_text(json.dumps(manifest, ensure_ascii=False, sort_keys=True, indent=2) + '\n')
print(f'Built {len(source["files"])} brand files, including outlined wordmarks and a deterministic logo kit.')
