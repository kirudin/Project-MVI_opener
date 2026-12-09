import json
import math
import sys
import tempfile
import unittest
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import delay_plans
import viewer_server as viewer


def write_fixture(root):
    """Synthetic rotated 3x2 serpentine grid; last point was never acquired."""
    root = Path(root)
    folder = root / 'synthetic_plan-1'
    folder.mkdir(parents=True, exist_ok=True)
    geometry = dict(x_center_um=10, y_center_um=20, x_range_um=8, y_range_um=4, angle_deg=90)
    shape = dict(type='grid', a=dict(u=.25, v=.25), b=dict(u=.75, v=.75), nx=3, ny=2)
    positions = []
    for u, v in [(.25,.25),(.5,.25),(.75,.25),(.75,.75),(.5,.75),(.25,.75)]:
        # Independently hand-derived +90-degree image -> scanner transform.
        positions.append(dict(x_um=10-(.5-v)*4, y_um=20+(u-.5)*8))
    measurements=[]
    for i, target in enumerate(positions[:5], 1):
        name=f'synthetic_delaylim_spectrum{i:04d}.txt'
        rows=[]
        for t in (0, 1, 1, 2, 3):
            valid=0 if i==3 and t==1 else 1
            rows.append(f'{t}\t{1000+t*150}\t{i+2*t}\t{valid}')
        (folder/name).write_text(';DelayLim Spectrum\n;VistaScanFile : synthetic.txt\n;Time zero (um) : 1000\n;um per ps : 150\n;Actual data points : 5\n#Delay (ps)\tPosition (um)\tR\tValid:R\n'+'\n'.join(rows)+'\n')
        measurements.append(dict(index=i,target=target,position=target,spectrum_file=name,
            incomplete=i==5,actual_points=5,requested_points=10,sampling_shortfall=i<5,
            saved={'path':f'C:\\old-location\\{name}'}))
    document=dict(schema_version=2,source={'recent_filename':'C:\\old-location\\synthetic.txt'},scan_file='synthetic.txt',
                  geometry=geometry,shapes=[shape],positions=positions,measurements=measurements,
                  channels=['R'],status={'phase':'stopped'})
    path=folder/'plan.json';path.write_text(json.dumps(document))
    return path


class PlanTests(unittest.TestCase):
    def setUp(self):
        self.previous=viewer.DATA_DIR
        self.temp=tempfile.TemporaryDirectory()
        self.root=Path(self.temp.name)
        self.path=write_fixture(self.root)

    def tearDown(self):
        viewer.set_data_dir(self.previous)
        self.temp.cleanup()

    def test_rotated_grid_serpentine_and_partial_plan(self):
        p=delay_plans.read_plan(self.path,self.root)
        self.assertEqual([(x['row'],x['col']) for x in p['points']],[(0,0),(0,1),(0,2),(1,2),(1,1),(1,0)])
        self.assertEqual(p['saved_count'],5)
        self.assertEqual(p['points'][-1]['status'],'missing')
        self.assertEqual(p['points'][4]['status'],'incomplete')
        self.assertAlmostEqual(p['points'][0]['position']['norm_x'],.25)
        self.assertAlmostEqual(p['points'][3]['position']['norm_y'],.75)
        self.assertFalse(p['issues'])

    def test_relocated_plan_summary_and_valid_masks(self):
        viewer.set_data_dir(self.root)
        summary=viewer.build_run_summary()
        self.assertEqual(summary['run_count'],1)
        run=summary['runs'][0]
        self.assertEqual(run['id'],'synthetic')
        self.assertEqual(run['spectrum_count'],5)
        self.assertEqual(run['hyperspectral_count'],1)
        self.assertTrue(all(x['path'].startswith('synthetic_plan-1/') for x in run['spectra']))
        data=delay_plans.plan_payload(self.path,self.root,viewer.parse_text_table)
        self.assertEqual(data['points'][2]['data']['series'][0]['valid'],[True,False,False,True,True])
        json.dumps(data,allow_nan=False)

    def test_bad_paths_missing_files_and_duplicate_index(self):
        doc=json.loads(self.path.read_text())
        doc['measurements'][0]['spectrum_file']='../outside.txt'
        doc['measurements'][1]['spectrum_file']='C:\\old\\secret.txt'
        doc['measurements'][2]['spectrum_file']='missing.txt'
        doc['measurements'].append(doc['measurements'][3])
        self.path.write_text(json.dumps(doc))
        p=delay_plans.read_plan(self.path,self.root)
        self.assertEqual(p['saved_count'],2)
        self.assertEqual(len(p['issues']),4)

    def make_legacy_plan(self):
        doc=json.loads(self.path.read_text())
        doc.pop('schema_version')
        for entry in doc['measurements']:
            original=self.path.parent/entry.pop('spectrum_file')
            name=f"point{entry['index']:03d}_repeat001.txt"
            (self.root/name).write_bytes(original.read_bytes())
            entry['saved']={'filename':name, 'path':f'D:\\old-location\\{name}',
                            'row_count':entry.pop('actual_points')}
        path=self.root/'synthetic_plan-legacy.json'
        path.write_text(json.dumps(doc))
        return path

    def test_legacy_plan_and_folder_plan_keep_same_named_curves_separate(self):
        legacy=self.make_legacy_plan()
        # Same basename, different Plan path and signal: never match by basename.
        doc=json.loads(self.path.read_text())
        entry=doc['measurements'][0]
        original=self.path.parent/entry['spectrum_file']
        entry['spectrum_file']='point001_repeat001.txt'
        original.rename(self.path.parent/entry['spectrum_file'])
        self.path.write_text(json.dumps(doc))
        curve=self.path.parent/entry['spectrum_file']
        curve.write_text(curve.read_text().replace('0\t1000\t1\t1','0\t1000\t999\t1'))
        individual=self.root/'individual.txt'
        individual.write_bytes((self.root/'point001_repeat001.txt').read_bytes())
        viewer.set_data_dir(self.root)
        run=viewer.build_run_summary()['runs'][0]
        self.assertEqual(len(run.get('delay_plans',[])),2)
        self.assertEqual(len(run['spectra']),11)
        self.assertEqual([r['path'] for r in run['spectra'] if not r.get('plan_path')],['individual.txt'])
        records={r['path']:r for r in run['spectra']}
        self.assertEqual(records['point001_repeat001.txt']['plan_path'],legacy.name)
        self.assertEqual(records['synthetic_plan-1/point001_repeat001.txt']['plan_path'],'synthetic_plan-1/plan.json')
        for path, expected in ((legacy,1),(self.path,999)):
            payload=delay_plans.plan_payload(path,self.root,viewer.parse_text_table)
            self.assertEqual(payload['points'][0]['data']['series'][0]['values'][0],expected)
            self.assertEqual(payload['points'][0]['actual_points'],5)
        self.assertEqual(delay_plans.read_plan(legacy,self.root)['label'],legacy.stem)

    def test_legacy_plan_missing_and_unsafe_paths_are_not_guessed(self):
        legacy=self.make_legacy_plan();doc=json.loads(legacy.read_text())
        for entry, name in zip(doc['measurements'],('../outside.txt',r'C:\old\curve.txt','missing.txt')):
            entry['saved']['filename']=name
        legacy.write_text(json.dumps(doc))
        plan=delay_plans.read_plan(legacy,self.root)
        self.assertEqual(plan['saved_count'],2)
        self.assertEqual(len(plan['issues']),3)
        doc['schema_version']=99;legacy.write_text(json.dumps(doc))
        self.assertRaises(ValueError,delay_plans.read_plan,legacy,self.root)

    def test_afm_spectra_use_declared_owner_and_axis_alongside_plans(self):
        self.make_legacy_plan()
        # AFMSpectrumDesc, not a naming guess, declares the owning image.
        (self.root/'synthetic.txt').write_text('XScanRange: 8\nYScanRange: 4\n'
            'AFMSpectrumDescBegin\nFileName: afmspectrum0000.txt\nAFMSpectrumDescEnd\n'
            'AFMSpectrumDescBegin\nFileName: afmspectrum0001.txt\nAFMSpectrumDescEnd\n')
        (self.root/'afmspectrum0000.txt').write_text('#Wavenumber (1/cm)\tPiF (V)\tValid:PiF\n800\t0.1\t1\n810\t0.2\t1\n')
        (self.root/'afmspectrum0001.txt').write_text('#s\tFM2 R (V)\n0\t0.3\n1\t0.4\n')
        # Even a Plan curve named afmspectrum is delay data if its header says so.
        doc=json.loads(self.path.read_text());entry=doc['measurements'][0]
        (self.path.parent/entry['spectrum_file']).rename(self.path.parent/'afmspectrum0000.txt')
        entry['spectrum_file']='afmspectrum0000.txt';self.path.write_text(json.dumps(doc))
        viewer.set_data_dir(self.root)
        summary=viewer.build_run_summary()
        self.assertEqual(summary['run_count'],1)
        run=summary['runs'][0];records={r['path']:r for r in run['spectra']}
        self.assertEqual(len(run['delay_plans']),2)
        self.assertEqual(records['afmspectrum0000.txt']['measurement_kind'],'spectrum')
        self.assertEqual(records['afmspectrum0001.txt']['measurement_kind'],'time_series')
        self.assertNotIn('plan_path',records['afmspectrum0000.txt'])
        plan_curve=records['synthetic_plan-1/afmspectrum0000.txt']
        self.assertEqual(plan_curve['measurement_kind'],'time_resolved')
        self.assertEqual(plan_curve['plan_path'],'synthetic_plan-1/plan.json')

    def test_reverse_corner_grid_and_mixed_shapes(self):
        g=delay_plans.read_plan(self.path,self.root)['geometry']
        layout, groups=delay_plans.shape_layout([
            {'type':'point','a':{'u':.5,'v':.5}},
            {'type':'grid','a':{'u':.8,'v':.8},'b':{'u':.2,'v':.2},'nx':2,'ny':2}],g)
        self.assertEqual([(p['row'],p['col']) for p in layout[1:]],[(1,1),(1,0),(0,0),(0,1)])
        self.assertEqual(groups[1]['start'],1)

    def test_bad_shape_mapping_still_preserves_curves(self):
        doc=json.loads(self.path.read_text());doc['positions'][0]['x_um']+=1
        self.path.write_text(json.dumps(doc))
        p=delay_plans.read_plan(self.path,self.root)
        self.assertEqual(p['groups'],[])
        self.assertEqual(p['saved_count'],5)
        self.assertIn('coordinates disagree',p['issues'][0])

    def test_negative_delay_sign_uses_recorded_axis(self):
        path=self.root/'negative.txt'
        path.write_text(';Time zero (um) : 1000\n;um per ps : 150\n#Delay (ps)\tPosition (um)\tR\n0\t1000\t1\n-1\t1150\t2\n')
        data=viewer.parse_text_table(path)
        self.assertEqual(data['delay_diagnostics']['conversion_sign_inferred'],-1)
        self.assertEqual(data['delay_diagnostics']['conversion_mismatch_data_rows'],[])
        self.assertEqual([r[0] for r in data['rows']],[0,-1])

    def test_schema_three_preserves_point_and_plan_repeats(self):
        original=json.loads(self.path.read_text())
        for mode in ('point','plan'):
            with self.subTest(mode=mode):
                doc=json.loads(json.dumps(original));doc['schema_version']=3
                doc['repeat']={'mode':mode,'count':2};measurements=[]
                for repeat in (1,2):
                    for entry in original['measurements']:
                        entry=dict(entry);point=entry['index']
                        content=(self.path.parent/entry['spectrum_file']).read_text()
                        name=f'point{point:03d}_repeat{repeat:03d}.txt'
                        if repeat==2:content=content.replace('0\t1000\t1\t1','0\t1000\t101\t1')
                        (self.path.parent/name).write_text(content)
                        entry.update(index=(point-1)*2+repeat if mode=='point' else (repeat-1)*6+point,
                                     point_index=point,repeat_index=repeat,spectrum_file=name)
                        measurements.append(entry)
                doc['measurements']=list(reversed(measurements))
                self.path.write_text(json.dumps(doc))
                plan=delay_plans.plan_payload(self.path,self.root,viewer.parse_text_table)
                self.assertFalse(plan['issues'])
                self.assertEqual(plan['total'],12);self.assertEqual(plan['saved_count'],10)
                self.assertEqual(len(plan['groups']),2)
                first, second=plan['points'][0],plan['points'][6]
                self.assertEqual(first['data']['series'][0]['values'][0],1)
                self.assertEqual(second['data']['series'][0]['values'][0],101)
                self.assertEqual(second['label'],'Point 1 · Repeat 2')
                self.assertEqual(second['point_index'],1);self.assertEqual(second['shape'],1)
                self.assertEqual(second['sequence_index'],2 if mode=='point' else 7)
                self.assertIsNone(plan['points'][11]['path'])

    def test_local_schema_three_reference(self):
        root=Path(__file__).resolve().parents[1]/'test_data/audit_261209_20261209/261209_WSe2_MoOCl2'
        if not root.exists(): self.skipTest('Local research data not installed')
        viewer.set_data_dir(root);summary=viewer.build_run_summary()
        self.assertFalse(summary.get('plan_issues'))
        self.assertEqual(summary['run_count'],11)
        plans=[p for run in summary['runs'] for p in run.get('delay_plans',[])]
        self.assertEqual([p['saved_count'] for p in plans],[80,1,160,76])
        self.assertEqual(sum(r['spectrum_count'] for r in summary['runs']),331)
        run=next(r for r in summary['runs'] if r['id']=='sample10009')
        point=next(r for r in run['spectra'] if r['name']=='point097_repeat001.txt')
        self.assertEqual(point['plan_point_index'],97)
        self.assertEqual(point['plan_path'],'sample10009_plan-1796786295263672400/plan.json')
        payload=delay_plans.plan_payload(root/point['plan_path'],root,viewer.parse_text_table)
        raw=(root/point['path']).read_text(encoding='latin-1').splitlines()
        first_data=next(i for i,line in enumerate(raw) if line.startswith('#Delay'))+1
        self.assertEqual(payload['points'][96]['data']['series'][0]['values'][0],float(raw[first_data].split('\t')[2]))
        self.assertEqual(len(payload['points'][96]['data']['rows']),167)

    def test_live_manifest_refresh_and_malformed_plan(self):
        viewer.set_data_dir(self.root)
        self.assertEqual(viewer.build_run_summary()['runs'][0]['delay_plans'][0]['phase'],'stopped')
        doc=json.loads(self.path.read_text());doc['status']['phase']='done';self.path.write_text(json.dumps(doc))
        self.assertEqual(viewer.build_run_summary()['runs'][0]['delay_plans'][0]['phase'],'done')
        bad=self.root/'bad';bad.mkdir();(bad/'plan.json').write_text('{')
        self.assertEqual(len(delay_plans.discover(self.root)[1]),1)

    def test_local_reference_plans(self):
        root=Path(__file__).resolve().parents[1]/'test_data/261207_WSe2_MoOCl2_angle_2'
        if not root.exists(): self.skipTest('Local research data not installed')
        plans, errors=delay_plans.discover(root)
        self.assertEqual(len(plans),17);self.assertFalse(errors)
        self.assertEqual(sum(p['saved_count'] for p in plans),32)
        viewer.set_data_dir(root)
        run=next(r for r in viewer.build_run_summary()['runs'] if r['id']=='sample10024')
        self.assertEqual(len(run['delay_plans']),6)
        self.assertEqual(sum(bool(r.get('plan_path')) for r in run['spectra']),12)
        self.assertEqual(sum(not r.get('plan_path') for r in run['spectra']),3)
        for plan in plans:
            self.assertFalse(plan['issues'])
            payload=delay_plans.plan_payload(root/plan['path'],root,viewer.parse_text_table)
            for point in payload['points']:
                if not point['path']:continue
                self.assertIsNotNone(point['position'])
                self.assertEqual(point['data']['measurement_kind'],'time_resolved')
                self.assertEqual(len(point['data']['rows']),point['actual_points'])
            json.dumps(payload,allow_nan=False)


if __name__=='__main__':unittest.main()
