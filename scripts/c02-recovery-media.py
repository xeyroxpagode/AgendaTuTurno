"""Evidencia local reproducible: muestreo visual de las dos revisiones autorizadas.

No transcribe audio ni certifica visionado continuo. Solo lee fuentes Hex;
escribe derivados ignorados dentro de .tmp/ del workspace.
"""

import json
import math
from pathlib import Path
import subprocess

from PIL import Image, ImageDraw


ROOT = Path(__file__).resolve().parents[1]
SOURCE = Path.home() / "AppData/Local/hex/annotations"
REVIEWS = {
    "hex01": "1796263966813-9c33502f28ba8057980aef68e540e39e",
    "hex02": "1796264535498-ea7c74a4f5250208a55c293eb4c50e0d",
}
STEP = 5


def main():
    for label, review_id in REVIEWS.items():
        source = SOURCE / f"{review_id}.hexannotation"
        annotation = json.loads((source / "annotation.json").read_text(encoding="utf-8"))["annotation"]
        out = ROOT / ".tmp/c02-recovery" / label
        out.mkdir(parents=True, exist_ok=True)
        subprocess.run([
            "ffmpeg", "-v", "error", "-y", "-i", str(source / "recording.mp4"),
            "-vf", f"fps=1/{STEP},scale=600:-1", str(out / "sample-%03d.jpg"),
        ], check=True)
        files = sorted(out.glob("sample-*.jpg"))
        offset = annotation.get("videoOffsetMs", 0) / 1000
        for start in range(0, len(files), 12):
            batch = files[start:start + 12]
            sheet = Image.new("RGB", (1800, 360 * math.ceil(len(batch) / 3)), "#202020")
            draw = ImageDraw.Draw(sheet)
            for index, file in enumerate(batch):
                x, y = (index % 3) * 600, (index // 3) * 360
                with Image.open(file) as image:
                    sheet.paste(image, (x, y + 24))
                # fps chooses the first frame near the interval center (2.5 s).
                time = (start + index + 0.5) * STEP + offset
                draw.text((x + 8, y + 6), f"{label} video sample ~{time:07.3f}s annotation", fill="white")
            sheet.save(out / f"sheet-{start // 12 + 1:02d}.jpg", quality=90)
        transcript = annotation["transcript"]
        (out / "transcript.json").write_text(json.dumps({
            "source": str(source),
            "durationMs": annotation["durationMs"],
            "videoOffsetMs": annotation.get("videoOffsetMs", 0),
            "transcriptSource": transcript.get("source"),
            "model": transcript.get("model"),
            "segments": transcript["segments"],
            "text": transcript["text"],
            "keyframes": annotation["keyframes"],
            "limitation": "Muestreo cada 5 s; no escucha de audio ni video continuo. Timestamps de muestras aproximados.",
        }, ensure_ascii=False, indent=2), encoding="utf-8")
        print(f"{label}: {len(files)} muestras, {math.ceil(len(files) / 12)} hojas; {out}")


if __name__ == "__main__":
    main()
