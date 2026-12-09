import math
from pathlib import Path
import unittest
import viewer_server as viewer


class MarkerCoordinatesTests(unittest.TestCase):
    def test_center_inverse_rotation_and_screen_y(self):
        scan = dict(x_range=4, y_range=0.4, x_center=10, y_center=20, angle_deg=90)
        center = viewer.transform_position(scan, 10, 20)
        self.assertEqual((center['norm_x'], center['norm_y']), (0.5, 0.5))
        point = viewer.transform_position(scan, 9.9, 21)
        self.assertAlmostEqual(point['norm_x'], 0.75)
        self.assertAlmostEqual(point['norm_y'], 0.25)
        self.assertTrue(point['in_bounds'])
        outside = viewer.transform_position(scan, 0, 0)
        self.assertFalse(outside['in_bounds'])
        self.assertTrue(outside['norm_x'] < 0 or outside['norm_x'] > 1)
        self.assertIsNone(viewer.transform_position(scan, math.nan, 20))

    def test_real_rotated_grid_direction_and_center(self):
        fixture = Path(__file__).resolve().parents[1] / 'test_data/260318_PtSe2_hBN'
        if not fixture.is_dir():
            self.skipTest('Local research fixtures are not distributed')
        previous = viewer.DATA_DIR
        try:
            viewer.set_data_dir(fixture)
            directions, points, inside, opposite_inside, no_center_inside = [], 0, 0, 0, 0
            for run in viewer.build_run_summary()['runs']:
                scan = run['scan']
                # The 328-degree series contains axis-aligned grids with GridX indices.
                if scan.get('angle_deg') != 328:
                    continue
                grids = {}
                for spectrum in viewer.load_run_metadata(run['id']).get('spectra', {}).values():
                    if not all(key in spectrum for key in ('PositionX', 'PositionY')):
                        continue
                    x, y = float(spectrum['PositionX']), float(spectrum['PositionY'])
                    points += 1
                    inside += viewer.transform_position(scan, x, y)['in_bounds']
                    opposite_inside += viewer.transform_position({**scan, 'angle_deg': -328}, x, y)['in_bounds']
                    no_center_inside += viewer.transform_position({**scan, 'x_center': 0, 'y_center': 0}, x, y)['in_bounds']
                    if all(key in spectrum for key in ('GridID', 'GridX', 'GridY')):
                        grids.setdefault(spectrum['GridID'], {})[(int(spectrum['GridX']), int(spectrum['GridY']))] = (x, y)
                for grid in grids.values():
                    for (gx, gy), (x, y) in grid.items():
                        if (gx + 1, gy) in grid:
                            xx, yy = grid[gx + 1, gy]
                            error = (math.degrees(math.atan2(yy-y, xx-x)) - 328 + 180) % 360 - 180
                            directions.append(abs(error))
                for spectrum in run['spectra']:
                    if spectrum['position']:
                        self.assertTrue(spectrum['position']['in_bounds'])
                    if 'powerspectrum' in spectrum['name'].lower():
                        self.assertIsNone(spectrum['position'])
            self.assertGreater(len(directions), 100)
            self.assertLess(max(directions), 1e-6)
            self.assertGreater(inside / points, 0.99)
            self.assertLess(opposite_inside / points, 0.2)
            self.assertEqual(no_center_inside, 0)
        finally:
            viewer.set_data_dir(previous)
