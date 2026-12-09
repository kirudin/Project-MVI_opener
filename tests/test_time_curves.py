import importlib.util
import sys
import tempfile
import unittest
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import viewer_server as viewer


class CurveParsingTests(unittest.TestCase):
    def test_delay_metadata_masks_and_repeated_points(self):
        with tempfile.TemporaryDirectory() as temp:
            path = Path(temp) / 'curve.txt'
            path.write_text(';DelayLim Spectrum\n;Time zero (um) : 50188\n#Delay (ps)\tPosition (um)\tGenLockin R\tValid:GenLockin R\n2\t50488\t4\t1\n0\t50188\t999\t0\n0\t50188\t8\t1\n')
            data = viewer.parse_text_table(path)
            self.assertEqual(data['measurement_kind'], 'time_resolved')
            self.assertEqual(data['x_label'], 'Delay (ps)')
            self.assertEqual(data['preferred_series'], ['GenLockin R'])
            self.assertEqual(data['series'][0]['valid'], [True, False, True])
            self.assertEqual([row[0] for row in data['rows']], [2, 0, 0])
            self.assertEqual(data['metadata']['Time zero (um)'], '50188')

    def test_sampling_diagnostics_do_not_merge_observations(self):
        headers = ['Delay (ps)', 'Position (um)']
        rows = [[3, 450], [2, 300], [2, 300], [2.5, 375], [0, 0], [0, 0]]
        d = viewer.diagnose_delay_sampling(headers, rows, {'Time zero (um)': '0', 'um per ps': '150', 'Actual data points': '6'})
        self.assertEqual(d['duplicate_extra_count'], 2)
        self.assertEqual(d['trailing_duplicate_extra_count'], 1)
        self.assertEqual(d['reversal_data_rows'], [4, 5])
        self.assertEqual(d['direction'], 'mixed')
        self.assertFalse(d['uniform_nonzero_spacing'])
        self.assertEqual(d['conversion_max_error_ps'], 0)
        self.assertTrue(d['point_count_matches'])
        self.assertEqual(d['duplicate_groups'][0]['data_rows'], [2, 3])

    def test_delay_rejects_truncated_and_nonfinite_axis_rows(self):
        with tempfile.TemporaryDirectory() as temp:
            for index, row in enumerate(['1\t2', 'nan\t2\t3', 'text\t2\t3']):
                path = Path(temp) / f'bad{index}.txt'
                path.write_text('#Delay (ps)\tPosition (um)\tR\n' + row)
                with self.assertRaises(ValueError):
                    viewer.parse_text_table(path)

    def test_nonfinite_signal_is_json_null_and_invalid(self):
        import json
        with tempfile.TemporaryDirectory() as temp:
            path = Path(temp) / 'missing.txt'
            path.write_text('#Delay (ps)\tPosition (um)\tR\tValid:R\n0\t0\tnan\t1\n')
            result = viewer.parse_text_table(path)
            self.assertEqual(result['series'][0]['values'], [None])
            self.assertEqual(result['series'][0]['valid'], [False])
            json.dumps(result, allow_nan=False)

    def test_standard_spectrum_and_seconds(self):
        with tempfile.TemporaryDirectory() as temp:
            for header, kind, unit in [('Wavenumber (cm-1)', 'spectrum', 'cm-1'), ('s', 'time_series', 's')]:
                path = Path(temp) / (kind + '.txt')
                path.write_text(f'#{header}\tPiFM (V)\n1\t0.002\n2\t0.003\n')
                data = viewer.parse_text_table(path)
                self.assertEqual(data['measurement_kind'], kind)
                self.assertEqual(data['x_unit'], unit)
                self.assertEqual(data['series'][0]['values'], [0.002, 0.003])

    def test_local_wse2_dataset(self):
        folder = Path(__file__).resolve().parents[1] / 'test_data/20260923_WSe2_MoOCl2_UF'
        if not folder.exists():
            self.skipTest('Local research test dataset not installed')
        viewer.set_data_dir(folder)
        records = [item for run in viewer.build_run_summary()['runs'] for item in run['spectra']]
        orphan_run = next(run for run in viewer.build_run_summary()['runs'] if run['id'] == 'WSe2_800_6080000')
        self.assertEqual(len(orphan_run['spectra']), 2)
        self.assertFalse(orphan_run['primary_images'] or orphan_run['hidden_images'])
        delay = [item for item in records if item['measurement_kind'] == 'time_resolved']
        self.assertEqual(len(delay), 76)
        self.assertEqual(sum(item['measurement_kind'] == 'force_distance' for item in records), 3)
        for item in records:
            payload = viewer.parse_text_table(folder / item['path'])
            self.assertTrue(payload['rows'])
            self.assertEqual(payload['measurement_kind'], item['measurement_kind'])
            self.assertTrue(all(len(row) == len(payload['headers']) for row in payload['rows']))
        sample = viewer.parse_text_table(folder / 'WSe2_810_6140013_delaylim_spectrum0003.txt')
        self.assertEqual(len(sample['rows']), 249)
        self.assertEqual(len(set(row[0] for row in sample['rows'])), 247)
        for row in sample['rows']:
            self.assertAlmostEqual(row[0], (row[1] - 50188) / 150, places=8)

    def test_pifm_spectrum_regression(self):
        root = Path(__file__).resolve().parents[1]
        folder = root / 'test_data/260318_PtSe2_hBN'
        old_path = root / 'backup_versions/timecurves_20260925/viewer_server.py'
        if not folder.exists() or not old_path.exists():
            self.skipTest('Local dataset/baseline not installed')
        spec = importlib.util.spec_from_file_location('baseline_spectra', old_path)
        old = importlib.util.module_from_spec(spec)
        sys.modules[spec.name] = old
        spec.loader.exec_module(old)
        viewer.set_data_dir(folder)
        records = [item for run in viewer.build_run_summary()['runs'] for item in run['spectra']]
        self.assertEqual(len(records), 1212)
        for item in records:
            self.assertEqual(item['measurement_kind'], 'spectrum')
            actual = viewer.parse_text_table(folder / item['path'])
            expected = old.parse_text_table(folder / item['path'])
            for key in ['headers', 'rows', 'preferred_series', 'x_index']:
                self.assertEqual(actual[key], expected[key], item['name'])
            for a, b in zip(actual['series'], expected['series']):
                for key in ['name', 'index', 'values']:
                    self.assertEqual(a[key], b[key], item['name'])

    def test_pifm_hyperspectral_regression(self):
        root = Path(__file__).resolve().parents[1]
        folder = root / 'test_data/250327-PtSe2'
        old_path = root / 'backup_versions/timecurves_20260925/viewer_server.py'
        if not folder.exists() or not old_path.exists():
            self.skipTest('Local dataset/baseline not installed')
        spec = importlib.util.spec_from_file_location('baseline_viewer', old_path)
        old = importlib.util.module_from_spec(spec)
        sys.modules[spec.name] = old
        spec.loader.exec_module(old)
        old.set_data_dir(folder)
        viewer.set_data_dir(folder)
        actual = viewer.build_run_summary()
        self.assertEqual(actual, old.build_run_summary())
        count = 0
        for run in actual['runs']:
            for item in run['hyperspectral']:
                path = folder / item['path']
                self.assertEqual(viewer.parse_hyperspectral_preview(path, 0), old.parse_hyperspectral_preview(path, 0))
                self.assertEqual(viewer.parse_hyperspectral_trace(path, 0, 0), old.parse_hyperspectral_trace(path, 0, 0))
                count += 1
        self.assertEqual(count, 36)

if __name__ == '__main__':
    unittest.main()
