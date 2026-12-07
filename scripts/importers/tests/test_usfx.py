import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from usfx import parse_usfx


class UsfxTests(unittest.TestCase):
    def parse(self, content):
        raw = f'<usfx><book id="JOS"><toc level="2">Joshua</toc>{content}</book></usfx>'.encode()
        return parse_usfx(raw, {'JOS'})[0]['chapters'][21]

    def test_keeps_both_parts_of_repeated_verse_labels(self):
        rows = self.parse('<c id="21"/><p><v id="44"/>First section.<v id="44"/>Second section.<v id="45"/>Last.</p>')
        self.assertEqual(len(rows), 2)
        self.assertEqual(rows[0]['text'], 'First section. Second section.')
        self.assertEqual(rows[0]['sourceSegments'], 2)

    def test_preserves_source_ranges_letters_notes_and_word_markup(self):
        rows = self.parse('<c id="21"/><p><v id="1-2"/><w lemma="example">First</w> words.<f>Source note.</f><v id="2a"/>Added line.<v id="3"/>Third.</p>')
        self.assertEqual([r['anchor'] for r in rows], ['1-2', '2a', '3'])
        self.assertEqual(rows[0]['verseEnd'], 2)
        self.assertEqual(rows[0]['text'], 'First words.')
        self.assertEqual(rows[0]['footnotes'], ['Source note.'])
        self.assertEqual(rows[1]['verse'], 2)

    def test_omits_non_scripture_material_without_losing_verse_words(self):
        rows = self.parse('<p sfm="ip">Introduction.</p><c id="21"/><s>Section title</s><p><v id="1"/>One<nd> Name</nd>.<figure>Image credit</figure><ve/><v id="2"/>Two.</p>')
        self.assertEqual(rows[0]['text'], 'One Name.')
        self.assertEqual(rows[0]['headings'], ['Section title'])
        self.assertEqual(rows[1]['text'], 'Two.')

    def test_rejects_unrecognized_verse_labels(self):
        with self.assertRaisesRegex(ValueError, 'Unsupported source verse label'):
            self.parse('<c id="21"/><v id="unknown"/>Text.')


if __name__ == '__main__':
    unittest.main()
