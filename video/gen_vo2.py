#!/usr/bin/env python3
"""Nepali voiceover for the InstaNep promo (ElevenLabs Eleven v4)."""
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

# id, Nepali line, English caption
SEGMENTS = [
    ("v1", "यो हो इन्स्टानेप — समीर पुरीले बनाएको निजी इन्स्टाग्राम।",
     "This is InstaNep — a private Instagram, built by Samir Puri."),
    ("v2", "यो असली इन्स्टाग्राम एप हो। यसले सिधै इन्स्टाग्रामको सर्भरसँग जोडिन्छ।",
     "It is the real Instagram app — talking straight to Instagram's servers."),
    ("v3", "फिड, रिल्स, स्टोरी, म्यासेज, भिडियो कल — सबै फिचर पहिले जस्तै चल्छ।",
     "Feed, Reels, Stories, DMs, video calls — every feature works as before."),
    ("v4", "एउटै परिवर्तन — विज्ञापन पूर्ण रूपमा बन्द।",
     "One change only — ads, completely blocked."),
    ("v5", "छिटो, हल्का र सफा — कुनै स्पोन्सर पोस्टले तपाईंलाई रोक्दैन।",
     "Fast, light, clean — no sponsored post ever interrupts you."),
    ("v6", "नाम, आइकन र रङ — तपाईंको इच्छा अनुसार मिलाउन सकिन्छ।",
     "Name, icon and colour — customised to whatever you want."),
    ("v7", "इन्स्टानेप। तपाईंको इन्स्टाग्राम, तपाईंको नियम।",
     "InstaNep. Your Instagram, your rules."),
]

SETTINGS = {"stability": 0.42, "similarity_boost": 0.82, "style": 0.30, "use_speaker_boost": True}


def dur(path: pathlib.Path) -> float:
    out = subprocess.run(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(path)],
        capture_output=True, text=True, check=True,
    ).stdout.strip()
    return round(float(out), 3)


def generate(text: str, dest: pathlib.Path) -> None:
    body = json.dumps({
        "text": text, "model_id": MODEL, "language_code": "ne", "voice_settings": SETTINGS,
    }).encode()
    req = urllib.request.Request(
        f"https://api.elevenlabs.io/v1/text-to-speech/{VOICE}?output_format=mp3_44100_128",
        data=body, headers={"xi-api-key": KEY, "Content-Type": "application/json"}, method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=180) as resp:
            dest.write_bytes(resp.read())
    except urllib.error.HTTPError as exc:
        sys.exit(f"ElevenLabs {exc.code}: {exc.read().decode()[:400]}")


def main() -> None:
    out = ROOT / "remotion" / "public" / "audio"
    out.mkdir(parents=True, exist_ok=True)
    meta = []
    for name, ne, en in SEGMENTS:
        dest = out / f"{name}.mp3"
        generate(ne, dest)
        seconds = dur(dest)
        meta.append({"id": name, "ne": ne, "en": en, "file": f"audio/{name}.mp3", "seconds": seconds})
        print(f"{name} {seconds:5.2f}s  {en}")
    (ROOT / "remotion" / "public" / "audio" / "vo.json").write_text(
        json.dumps(meta, ensure_ascii=False, indent=2))
    print("speech total", round(sum(m["seconds"] for m in meta), 2))


if __name__ == "__main__":
    main()
