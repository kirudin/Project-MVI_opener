"""Exercise the actual frozen Windows server; synthetic data never enters the ZIP."""
import json
from pathlib import Path
import socket
import subprocess
import sys
import tempfile
import time
import urllib.parse
import urllib.request

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'tests'))
from test_delay_plans import write_fixture


def stop_server(proc):
    if proc.poll() is None:
        # PyInstaller onefile owns a child process. Terminating only its parent
        # leaves the server (and its Windows log handle) alive.
        subprocess.run(['taskkill', '/PID', str(proc.pid), '/T', '/F'],
                       check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        proc.wait(timeout=10)


def main():
    package = Path(sys.argv[1]).resolve()
    for name in ('AFMQuickViewer.exe', 'AFMQuickViewerServer.exe'):
        assert (package / name).read_bytes()[:2] == b'MZ', name
    with tempfile.TemporaryDirectory(prefix='afm-exe-smoke-') as temp:
        root = Path(temp) / 'mixed plans 한글'
        manifest = write_fixture(root)
        # Same filename in a legacy root Plan and a current folder Plan.
        legacy = json.loads(manifest.read_text())
        legacy.pop('schema_version')
        for entry in legacy['measurements']:
            name = entry.pop('spectrum_file')
            (root / name).write_bytes((manifest.parent / name).read_bytes())
            entry['saved'] = {'filename': name, 'path': f'C:\\old\\{name}', 'row_count': 5}
        (root / 'synthetic_plan-legacy.json').write_text(json.dumps(legacy))
        current = json.loads(manifest.read_text())
        current.update(schema_version=3, repeat={'mode': 'point', 'count': 1})
        for entry in current['measurements']:
            entry.update(point_index=entry['index'], repeat_index=1)
        manifest.write_text(json.dumps(current))
        changed = manifest.parent / 'synthetic_delaylim_spectrum0001.txt'
        changed.write_text(changed.read_text().replace('0\t1000\t1\t1', '0\t1000\t999\t1'))
        (root / 'synthetic.txt').write_text('XScanRange: 8\nYScanRange: 4\n'
            'AFMSpectrumDescBegin\nFileName: afmspectrum0000.txt\nAFMSpectrumDescEnd\n')
        (root / 'afmspectrum0000.txt').write_text('#Wavenumber (1/cm)\tPiF (V)\n800\t0.1\n810\t0.2\n')
        for number, axis in ((1, 'Scanner-Z (nm)'), (2, 'Bias (V)')):
            name = f'afmspectrum{number:04d}.txt'
            with (root / 'synthetic.txt').open('a') as metadata:
                metadata.write(f'AFMSpectrumDescBegin\nFileName: {name}\n'
                               'SpectrumType: ForceVsDistance\nAFMSpectrumDescEnd\n')
            (root / name).write_text(f'#s\tSignal (V)\t{axis}\tFvD Region (rgn)\n'
                                    '0\t1\t0\t-1\n1\t2\t1\t-1\n2\t3\t1\t0\n3\t4\t0\t0\n')
        with socket.socket() as sock:
            sock.bind(('127.0.0.1', 0))
            port = sock.getsockname()[1]
        url = f'http://127.0.0.1:{port}'

        def get(path):
            with urllib.request.urlopen(url + path, timeout=10) as response:
                return response.read().decode('utf-8')

        with (Path(temp) / 'server.log').open('w+') as log:
            proc = subprocess.Popen([str(package / 'AFMQuickViewerServer.exe'), '--port', str(port)],
                                    cwd=package, stdout=log, stderr=log)
            try:
                deadline = time.monotonic() + 45
                while True:
                    if proc.poll() is not None:
                        raise RuntimeError(f'Frozen server exited: {proc.returncode}')
                    try:
                        html = get('/')
                        break
                    except OSError:
                        if time.monotonic() > deadline:
                            raise
                        time.sleep(.25)
                assert 'v0.9.0' in html
                assert 'open-spectral-run-button' not in html
                get('/api/set-dataset?dir=' + urllib.parse.quote(str(root)))
                summary = json.loads(get('/api/summary'))
                assert summary['run_count'] == 1, summary
                run = summary['runs'][0]
                assert len(run['delay_plans']) == 2
                assert run['spectrum_count'] == 13
                afm = next(r for r in run['spectra'] if r['name'] == 'afmspectrum0000.txt')
                assert afm['measurement_kind'] == 'spectrum' and 'plan_path' not in afm
                assert 'value="force_distance"' in html and 'id="fd-axis"' in html
                for number, axis in ((1, 'Scanner-Z (nm)'), (2, 'Bias (V)')):
                    record = next(r for r in run['spectra'] if r['name'] == f'afmspectrum{number:04d}.txt')
                    assert record['measurement_kind'] == 'force_distance'
                    data = json.loads(get('/api/text-data?path=' + urllib.parse.quote(record['path'])))
                    assert data['x_label'] == axis and data['x_index'] == 2
                    assert [r[2] for r in data['rows']] == [0, 1, 1, 0]
                    assert [(s['start'], s['end']) for s in data['fd_segments']] == [(0, 2), (2, 4)]
                    assert data['preferred_series'] == ['Signal (V)']
                for path, value in (('synthetic_plan-legacy.json', 1), ('synthetic_plan-1/plan.json', 999)):
                    plan = json.loads(get('/api/delay-plan?path=' + urllib.parse.quote(path)))
                    assert plan['saved_count'] == 5
                    assert plan['points'][0]['data']['series'][0]['values'][0] == value
                print('PASS: frozen Windows server, portable assets, Unicode path, AFM ownership, '
                      'legacy/current Plans, duplicate-basename isolation, Z/Bias sweep axes and segments')
            except BaseException:
                stop_server(proc)
                log.seek(0)
                print(log.read())
                raise
            finally:
                stop_server(proc)


if __name__ == '__main__':
    main()
