import re
from html.parser import HTMLParser
from pathlib import Path, PurePosixPath
import zipfile

from pysword.modules import SwordModules

OSIS = 'Gen Exod Lev Num Deut Josh Judg Ruth 1Sam 2Sam 1Kgs 2Kgs 1Chr 2Chr Ezra Neh Esth Job Ps Prov Eccl Song Isa Jer Lam Ezek Dan Hos Joel Amos Obad Jonah Mic Nah Hab Zeph Hag Zech Mal Matt Mark Luke John Acts Rom 1Cor 2Cor Gal Eph Phil Col 1Thess 2Thess 1Tim 2Tim Titus Phlm Heb Jas 1Pet 2Pet 1John 2John 3John Jude Rev'.split()
EXTRA = {'Tob': 'TOB', 'Jdt': 'JDT', 'Wis': 'WIS', 'Sir': 'SIR', 'Bar': 'BAR', 'EpJer': 'LJE', '1Macc': '1MA', '2Macc': '2MA', '3Macc': '3MA', '4Macc': '4MA', '1Esd': '1ES', '2Esd': '2ES', 'PrMan': 'MAN', 'PrAzar': 'S3Y', 'Sus': 'SUS', 'Bel': 'BEL', 'AddPs': 'PS2', 'PsSol': 'PSS', 'AddEsth': 'ESG', 'DanGr': 'DAG', 'EpLao': 'LAO'}


class Markup(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.body, self.notes, self.headings, self.quotes = [], [], [], []
        self.capture = None
        self.depth = 0

    def append(self, text):
        (self.capture if self.capture is not None else self.body).append(text)

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag in ['note', 'title']:
            if self.capture is None:
                self.capture, self.kind = [], tag
            self.depth += 1
        elif tag in ['p', 'lb', 'div', 'l']:
            self.append(' ')
        elif tag == 'q' and attrs.get('marker'):
            self.append(attrs['marker'])
            if not attrs.get('sid') and not attrs.get('eid'):
                self.quotes.append(attrs['marker'])

    def handle_endtag(self, tag):
        if tag in ['note', 'title'] and self.capture is not None:
            self.depth -= 1
            if self.depth == 0:
                text = ' '.join(''.join(self.capture).split())
                (self.notes if self.kind == 'note' else self.headings).append(text)
                self.capture = None
        elif tag == 'q' and self.quotes:
            opener = self.quotes.pop()
            self.append({'“': '”', '‘': '’'}.get(opener, opener))

    def handle_startendtag(self, tag, attrs):
        self.handle_starttag(tag, attrs)
        if tag != 'q':
            self.handle_endtag(tag)

    def handle_data(self, data):
        self.append(data)


def verse_markup(raw, source_type):
    notes, headings = [], []
    if source_type == 'GBF':
        def note(match):
            parser = Markup()
            parser.feed(match[1])
            notes.append(' '.join(''.join(parser.body).split()))
            return ''
        raw = re.sub(r'<RF>(.*?)<Rf>', note, raw, flags=re.S)
        def heading(match):
            headings.append(' '.join(re.sub(r'<[^>]*>', '', match[1]).split()))
            return ''
        raw = re.sub(r'<TS\d*>(.*?)<Ts>', heading, raw, flags=re.S)
    parser = Markup()
    parser.feed(raw)
    row = {'text': ' '.join(''.join(parser.body).split())}
    if notes or parser.notes:
        row['footnotes'] = notes + parser.notes
    if headings or parser.headings:
        row['headings'] = headings + parser.headings
    return row


def parse_sword(path, module, canon, scratch):
    destination = Path(scratch) / module
    destination.mkdir(parents=True, exist_ok=True)
    with zipfile.ZipFile(path) as archive:
        for member in archive.infolist():
            name = PurePosixPath(member.filename)
            if name.is_absolute() or '..' in name.parts or (member.external_attr >> 16) & 0o170000 == 0o120000:
                raise ValueError('Unsafe SWORD archive path')
        archive.extractall(destination)
    manager = SwordModules([str(destination)])
    metadata = manager.parse_modules()[module]
    data_path = (destination / metadata['datapath']).resolve()
    if not data_path.is_relative_to(destination.resolve()):
        raise ValueError('SWORD data path escapes its archive')
    bible = manager.get_bible_from_module(module)
    codes = {osis: book['code'] for osis, book in zip(OSIS, canon)} | EXTRA
    output = []
    for books in bible.get_structure().get_books().values():
        for book in books:
            code = codes.get(book.osis_name)
            if not code:
                raise ValueError(f'Unknown SWORD book: {book.osis_name}')
            chapters = {}
            for chapter, length in enumerate(book.chapter_lengths, 1):
                raw = list(bible.get_iter(books=[book.name], chapters=[chapter], clean=False))
                if not any(raw):
                    continue
                if len(raw) != length:
                    raw = [bible.get(books=[book.name], chapters=[chapter], verses=[verse], clean=False) for verse in range(1, length + 1)]
                rows = [{'verse': verse, 'anchor': str(verse), **verse_markup(text, metadata.get('sourcetype'))} for verse, text in enumerate(raw, 1)]
                if any(row['text'] or row.get('footnotes') for row in rows):
                    chapters[chapter] = rows
            if chapters:
                output.append({'code': code, 'title': book.name, 'chapters': chapters})
    return output, metadata
