from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.boundsPen import BoundsPen
from fontTools.misc.transform import Transform

def fmt(value):
    result = f'{value:.4f}'.rstrip('0').rstrip('.')
    return '0' if result in ('', '-0') else result

def kerning(font, left, right):
    if not right or 'GPOS' not in font:
        return 0
    table = font['GPOS'].table
    indices = set()
    for record in table.FeatureList.FeatureRecord:
        if record.FeatureTag == 'kern':
            indices.update(record.Feature.LookupListIndex)
    total = 0
    for index in sorted(indices):
        lookup = table.LookupList.Lookup[index]
        for original in lookup.SubTable:
            sub = original.ExtSubTable if lookup.LookupType == 9 and original.ExtensionLookupType == 2 else original
            kind = original.ExtensionLookupType if lookup.LookupType == 9 else lookup.LookupType
            if kind != 2 or left not in sub.Coverage.glyphs:
                continue
            if sub.Format == 1:
                pairset = sub.PairSet[sub.Coverage.glyphs.index(left)]
                pair = next((p for p in pairset.PairValueRecord if p.SecondGlyph == right), None)
                if pair and pair.Value1:
                    total += getattr(pair.Value1, 'XAdvance', 0)
            elif sub.Format == 2:
                first = sub.ClassDef1.classDefs.get(left, 0)
                second = sub.ClassDef2.classDefs.get(right, 0)
                record = sub.Class1Record[first].Class2Record[second]
                if record.Value1:
                    total += getattr(record.Value1, 'XAdvance', 0)
    return total

class Outlines:

    def __init__(self):
        self.paths = []
        self.bounds = None

    def glyph(self, font, char, size, x, baseline):
        cmap = font.getBestCmap()
        glyph_name = cmap[ord(char)]
        glyphset = font.getGlyphSet()
        scale = size / font['head'].unitsPerEm
        transform = Transform(scale, 0, 0, -scale, x, baseline)
        pen = SVGPathPen(glyphset, ntos=fmt)
        glyphset[glyph_name].draw(TransformPen(pen, transform))
        d = pen.getCommands()
        if d:
            self.paths.append(d)
        bounds_pen = BoundsPen(glyphset)
        glyphset[glyph_name].draw(TransformPen(bounds_pen, transform))
        b = bounds_pen.bounds
        if b:
            self.bounds = b if self.bounds is None else (min(self.bounds[0], b[0]), min(self.bounds[1], b[1]), max(self.bounds[2], b[2]), max(self.bounds[3], b[3]))
        return font['hmtx'][glyph_name][0] * scale

    def text(self, font, text, size, x, baseline, letter_spacing):
        cmap = font.getBestCmap()
        scale = size / font['head'].unitsPerEm
        for i, char in enumerate(text):
            advance = self.glyph(font, char, size, x, baseline)
            kern = kerning(font, cmap[ord(char)], cmap[ord(text[i + 1])]) if i + 1 < len(text) else 0
            x += advance + kern * scale + letter_spacing
        return x

    def svg_paths(self):
        return ''.join(('<path d="' + d + '"/>' for d in self.paths))
