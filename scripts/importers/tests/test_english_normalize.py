import copy
import sys
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from english_normalize import normalize, word_counts


class NormalizeTests(unittest.TestCase):
    def test_boundary_merge_preserves_words_and_notes(self):
        data = [{'code': '3JN', 'chapters': {1: [{'verse': 14, 'anchor': '14', 'text': 'See you.'}, {'verse': 15, 'anchor': '15', 'text': 'Peace.', 'footnotes': ['Note']} ]}}]
        before = word_counts(data)
        system, notes = normalize(data, {'id': 'fbv', 'license': 'CC-BY-SA-4.0'}, [{'code': '3JN', 'verseCounts': [14]}])
        self.assertEqual(system, 'kjv')
        self.assertEqual(word_counts(data), before)
        self.assertEqual(next(r for r in data[0]['chapters'][1] if r['verse'] == 14)['footnotes'], ['Note'])
        self.assertEqual(len(notes), 1)

    def test_nd_keeps_its_source_coordinates_and_wording(self):
        data = [{'code': 'GEN', 'chapters': {1: [{'verse': 1, 'anchor': '1', 'text': 'In the beginning.'}]}}]
        before = copy.deepcopy(data)
        system, _ = normalize(data, {'id': 'glw', 'license': 'CC-BY-ND-4.0'}, [{'code': 'GEN', 'verseCounts': [31]}])
        self.assertEqual(system, 'source')
        self.assertEqual(data, before)

    def test_lettered_source_verses_are_not_collapsed(self):
        data = [{'code': 'DAN', 'chapters': {3: [{'verse': 50, 'anchor': '50a', 'text': 'Words.'}]}}]
        system, _ = normalize(data, {'id': 'dra', 'license': 'Public Domain'}, [{'code': 'DAN', 'verseCounts': [21, 49, 30]}])
        self.assertEqual(system, 'source')
        self.assertEqual(data[0]['chapters'][3][0]['anchor'], '50a')


if __name__ == '__main__':
    unittest.main()
