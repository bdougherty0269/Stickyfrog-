#!/usr/bin/env python3
"""Standard-library workshop commands. No cloud writes or credential discovery."""
import argparse
import base64
import functools
import hashlib
import http.server
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import tempfile
import urllib.parse
import urllib.request

REGISTRY = Path(__file__).resolve().parents[1] / 'projects.json'

def run(*args, cwd=None):
    return subprocess.check_output(args, cwd=cwd, text=True, stderr=subprocess.PIPE).strip()

def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()

def configuration(project, registry=REGISTRY):
    data = json.loads(Path(registry).read_text())['projects']
    config = data[project]
    if not config['demo_firebase'].startswith('demo-'):
        raise ValueError('Local Firebase must use a demo- project')
    for field in ['preview_port', 'firestore_port', 'auth_port']:
        ports = [x[field] for x in data.values()]
        if len(set(ports)) != len(ports):
            raise ValueError('Project port collision: ' + field)
    return config

def source_paths(root, config):
    paths = set(config['application_files'])
    try:
        paths.update(p for p in run('git', 'ls-files', cwd=root).splitlines()
                     if p.startswith('supabase/functions/') and p.endswith(('.ts', '.mjs', '.js')))
    except subprocess.CalledProcessError:
        pass
    for name in sorted(paths):
        path = root / name
        if path.is_file():
            if not path.resolve().is_relative_to(root.resolve()):
                raise ValueError('Source symlink escapes project')
            yield name, path

def doctor(root, config):
    findings = []
    missing = [p for p in config['application_files'] if not (root / p).is_file()]
    if missing:
        findings.append({'type': 'missing_application_files', 'paths': missing})
    expected = config['repository']
    if expected:
        try:
            remote = run('git', 'remote', 'get-url', 'origin', cwd=root)
            if remote not in [f'https://github.com/{expected}.git', f'https://github.com/{expected}', f'git@github.com:{expected}.git']:
                findings.append({'type': 'unexpected_repository'})
        except subprocess.CalledProcessError:
            findings.append({'type': 'missing_repository'})
    patterns = {
        'private_key': re.compile(r'-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----'),
        'github_token': re.compile(r'\b(?:gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{50,})'),
        'supabase_secret': re.compile(r'\bsb_secret_[A-Za-z0-9_-]{20,}'),
    }
    hashes = {}
    for name, path in source_paths(root, config):
        hashes[name] = digest(path)
        if path.suffix not in ['.html', '.js', '.mjs', '.ts', '.json', '.webmanifest']:
            continue
        content = path.read_text()
        for label, pattern in patterns.items():
            if pattern.search(content):
                findings.append({'type': label, 'path': name})
        for jwt in re.findall(r'eyJ[A-Za-z0-9_-]+\.([A-Za-z0-9_-]+)\.[A-Za-z0-9_-]+', content):
            try:
                payload = json.loads(base64.urlsafe_b64decode(jwt + '=' * (-len(jwt) % 4)))
                if payload.get('role') == 'service_role':
                    findings.append({'type': 'privileged_jwt', 'path': name})
            except (ValueError, UnicodeError):
                pass
        ids = set(re.findall(r'projectId\s*:\s*[\"\x27]([^\"\x27]+)', content))
        allowed = {config['production_firebase'], config['demo_firebase']}
        if ids - allowed:
            findings.append({'type': 'unexpected_firebase_project', 'path': name})
        hosts = set(re.findall(r'https://([a-z]+)\.supabase\.co', content))
        if hosts - {config['production_supabase']}:
            findings.append({'type': 'unexpected_supabase_project', 'path': name})
    return {'ok': not findings, 'findings': findings, 'application_sha256': hashes,
            'scope': 'Known credential patterns and configured project identities; not a full security audit.'}

def preview_handler(root, config):
    allowed = set(config['application_files'])
    start = config['application_files'][0]
    class Handler(http.server.SimpleHTTPRequestHandler):
        def __init__(self, *args, **kwargs):
            super().__init__(*args, directory=str(root), **kwargs)
        def do_GET(self):
            name = urllib.parse.unquote(urllib.parse.urlsplit(self.path).path).lstrip('/') or start
            file = root / name
            if name not in allowed or not file.is_file() or not file.resolve().is_relative_to(root.resolve()):
                self.send_error(404)
                return
            self.path = '/' + name
            super().do_GET()
        def do_HEAD(self):
            self.send_error(405)
        def end_headers(self):
            # External imports, APIs, analytics, frames, forms and workers cannot run.
            self.send_header('Content-Security-Policy', "default-src 'none'; script-src 'self' 'unsafe-inline' 'unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self' data:; media-src 'self' data: blob:; connect-src 'none'; worker-src 'none'; frame-src 'none'; form-action 'none'; base-uri 'none'")
            self.send_header('Cache-Control', 'no-store')
            self.send_header('X-Content-Type-Options', 'nosniff')
            super().end_headers()
        def log_message(self, format, *args):
            pass
    return Handler

def backup(root, destination):
    """Back up committed Git refs and verify a fresh restore; never touch production."""
    root, destination = root.resolve(), destination.resolve()
    if destination.is_relative_to(root):
        raise ValueError('Write backup outside the source repository')
    if run('git', 'status', '--porcelain', '--untracked-files=normal', cwd=root):
        raise ValueError('Commit or separately preserve working changes before backup')
    destination.mkdir(parents=True, exist_ok=False)
    bundle = destination / 'source.bundle'
    run('git', 'bundle', 'create', str(bundle), '--all', cwd=root)
    run('git', 'bundle', 'verify', str(bundle), cwd=root)
    refs = run('git', 'for-each-ref', '--format=%(refname) %(objectname)', cwd=root)
    with tempfile.TemporaryDirectory(prefix='workshop-restore-') as temporary:
        restored = Path(temporary) / 'restored.git'
        run('git', 'clone', '--mirror', str(bundle), str(restored))
        run('git', 'fsck', '--full', cwd=restored)
        if run('git', 'for-each-ref', '--format=%(refname) %(objectname)', cwd=restored) != refs:
            raise ValueError('Restored refs differ')
    receipt = {'bundle_sha256': digest(bundle), 'head': run('git', 'rev-parse', 'HEAD', cwd=root),
               'restore': 'passed: fresh mirror clone, git fsck and all refs match',
               'scope': 'Committed Git source only; excludes database rows, auth users, storage objects, secrets and phone data.'}
    (destination / 'receipt.json').write_text(json.dumps(receipt, indent=2) + '\n')
    return receipt

def verify_live(root, config):
    base = config['live_url']
    if not base or not base.startswith('https://bdougherty0269.github.io/'):
        raise ValueError('No approved production URL for this project')
    result = []
    for name in config['application_files']:
        if '/' in name or not (root / name).is_file():
            raise ValueError('Only registered top-level application files can be checked')
        request = urllib.request.Request(base + urllib.parse.quote(name) + '?workshop=' + digest(root / name)[:12], headers={'Cache-Control': 'no-cache'})
        with urllib.request.urlopen(request, timeout=30) as response:
            if not response.url.startswith(base):
                raise ValueError('Unexpected live redirect')
            remote_hash = hashlib.sha256(response.read()).hexdigest()
        result.append({'path': name, 'sha256': remote_hash, 'matches': remote_hash == digest(root / name)})
    return {'ok': all(x['matches'] for x in result), 'files': result, 'scope': 'Public static bytes only; no user actions or backend writes.'}

def profile(config):
    return {'firestore': {'rules': 'deny-all.rules'}, 'emulators': {
        'firestore': {'host': '127.0.0.1', 'port': config['firestore_port']},
        'auth': {'host': '127.0.0.1', 'port': config['auth_port']},
        'ui': {'enabled': False}, 'singleProjectMode': True}}

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('command', choices=['doctor', 'preview', 'backup', 'verify-live', 'profile'])
    parser.add_argument('project', choices=list(json.loads(REGISTRY.read_text())['projects']))
    parser.add_argument('--root', type=Path, default=Path.cwd())
    parser.add_argument('--output', type=Path)
    args = parser.parse_args()
    config = configuration(args.project)
    root = args.root.resolve()
    if args.command == 'profile':
        result = {'project_id': config['demo_firebase'], 'firebase': profile(config)}
    elif args.command == 'backup':
        if not args.output:
            parser.error('backup requires --output NEW_DIRECTORY')
        result = backup(root, args.output)
    else:
        checked = doctor(root, config)
        if not checked['ok']:
            print(json.dumps(checked, indent=2))
            raise SystemExit(1)
        if args.command == 'doctor':
            result = checked
        elif args.command == 'verify-live':
            result = verify_live(root, config)
        else:
            server = http.server.ThreadingHTTPServer(('127.0.0.1', config['preview_port']), preview_handler(root, config))
            print(f"Offline preview http://127.0.0.1:{config['preview_port']}/ — external services blocked; Ctrl-C to stop", flush=True)
            server.serve_forever()
            return
    print(json.dumps(result, indent=2))
    if result.get('ok') is False:
        raise SystemExit(1)

if __name__ == '__main__':
    main()
