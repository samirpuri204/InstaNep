#!/usr/bin/env python3
"""Generate the Nepali voiceover with ElevenLabs Eleven v4.

Key is read from ../.eleven_key and never written into any output artifact.
"""
from __future__ import annotations

import json
import pathlib
import subprocess
import sys
import urllib.error
import urllib.request

ROOT = pathlib.Path(__file__).resolve().parent
KEY = (ROOT / ".eleven_key").read_text().strip()
VOICE = "JBFqnCBsd6RMkjVDRZzb"  # George - Warm, Captivating Storyteller (premade)
MODEL = "eleven_v4"

SEGMENTS = [
    ("s1", "यो हो इन्स्टानेप। इन्स्टाग्राम, तर विज्ञापन बिना।"),
    ("s2", "यो असली इन्स्टाग्राम एप हो। यसले सिधै इन्स्टाग्रामको सर्भरसँग जोडिन्छ।"),
    ("s3", "फिड, रिल्स, स्टोरी, म्यासेज — सबै फिचर पहिले जस्तै चल्छ।"),
    ("s4", "एउटै परिवर्तन — विज्ञापन पूर्ण रूपमा बन्द।"),
    ("s5", "नाम, आइकन र रङ तपाईंको इच्छा अनुसार। बनाउने — समीर पुरी।"),
    ("s6", "इन्स्टानेप। तुम्रो इन्स्टाग्राम, तुम्रो नियम।"),
]

SETTINGS = {
    "stability": 0.42,
    "similarity_boost": 0.82,
    "style": 0.30,
    "use_speaker_boost": True,
}


def dur(path: pathlib.Path) -> float:
    out = subprocess.run(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration",
         "-of", "csv=p=0", str(path)],
        capture_output=True, text=True, check=True,
    ).stdout.strip()
    return round(float(out), 3)


def generate(text: str, dest: pathlib.Path) -> None:
    body = json.dumps({
        "text": text,
        "model_id": MODEL,
        "language_code": "ne",
        "voice_settings": SETTINGS,
    }).encode()
    req = urllib.request.Request(
        f"https://api.elevenlabs.io/v1/text-to-speech/{VOICE}?output_format=mp3_44100_128",
        data=body,
        headers={"xi-api-key": KEY, "Content-Type": "application/json"},
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=180) as resp:
            dest.write_bytes(resp.read())
    except urllib.error.HTTPError as exc:
        sys.exit(f"ElevenLabs {exc.code}: {exc.read().decode()[:400]}")


def main() -> None:
    out_dir = ROOT / "vo"
    out_dir.mkdir(exist_ok=True)
    meta = {"voice_id": VOICE, "model": MODEL, "language_code": "ne", "segments": []}
    for name, text in SEGMENTS:
        dest = out_dir / f"{name}.mp3"
        generate(text, dest)
        seconds = dur(dest)
        meta["segments"].append({"id": name, "ne": text, "file": str(dest.name), "seconds": seconds})
        print(f"{name}: {seconds:.3f}s  {dest.stat().st_size} bytes")
    (out_dir / "vo.json").write_text(json.dumps(meta, ensure_ascii=False, indent=2))
    print("total speech:", round(sum(s["seconds"] for s in meta["segments"]), 2), "s")


if __name__ == "__main__":
    main()
