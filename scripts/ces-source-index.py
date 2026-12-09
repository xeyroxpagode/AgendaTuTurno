"""Indexa fuentes CES realmente extraídas, sin interpretar ni certificar video/audio."""
import hashlib
import json
from pathlib import Path
import subprocess

ROOT = Path(__file__).resolve().parents[1]
SOURCES = ROOT / '.tmp/ces-campaign-01/sources'
OUT = ROOT / '.pcs/design/ces-sources.json'


def sha(path):
    with path.open('rb') as stream:
        return hashlib.file_digest(stream, 'sha256').hexdigest()


def main():
    records = []
    for path in sorted(SOURCES.rglob('annotation.json')):
        annotation = json.loads(path.read_text(encoding='utf-8'))['annotation']
        directory = path.parent
        probe = json.loads(subprocess.check_output([
            'ffprobe', '-v', 'error', '-show_entries', 'format=duration:stream=codec_name,width,height,sample_rate',
            '-of', 'json', str(directory / 'recording.mp4'),
        ]))
        records.append({
            'source_id': 'SRC-LAMASIMPORTANTE' if directory.name == 'LAMASIMPORTANTE' else 'SRC-HEX-' + annotation['id'],
            'type': 'audiovisual-annotation',
            'location': directory.relative_to(ROOT).as_posix(),
            'annotationId': annotation['id'],
            'durationMs': annotation['durationMs'],
            'videoOffsetMs': annotation.get('videoOffsetMs', 0),
            'transcriptSource': annotation['transcript'].get('source'),
            'transcriptModel': annotation['transcript'].get('model'),
            'keyframes': [{'index': frame['index'], 'annotationMs': frame['t'], 'file': frame['file']} for frame in annotation.get('keyframes', [])],
            'probe': probe,
            'files': [{'name': file.name, 'bytes': file.stat().st_size, 'sha256': sha(file)} for file in [path, directory / 'recording.mp4', directory / 'audio.wav', directory / 'summary.md']],
            'verification': {'extracted': True, 'metadataProbed': True, 'perceptualReview': 'PENDING', 'continuousVideo': 'NOT_RUN', 'audioListening': 'NOT_RUN'},
        })
    OUT.write_text(json.dumps({'schemaVersion': 1, 'sources': records}, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    print(f'{len(records)} fuentes indexadas en {OUT}')


if __name__ == '__main__':
    main()
