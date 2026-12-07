import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from usfm import parse_usfm


class UsfmTests(unittest.TestCase):
    def test_word_marker_separator_does_not_split_possessives(self):
        books = parse_usfm('\\id JHN\n\\c 3\n\\v 16 \\w world|x=1\\w*’\\w s|x=1\\w* people')
        self.assertEqual(books[0]['chapters'][3][0]['text'], 'world’s people')

    def test_alignment_metadata_is_not_scripture(self):
        source = r'''\id JHN
\h John
\toc2 John
\c 1
\p
\v 1 \zaln-s |x-strong="G0001"\*\w First|x-occurrence="1"\w* words.\zaln-e\*
\v 2 Second \add supplied\add* words.\f + \fr 1:2 \ft Source note.\f*
'''
        chapter = parse_usfm(source)[0]['chapters'][1]
        self.assertEqual(chapter[0]['text'], 'First words.')
        self.assertEqual(chapter[1]['text'], 'Second supplied words.')
        self.assertEqual(chapter[1]['footnotes'], ['1:2 Source note.'])

    def test_keeps_source_ranges_and_lettered_verses(self):
        chapter = parse_usfm('\\id JHN\n\\c 1\n\\v 1-2 Both.\n\\v 2a Addition.\n')[0]['chapters'][1]
        self.assertEqual([row['anchor'] for row in chapter], ['1-2', '2a'])


if __name__ == '__main__':
    unittest.main()
