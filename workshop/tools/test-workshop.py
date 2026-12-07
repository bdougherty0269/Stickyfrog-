import importlib.util
import json
from pathlib import Path
import subprocess
import tempfile
import threading
import unittest
import urllib.error
import urllib.request

spec = importlib.util.spec_from_file_location('workshop', Path(__file__).with_name('workshop.py'))
w = importlib.util.module_from_spec(spec)
spec.loader.exec_module(w)

class WorkshopTests(unittest.TestCase):
    def test_profiles_are_distinct_and_demo_only(self):
        configs = [w.configuration(p) for p in ['stickyfrog', 'rigwatch', 'frantic-frog']]
        self.assertEqual(len({c['demo_firebase'] for c in configs}), 3)
        self.assertTrue(all(c['demo_firebase'].startswith('demo-') for c in configs))
        for c in configs:
            self.assertEqual(w.profile(c)['emulators']['firestore']['host'], '127.0.0.1')

    def test_detects_cross_project_identity_and_privileged_token_without_printing_it(self):
        with tempfile.TemporaryDirectory() as d:
            p = Path(d)
            payload = w.base64.urlsafe_b64encode(json.dumps({'role': 'service_role'}).encode()).decode().rstrip('=')
            (p/'index.html').write_text('const config={projectId:"stickyfrog-official"}; const key="eyJtest.'+payload+'.signature";')
            c = dict(w.configuration('rigwatch'), repository=None)
            r = w.doctor(p, c)
            self.assertFalse(r['ok'])
            self.assertEqual({x['type'] for x in r['findings']}, {'unexpected_firebase_project','privileged_jwt'})
            self.assertNotIn(payload, json.dumps(r))

    def test_preview_blocks_secrets_traversal_and_network(self):
        with tempfile.TemporaryDirectory() as d:
            p = Path(d); (p/'index.html').write_text('<html>Preview</html>'); (p/'.env').write_text('private')
            c = w.configuration('rigwatch')
            server = w.http.server.ThreadingHTTPServer(('127.0.0.1', 0), w.preview_handler(p, c))
            thread = threading.Thread(target=server.serve_forever, daemon=True); thread.start()
            base = 'http://127.0.0.1:'+str(server.server_port)
            try:
                with urllib.request.urlopen(base) as r:
                    self.assertIn("connect-src 'none'", r.headers['Content-Security-Policy'])
                    self.assertIn("worker-src 'none'", r.headers['Content-Security-Policy'])
                    self.assertIn(b'Preview',r.read())
                for path in ['/.env','/.git/config','/../.env','/%2e%2e/.env','/workshop/projects.json']:
                    with self.assertRaises(urllib.error.HTTPError) as e: urllib.request.urlopen(base+path)
                    self.assertEqual(e.exception.code,404)
            finally: server.shutdown(); server.server_close(); thread.join()

    def test_backup_restores_refs_and_rejects_dirty_source(self):
        with tempfile.TemporaryDirectory() as d:
            p=Path(d); root=p/'repo'; root.mkdir()
            w.run('git','init',cwd=root)
            w.run('git','config','user.email','test@example.invalid',cwd=root)
            w.run('git','config','user.name','Workshop Test',cwd=root)
            (root/'index.html').write_text('original')
            w.run('git','add','.',cwd=root); w.run('git','commit','-m','baseline',cwd=root)
            result=w.backup(root,p/'backup')
            self.assertIn('passed',result['restore'])
            (root/'index.html').write_text('changed')
            with self.assertRaises(ValueError): w.backup(root,p/'dirty-backup')
            with self.assertRaises(ValueError): w.backup(root,root/'backup')

if __name__=='__main__': unittest.main()
