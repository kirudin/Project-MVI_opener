import json
from pathlib import Path
import tempfile
import unittest

import viewer_server as viewer


class ForceDistanceTests(unittest.TestCase):
    def test_z_axis_segments_and_invalid_signal(self):
        with tempfile.TemporaryDirectory() as temp:
            path = Path(temp) / 'curve.txt'
            path.write_text('#s\tSignal (V)\tValid:Signal (V)\tScanner-Z (nm)\tFvD Region (rgn)\n'
                            '0\t1\t1\t0\t-1\n1\t2\t1\t2\t-1\n2\tnan\t1\t1\t0\n3\t4\t0\t0\t0\n')
            result = viewer.parse_text_table(path)
            self.assertEqual(result['measurement_kind'], 'force_distance')
            self.assertEqual((result['x_index'], result['x_label'], result['x_unit']), (3, 'Scanner-Z (nm)', 'nm'))
            self.assertEqual(result['preferred_series'], ['Signal (V)'])
            self.assertEqual(result['series'][0]['valid'], [True, True, False, False])
            self.assertEqual([(s['start'], s['end'], s['direction']) for s in result['fd_segments']], [(0, 2, 'increasing'), (2, 4, 'decreasing')])
            self.assertEqual([r[3] for r in result['rows']], [0, 2, 1, 0])
            json.dumps(result, allow_nan=False)

    def test_bias_and_time_fallback_do_not_invent_distance(self):
        for headers, label, unit, index in [
            (['s', 'R (V)', 'Bias (V)', 'FvD Region (rgn)'], 'Bias (V)', 'V', 2),
            (['s', 'R (V)', 'FvD Region (rgn)'], 'Time (s)', 's', 0),
        ]:
            axis = viewer.curve_axis(headers)
            self.assertEqual((axis['x_label'],axis['x_unit'],axis['x_index']), (label,unit,index))
        self.assertEqual(viewer.curve_axis(['s','R (V)'])['measurement_kind'], 'time_series')
        self.assertEqual(viewer.curve_axis(['Wavelength (nm)','PiF (V)'])['x_unit'], 'nm')

    def test_direction_changes_and_holds_preserve_each_row_once(self):
        rows = [[i, x, 0] for i, x in enumerate([0, 1, 1, 2, 1, 0, 0])]
        segments = viewer.force_distance_segments(rows, {'x_index':1,'fd_region_index':2})
        self.assertEqual([(s['start'],s['end']) for s in segments], [(0,4),(4,7)])
        self.assertEqual([i for s in segments for i in range(s['start'],s['end'])], list(range(7)))

    def test_malformed_or_nonfinite_sweep_axis_is_reported(self):
        with tempfile.TemporaryDirectory() as temp:
            for i, row in enumerate(['0\t1\t2', '0\t1\tnan\t0']):
                path=Path(temp)/f'bad{i}.txt'
                path.write_text('#s\tR (V)\tScanner-Z (nm)\tFvD Region (rgn)\n'+row)
                with self.assertRaises(ValueError): viewer.parse_text_table(path)

    def test_local_distance_and_bias_files(self):
        root=Path(__file__).resolve().parents[1]/'test_data/audit_261209_20261209/261209_WSe2_MoOCl2'
        if not root.exists(): self.skipTest('Local research data not installed')
        previous=viewer.DATA_DIR
        try:
            viewer.set_data_dir(root)
            runs=viewer.build_run_summary()['runs']
            files=[r for run in runs for r in run['spectra'] if r['measurement_kind']=='force_distance']
            self.assertEqual(len(files),11)
            self.assertEqual(sum(r['x_unit']=='nm' for r in files),5)
            self.assertEqual(sum(r['x_unit']=='V' for r in files),6)
            for record in files:
                data=viewer.parse_text_table(root/record['path'])
                self.assertEqual(data['x_label'],record['x_label'])
                self.assertEqual(sum(s['end']-s['start'] for s in data['fd_segments']),len(data['rows']))
                self.assertNotIn(data['x_label'], data['preferred_series'])
                self.assertNotIn('FvD Region (rgn)', data['preferred_series'])
                self.assertTrue(any(s['direction']=='decreasing' for s in data['fd_segments']))
        finally: viewer.set_data_dir(previous)
