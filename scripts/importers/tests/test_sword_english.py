import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from sword_english import verse_markup


class SwordMarkupTests(unittest.TestCase):
    def test_notes_and_titles_are_not_scripture(self):
        row = verse_markup('<title>Heading</title>In the <w lemma="strong:H7225">beginning</w><note>Or, at first.</note>.', 'OSIS')
        self.assertEqual(row, {'text': 'In the beginning.', 'footnotes': ['Or, at first.'], 'headings': ['Heading']})

    def test_quote_milestones_do_not_close_outer_quotes(self):
        row = verse_markup('<q marker="“">He said <q sID="q1" marker="‘"/>Come<q eID="q1" marker="’"/>.</q>', 'OSIS')
        self.assertEqual(row['text'], '“He said ‘Come’.”')

    def test_gbf_footnotes_are_preserved_separately(self):
        row = verse_markup('The Word<RF>A translator note<Rf> was with God.', 'GBF')
        self.assertEqual(row['text'], 'The Word was with God.')
        self.assertEqual(row['footnotes'], ['A translator note'])

    def test_gbf_heading_is_not_part_of_a_verse(self):
        row = verse_markup('<TS1>A heading<Ts>In the beginning.', 'GBF')
        self.assertEqual(row, {'text': 'In the beginning.', 'headings': ['A heading']})


if __name__ == '__main__':
    unittest.main()
