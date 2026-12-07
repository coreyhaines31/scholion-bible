EXTRA_BOOKS = [
    ('TOB', 'Tobit', 'tobit'), ('JDT', 'Judith', 'judith'),
    ('WIS', 'Wisdom of Solomon', 'wisdom'), ('SIR', 'Sirach', 'sirach'),
    ('BAR', 'Baruch', 'baruch'), ('LJE', 'Letter of Jeremiah', 'letter-of-jeremiah'),
    ('1MA', '1 Maccabees', '1-maccabees'), ('2MA', '2 Maccabees', '2-maccabees'),
    ('3MA', '3 Maccabees', '3-maccabees'), ('4MA', '4 Maccabees', '4-maccabees'),
    ('1ES', '1 Esdras', '1-esdras'), ('2ES', '2 Esdras', '2-esdras'),
    ('MAN', 'Prayer of Manasseh', 'prayer-of-manasseh'),
    ('S3Y', 'Prayer of Azariah', 'prayer-of-azariah'),
    ('SUS', 'Susanna', 'susanna'), ('BEL', 'Bel and the Dragon', 'bel-and-the-dragon'),
    ('PS2', 'Psalm 151', 'psalm-151'), ('PSS', 'Psalms of Solomon', 'psalms-of-solomon'),
    ('ESG', 'Esther (Greek)', 'esther-greek'), ('DAG', 'Daniel (Greek)', 'daniel-greek'),
    ('LAO', 'Epistle to the Laodiceans', 'laodiceans'),
]


def all_books(canon):
    extra = [
        {'code': code, 'name': name, 'slug': slug, 'order': index + 67,
         'testament': 'DC', 'chapters': 0, 'verseCounts': []}
        for index, (code, name, slug) in enumerate(EXTRA_BOOKS)
    ]
    return [*canon, *extra]


def edition_books(data, definitions):
    by_code = {book['code']: book for book in definitions}
    output = []
    for source in data:
        base = by_code[source['code']]
        chapters = source['chapters']
        last = max(chapters)
        counts = [max((row.get('verseEnd', row['verse']) for row in chapters.get(ch, [])), default=0) for ch in range(1, last + 1)]
        anchors = {str(ch): [row['anchor'] for row in rows] for ch, rows in chapters.items() if any(row['anchor'] != str(row['verse']) for row in rows)}
        output.append({**base, 'chapters': last, 'verseCounts': counts, **({'anchors': anchors} if anchors else {})})
    return output
