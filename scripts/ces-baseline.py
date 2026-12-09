"""Checkpoint no destructivo de archivos ya modificados (sin secretos ni Git writes)."""
import hashlib
import json
from pathlib import Path
import shutil
import subprocess

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / '.tmp/ces-campaign-01/baseline'


def git(*args):
    return subprocess.check_output(['git', *args], cwd=ROOT).decode('utf-8').strip()


def main():
    if OUT.exists():
        raise SystemExit('Baseline existente: no sobrescribir.')
    OUT.mkdir(parents=True)
    names = subprocess.check_output([
        'git', 'ls-files', '-z', '--modified', '--others', '--exclude-standard',
    ], cwd=ROOT).decode('utf-8').split('\0')
    files = []
    for name in sorted(set(filter(None, names))):
        path = ROOT / name
        if not path.is_file() or name == 'scripts/ces-baseline.py':
            continue
        if not path.resolve().is_relative_to(ROOT.resolve()) or path.is_symlink():
            raise SystemExit(f'Ruta fuera del root/enlace: {name}')
        if path.name.startswith('.env') or path.suffix in ('.credential', '.secret') or path.name == 'credentials.json':
            raise SystemExit('Secreto en selección: checkpoint bloqueado')
        data = path.read_bytes()
        target = OUT / 'files' / name
        target.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(path, target)
        files.append({'path': name, 'sha256': hashlib.sha256(data).hexdigest(), 'bytes': len(data)})
    manifest = {
        'root': str(ROOT), 'branch': git('branch', '--show-current'),
        'head': git('rev-parse', 'HEAD'), 'remote': git('remote', 'get-url', 'origin'),
        'status': git('status', '--short'), 'files': files,
        'limitation': 'Copia local ignorada, no backup externo. No restaurar automáticamente. No incluye secretos/config ignorada.',
    }
    (OUT / 'manifest.json').write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding='utf-8')
    subprocess.run(['git', 'diff', '--binary', '--output=' + str(OUT / 'preexisting.patch')], cwd=ROOT, check=True)
    print(f'Baseline: {len(files)} archivos; {OUT}')


if __name__ == '__main__':
    main()
