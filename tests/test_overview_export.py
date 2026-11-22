import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch
import viewer_server as viewer


class OverviewExportTests(unittest.TestCase):
    def test_full_grid_retains_every_calibrated_pixel(self):
        raw = tuple(range(600))
        with tempfile.TemporaryDirectory() as temp:
            path = Path(temp) / 'synthetic.int'
            with patch.object(viewer, 'load_int_values', return_value=raw), \
                 patch.object(viewer, 'preferred_dimensions', return_value=(300, 2)), \
                 patch.object(viewer, 'load_run_metadata', return_value={}), \
                 patch.object(viewer, 'get_channel_calibration', return_value=(0.5, -3, 'nm')):
                preview = viewer.parse_int_preview(path)
                full = viewer.parse_int_preview(path, full_resolution=True)
            self.assertLess(preview.width, 300)
            self.assertEqual((full.width, full.height), (300, 2))
            self.assertEqual(full.values, [value * 0.5 - 3 for value in raw])
            self.assertEqual(full.unit, 'nm')
