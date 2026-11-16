#!/usr/bin/env python3
"""Procedural soundtrack + sound design for the InstaNep promo.

Everything is synthesised from first principles (no sample packs):
warm additive pad, sub pulse, sparse ticks, whooshes, risers, impacts.
"""
from __future__ import annotations

import math
import pathlib
import wave

import numpy as np

SR = 44100
DUR = 43.2
OUT = pathlib.Path(__file__).resolve().parent / "remotion" / "public" / "audio" / "bed.wav"
N = int(SR * DUR)
rng = np.random.default_rng(11)


def midi(m: float) -> float:
    return 440.0 * 2 ** ((m - 69) / 12)


CHORDS = [
    [50, 57, 62, 65, 69],   # Dm9
    [46, 53, 58, 62, 65],   # Bbmaj7
    [41, 48, 53, 57, 60],   # Fmaj9-ish
    [48, 55, 60, 64, 67],   # C
    [50, 57, 62, 65, 69],
    [46, 53, 58, 62, 65],
    [41, 48, 53, 57, 60],
    [48, 55, 60, 64, 67],
]
CHORD_LEN = DUR / len(CHORDS)


def env_ad(n: int, attack: float, release: float) -> np.ndarray:
    a = int(attack * SR)
    r = int(release * SR)
    e = np.ones(n)
    if a > 0:
        e[:a] = np.linspace(0, 1, a) ** 1.6
    if r > 0 and r < n:
        e[-r:] = np.linspace(1, 0, r) ** 1.6
    return e


def additive_pad() -> np.ndarray:
    out = np.zeros((2, N))
    for ci, chord in enumerate(CHORDS):
        start = int(ci * CHORD_LEN * SR)
        length = int((CHORD_LEN + 0.9) * SR)
        length = min(length, N - start)
        if length <= 0:
            continue
        t = np.arange(length) / SR
        block = np.zeros((2, length))
        for ni, note in enumerate(chord):
            f = midi(note)
            for det, pan in ((-0.0016, 0.34), (0.0019, 0.66)):
                sig = np.zeros(length)
                for h in range(1, 7):
                    amp = 1.0 / (h ** 1.75)
                    sig += amp * np.sin(2 * np.pi * f * h * (1 + det) * t + h * 0.7)
                lfo = 0.72 + 0.28 * np.sin(2 * np.pi * (0.06 + 0.013 * ni) * t + ci)
                sig *= lfo
                block[0] += sig * (1 - pan)
                block[1] += sig * pan
        block *= env_ad(length, 1.9, 2.1)[None, :]
        # gentle movement
        block *= (0.9 + 0.1 * np.sin(2 * np.pi * 0.09 * t))[None, :]
        out[:, start:start + length] += block
    return out / (np.abs(out).max() + 1e-9)


def sub_pulse() -> np.ndarray:
    beat = 60 / 92.0
    out = np.zeros((2, N))
    t_all = np.arange(N) / SR
    for ci, chord in enumerate(CHORDS):
        f = midi(chord[0] - 24)
        seg_start = int(ci * CHORD_LEN * SR)
        seg_end = min(N, int((ci + 1) * CHORD_LEN * SR))
        if seg_end <= seg_start:
            continue
        t = np.arange(seg_end - seg_start) / SR
        env = 0.55 + 0.45 * np.exp(-((t % (beat * 2)) / 0.30) ** 2)
        sig = np.sin(2 * np.pi * f * t) * env
        out[0, seg_start:seg_end] += sig
        out[1, seg_start:seg_end] += sig
    out *= 0.5
    return out / (np.abs(out).max() + 1e-9)


def ticks() -> np.ndarray:
    out = np.zeros((2, N))
    beat = 60 / 92.0
    k = 0.0
    while k * (beat / 2) < DUR:
        pos = int(k * (beat / 2) * SR)
        ln = int(0.02 * SR)
        if pos + ln < N and k % 2 == 1:
            e = np.exp(-np.linspace(0, 9, ln))
            nz = rng.normal(0, 1, ln) * e
            nz = np.diff(np.concatenate([[0], nz]))
            pan = 0.3 if k % 4 == 1 else 0.7
            out[0, pos:pos + ln] += nz * (1 - pan)
            out[1, pos:pos + ln] += nz * pan
        k += 1
    return out / (np.abs(out).max() + 1e-9)


def sweep_noise(dur: float, lo: float, hi: float, shape: str = "whoosh") -> np.ndarray:
    n = int(dur * SR)
    nz = rng.normal(0, 1, n)
    # crude time-varying one-pole low-pass, processed in blocks
    out = np.zeros(n)
    cut = np.linspace(lo, hi, n)
    alpha = 1 - np.exp(-2 * np.pi * cut / SR)
    prev = 0.0
    step = 512
    for i in range(0, n, step):
        a = alpha[i]
        blk = nz[i:i + step]
        acc = np.empty_like(blk)
        for j, v in enumerate(blk):
            prev += a * (v - prev)
            acc[j] = prev
        out[i:i + step] = acc
    if shape == "whoosh":
        e = np.sin(np.linspace(0, math.pi, n)) ** 1.6
    else:  # riser
        e = np.linspace(0, 1, n) ** 2.2
    return (out / (np.abs(out).max() + 1e-9)) * e


def place(buf: np.ndarray, sig: np.ndarray, at: float, gain: float) -> None:
    s = int(at * SR)
    ln = min(sig.shape[1], N - s)
    if ln <= 0:
        return
    buf[:, s:s + ln] += sig[:, :ln] * gain


def mono_to_stereo(x: np.ndarray) -> np.ndarray:
    return np.vstack([x, x])


def build() -> np.ndarray:
    pad = additive_pad() * 0.34
    sub = sub_pulse() * 0.26
    tick = ticks() * 0.045
    mix = pad + sub + tick

    cuts = [5.6, 12.0, 19.6, 24.6, 31.0, 36.8]
    for c in cuts:
        w = sweep_noise(0.85, 220, 2600, "whoosh")
        place(mix, mono_to_stereo(w), c - 0.52, 0.085)

    r = sweep_noise(1.7, 150, 5200, "riser")
    place(mix, mono_to_stereo(r), 19.6 - 1.75, 0.075)

    # impacts at the two biggest beats
    for at, g in ((19.62, 0.42), (36.82, 0.30)):
        n = int(1.4 * SR)
        t = np.arange(n) / SR
        f = 62 * np.exp(-t * 2.4) + 34
        boom = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 2.6)
        click = rng.normal(0, 1, n) * np.exp(-t * 34) * 0.35
        sig = (boom + click)
        sig /= (np.abs(sig).max() + 1e-9)
        place(mix, mono_to_stereo(sig), at, g)

    # fade in / out
    fi = int(1.1 * SR)
    mix[:, :fi] *= np.linspace(0, 1, fi) ** 1.5
    fo = int(1.9 * SR)
    mix[:, -fo:] *= np.linspace(1, 0, fo) ** 1.3
    mix /= (np.abs(mix).max() + 1e-9)
    return mix * 0.82


def write_wav(path: pathlib.Path, data: np.ndarray) -> None:
    pcm = np.clip(data.T, -1, 1)
    pcm = (pcm * 32767).astype("<i2")
    with wave.open(str(path), "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(pcm.tobytes())


if __name__ == "__main__":
    OUT.parent.mkdir(parents=True, exist_ok=True)
    write_wav(OUT, build())
    print("wrote", OUT, OUT.stat().st_size, "bytes")
