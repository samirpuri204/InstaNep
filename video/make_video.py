#!/usr/bin/env python3
"""InstaNep promo — frame-accurate motion graphics.

Everything is drawn: gradients, glows, the phone mockup, kinetic type and the
grain. The only photographic element is the real app capture, composited into
the mockup so what clients see is the actual build.

Renders a 9:16 master and a 16:9 cut from the same scene code, then writes
procedural audio (pad + transition whooshes + reveal hit) and muxes it.
"""
import math
import os
import subprocess
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
ASSETS = os.path.join(HERE, "assets")
SEMI = os.path.join(ASSETS, "poppins_pxiByp8kv8JHgFVrLEj6V1s.ttf")
MED = os.path.join(ASSETS, "poppins_pxiByp8kv8JHgFVrLGT9V1s.ttf")

FPS = 30
DURATION = 31.0

INK = (8, 10, 18)
PAPER = (247, 248, 252)
VIOLET = (124, 92, 255)
CYAN = (34, 211, 238)
MAGENTA = (232, 62, 140)


# ---------------------------------------------------------------- easing
def clamp(x, lo=0.0, hi=1.0):
    return max(lo, min(hi, x))


def ease_out(t):
    return 1 - (1 - clamp(t)) ** 3


def ease_in_out(t):
    t = clamp(t)
    return 3 * t * t - 2 * t * t * t


def ease_out_back(t, s=1.25):
    t = clamp(t)
    return 1 + (s + 1) * (t - 1) ** 3 + s * (t - 1) ** 2


def seg(t, start, dur):
    """0..1 progress of a segment starting at `start` lasting `dur`."""
    return clamp((t - start) / max(dur, 1e-6))


# ---------------------------------------------------------------- assets
def font(path, size):
    return ImageFont.truetype(path, size)


def text_img(text, path, size, color, tracking=0):
    f = font(path, size)
    probe = ImageDraw.Draw(Image.new("RGBA", (8, 8)))
    boxes = [probe.textbbox((0, 0), ch, font=f) for ch in text]
    widths = [b[2] - b[0] if ch.strip() else int(size * 0.34) for ch, b in zip(text, boxes)]
    total = int(sum(widths) + tracking * max(0, len(text) - 1))
    h = int(size * 1.6)
    img = Image.new("RGBA", (max(total, 1), h), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    x = 0
    for ch, w, b in zip(text, widths, boxes):
        d.text((x - b[0], h * 0.5 - (b[1] + b[3]) / 2), ch, font=f, fill=color)
        x += w + tracking
    return img


def rounded_mask(size, radius):
    m = Image.new("L", size, 0)
    ImageDraw.Draw(m).rounded_rectangle([0, 0, size[0] - 1, size[1] - 1], radius, fill=255)
    return m


def phone_mockup(screen_path, target_w):
    """Bezel + real screenshot, with a soft drop shadow baked in."""
    shot = Image.open(screen_path).convert("RGB")
    sw, sh = shot.size
    screen_h = int(target_w * sh / sw)
    radius = int(target_w * 0.085)
    bezel = max(6, int(target_w * 0.028))

    inner_w, inner_h = target_w - 2 * bezel, screen_h - 2 * bezel
    screen = shot.resize((inner_w, inner_h), Image.LANCZOS).convert("RGBA")
    screen.putalpha(rounded_mask((inner_w, inner_h), max(2, radius - bezel)))

    body = Image.new("RGBA", (target_w, screen_h), (0, 0, 0, 0))
    ImageDraw.Draw(body).rounded_rectangle([0, 0, target_w - 1, screen_h - 1], radius,
                                           fill=(16, 18, 26, 255))
    body.paste(screen, (bezel, bezel), screen)
    body.putalpha(rounded_mask((target_w, screen_h), radius))

    canvas = Image.new("RGBA", (target_w + 160, screen_h + 160), (0, 0, 0, 0))
    shadow = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
    shadow.paste(Image.new("RGBA", (target_w, screen_h), (0, 0, 0, 130)), (80, 96))
    shadow.putalpha(Image.composite(shadow.getchannel("A"),
                                    Image.new("L", canvas.size, 0),
                                    Image.new("L", canvas.size, 0)))
    shadow = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
    block = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
    block.paste(Image.new("RGBA", (target_w, screen_h), (0, 0, 0, 140)), (80, 98),
                rounded_mask((target_w, screen_h), radius))
    shadow = block.filter(ImageFilter.GaussianBlur(36))
    shadow.alpha_composite(body, (80, 80))
    return shadow


def gradient_bg(size, top, bottom):
    w, h = size
    ramp = np.linspace(0, 1, h, dtype=np.float32)[:, None]
    arr = (np.array(top, dtype=np.float32)[None, None, :] * (1 - ramp[:, :, None])
           + np.array(bottom, dtype=np.float32)[None, None, :] * ramp[:, :, None])
    arr = np.repeat(arr, w, axis=1).astype(np.uint8)
    return Image.fromarray(arr, "RGB")


def blob(size, color, radius, blur):
    w, h = size
    im = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    ImageDraw.Draw(im).ellipse([w // 2 - radius, h // 2 - radius, w // 2 + radius, h // 2 + radius],
                               fill=color + (255,))
    return im.filter(ImageFilter.GaussianBlur(blur))


def grain_tiles(n=4, size=(220, 220)):
    rng = np.random.default_rng(7)
    return [Image.fromarray(
        (rng.normal(128, 16, (size[1], size[0], 1)).repeat(3, axis=2)
         .clip(0, 255).astype(np.uint8)), "RGB") for _ in range(n)]


# ---------------------------------------------------------------- scenes
class Film:
    def __init__(self, W, H, landscape=False):
        self.W, self.H = W, H
        self.landscape = landscape
        self.bg = gradient_bg((W, H), (7, 9, 16), (18, 22, 38))
        self.vignette = self._vignette()
        self.grain = grain_tiles()
        self.phone = phone_mockup(os.path.join(ASSETS, "home_feed.png"),
                                  int(W * (0.46 if landscape else 0.58)))
        self.blobs = [
            blob((W, H), VIOLET, int(W * 0.42), int(W * 0.10)),
            blob((W, H), CYAN, int(W * 0.30), int(W * 0.09)),
            blob((W, H), MAGENTA, int(W * 0.24), int(W * 0.08)),
        ]
        self.small = (W // 4, H // 4)

    def _vignette(self):
        w, h = self.W, self.H
        yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
        cx, cy = w / 2, h / 2
        r = np.sqrt(((xx - cx) / (w * 0.72)) ** 2 + ((yy - cy) / (h * 0.72)) ** 2)
        v = np.clip(1.06 - 0.30 * r ** 2, 0.55, 1.0)
        return Image.fromarray((v * 255).astype(np.uint8), "L")

    # ---- shared layers
    def base(self, t):
        frame = self.bg.copy()
        for i, b in enumerate(self.blobs):
            phase = t * (0.10 + i * 0.035) + i * 2.0
            bx = int(math.cos(phase) * self.W * 0.13)
            by = int(math.sin(phase * 1.3) * self.H * 0.06)
            layer = Image.new("RGBA", (self.W, self.H), (0, 0, 0, 0))
            layer.alpha_composite(b, (bx, by))
            frame = Image.blend(frame, Image.alpha_composite(frame.convert("RGBA"), layer).convert("RGB"),
                                0.55)
        return frame

    def finish(self, frame, t, fade=1.0):
        frame = frame.convert("RGB")
        frame = Image.composite(frame, Image.new("RGB", frame.size, (0, 0, 0)),
                                self.vignette.point(lambda v: int(v * fade)))
        g = self.grain[int(t * FPS) % len(self.grain)].resize(frame.size, Image.NEAREST)
        return Image.blend(frame, g, 0.035)

    # ---- type helpers
    def stamp(self, frame, img, center, alpha=1.0, scale=1.0, dy=0):
        if alpha <= 0.004:
            return
        if scale != 1.0:
            img = img.resize((max(1, int(img.width * scale)), max(1, int(img.height * scale))),
                             Image.LANCZOS)
        if alpha < 1.0:
            img = img.copy()
            a = img.getchannel("A").point(lambda v: int(v * alpha))
            img.putalpha(a)
        x = int(center[0] - img.width / 2)
        y = int(center[1] - img.height / 2 + dy)
        frame.alpha_composite(img, (x, y))

    # ---- scene 1: logo reveal 0 -> 4.6
    def scene_logo(self, frame, t):
        lt = t
        # concentric rings
        cx, cy = self.W / 2, self.H * 0.44
        rings = Image.new("RGBA", (self.W, self.H), (0, 0, 0, 0))
        d = ImageDraw.Draw(rings)
        for i in range(3):
            p = seg(lt, 0.15 + i * 0.22, 1.9)
            if p <= 0:
                continue
            r = int(self.W * (0.16 + 0.34 * ease_out(p)) + i * self.W * 0.05)
            a = int(70 * (1 - ease_out(p)))
            d.ellipse([cx - r, cy - r, cx + r, cy + r], outline=(140, 150, 255, a), width=2)
        frame.alpha_composite(rings)

        logo = text_img("InstaNep", SEMI, int(self.W * 0.155), (255, 255, 255, 255), tracking=-2)
        p = seg(lt, 0.25, 1.0)
        sc = 0.86 + 0.14 * ease_out_back(p)
        self.stamp(frame, logo, (self.W / 2, self.H * 0.44), alpha=ease_out(p), scale=sc)

        byline = text_img("by Samir Puri", MED, int(self.W * 0.040), (196, 205, 235, 255), tracking=3)
        p2 = seg(lt, 0.95, 0.9)
        self.stamp(frame, byline, (self.W / 2, self.H * 0.44 + self.W * 0.115), alpha=ease_out(p2), dy=10 * (1 - ease_out(p2)))

        # light sweep across the wordmark
        sweep = seg(lt, 1.1, 1.1)
        if 0 < sweep < 1:
            x = int(-self.W * 0.4 + self.W * 1.8 * ease_in_out(sweep))
            beam = Image.new("RGBA", (self.W, self.H), (0, 0, 0, 0))
            ImageDraw.Draw(beam).polygon(
                [(x, 0), (x + self.W * 0.10, 0), (x + self.W * 0.22, self.H), (x + self.W * 0.12, self.H)],
                fill=(255, 255, 255, 26))
            frame.alpha_composite(beam.filter(ImageFilter.GaussianBlur(28)))

    # ---- scene 2: phone + "ads gone" 4.6 -> 11.4
    def scene_phone(self, frame, lt):
        p = seg(lt, 0.0, 1.1)
        e = ease_out(p)
        ph = self.phone
        y = int(self.H * (0.63 if not self.landscape else 0.52) + (1 - e) * self.H * 0.30)
        x = int(self.W * (0.5 if not self.landscape else 0.70))
        # gentle float
        y += int(math.sin((lt + 1.2) * 1.4) * 8 * e)
        frame.alpha_composite(ph, (x - ph.width // 2, y - ph.height // 2))

        head = text_img("ADS. GONE.", SEMI, int(self.W * (0.135 if not self.landscape else 0.10)),
                        (255, 255, 255, 255), tracking=-6)
        p2 = seg(lt, 0.45, 0.9)
        cy = self.H * 0.115 if not self.landscape else self.H * 0.34
        cx = self.W / 2 if not self.landscape else self.W * 0.30
        self.stamp(frame, head, (cx, cy), alpha=ease_out(p2), scale=0.94 + 0.06 * ease_out(p2))

        sub = text_img("No sponsored posts. No interruptions.", MED,
                       int(self.W * (0.036 if not self.landscape else 0.024)),
                       (176, 186, 214, 255), tracking=1)
        p3 = seg(lt, 0.9, 0.8)
        self.stamp(frame, sub, (cx, cy + self.W * 0.075), alpha=ease_out(p3),
                   dy=12 * (1 - ease_out(p3)))

        # accent rule
        p4 = seg(lt, 1.15, 0.7)
        if p4 > 0:
            rule = Image.new("RGBA", (int(self.W * 0.28 * ease_out(p4)), 6), (0, 0, 0, 0))
            d = ImageDraw.Draw(rule)
            for i in range(rule.width):
                k = i / max(1, rule.width - 1)
                d.line([(i, 0), (i, 5)], fill=(int(VIOLET[0] + (CYAN[0] - VIOLET[0]) * k),
                                               int(VIOLET[1] + (CYAN[1] - VIOLET[1]) * k),
                                               int(VIOLET[2] + (CYAN[2] - VIOLET[2]) * k), 255))
            frame.alpha_composite(rule, (int(cx - rule.width / 2), int(cy + self.W * 0.125)))

    # ---- scene 3: three cards 11.4 -> 18.0
    def scene_cards(self, frame, lt):
        items = [("AD-FREE", "Ads blocked at the network layer"),
                 ("FOCUSED", "No sponsored posts in your feed"),
                 ("YOURS", "Built and signed by Samir Puri")]
        title = text_img("BUILT DIFFERENT", SEMI, int(self.W * 0.075), (255, 255, 255, 235), tracking=6)
        self.stamp(frame, title, (self.W / 2, self.H * 0.13), alpha=ease_out(seg(lt, 0.0, 0.6)))

        card_w = int(self.W * 0.80)
        card_h = int(self.H * 0.115)
        top = self.H * 0.24
        for i, (head, body) in enumerate(items):
            p = seg(lt, 0.35 + i * 0.28, 0.75)
            if p <= 0:
                continue
            e = ease_out(p)
            card = Image.new("RGBA", (card_w, card_h), (0, 0, 0, 0))
            d = ImageDraw.Draw(card)
            d.rounded_rectangle([0, 0, card_w - 1, card_h - 1], int(card_h * 0.26),
                                fill=(20, 24, 40, 216), outline=(70, 80, 120, 120), width=2)
            # index chip
            d.rounded_rectangle([int(card_h * 0.18), int(card_h * 0.28),
                                 int(card_h * 0.18) + int(card_h * 0.44), int(card_h * 0.72)],
                                int(card_h * 0.12), fill=(VIOLET[0], VIOLET[1], VIOLET[2], 235))
            card.alpha_composite(text_img(str(i + 1), SEMI, int(card_h * 0.30), (255, 255, 255, 255)),
                                 (int(card_h * 0.28), int(card_h * 0.30)))
            card.alpha_composite(text_img(head, SEMI, int(card_h * 0.26), (255, 255, 255, 255),
                                          tracking=3),
                                 (int(card_h * 0.80), int(card_h * 0.18)))
            card.alpha_composite(text_img(body, MED, int(card_h * 0.155), (168, 180, 210, 255)),
                                 (int(card_h * 0.80), int(card_h * 0.55)))
            x = int((self.W - card_w) / 2 + (1 - e) * self.W * 0.18)
            y = int(top + i * (card_h + self.H * 0.028) + (1 - e) * 26)
            frame.alpha_composite(card, (x, y))

    # ---- scene 4: name on top 18.0 -> 24.6
    def scene_name(self, frame, lt):
        p = seg(lt, 0.0, 1.0)
        e = ease_out(p)

        # Crop the real header out of the capture: the thing the video is claiming.
        shot = Image.open(os.path.join(ASSETS, "home_feed.png")).convert("RGB")
        sw, sh = shot.size
        band = shot.crop((0, 0, sw, int(sh * 0.335)))
        card_w = int(self.W * (0.76 if not self.landscape else 0.52))
        band = band.resize((card_w, int(band.height * card_w / band.width)), Image.LANCZOS)
        radius = int(self.W * 0.035)

        card = Image.new("RGBA", (band.width, band.height), (0, 0, 0, 0))
        card.paste(band.convert("RGBA"), (0, 0), rounded_mask(band.size, radius))
        shell = Image.new("RGBA", (card.width + 36, card.height + 48), (0, 0, 0, 0))
        glow = Image.new("RGBA", shell.size, (0, 0, 0, 0))
        glow.paste(Image.new("RGBA", card.size, (0, 0, 0, 150)), (18, 26),
                   rounded_mask(card.size, radius))
        shell.alpha_composite(glow.filter(ImageFilter.GaussianBlur(22)))
        shell.alpha_composite(card, (18, 18))

        y = int(self.H * (0.60 if not self.landscape else 0.58) + (1 - e) * self.H * 0.06)
        frame.alpha_composite(shell, (int(self.W / 2 - shell.width / 2), y))

        head = text_img("YOUR NAME", SEMI, int(self.W * 0.100), (255, 255, 255, 245), tracking=-2)
        head2 = text_img("ON TOP.", SEMI, int(self.W * 0.100), (255, 255, 255, 245), tracking=-2)
        cy = self.H * (0.235 if not self.landscape else 0.30)
        cx = self.W / 2 if not self.landscape else self.W * 0.30
        self.stamp(frame, head, (cx, cy), alpha=ease_out(seg(lt, 0.35, 0.8)))
        self.stamp(frame, head2, (cx, cy + self.W * 0.108), alpha=ease_out(seg(lt, 0.52, 0.8)))

        sub = text_img("InstaNep  ·  by Samir Puri", MED, int(self.W * 0.034),
                       (176, 190, 224, 255), tracking=2)
        self.stamp(frame, sub, (cx, cy + self.W * 0.205), alpha=ease_out(seg(lt, 0.8, 0.7)))

    # ---- scene 5: end card 24.6 -> end
    def scene_end(self, frame, lt):
        logo = text_img("InstaNep", SEMI, int(self.W * 0.165), (255, 255, 255, 255), tracking=-2)
        p = seg(lt, 0.05, 0.9)
        self.stamp(frame, logo, (self.W / 2, self.H * 0.40), alpha=ease_out(p),
                   scale=0.95 + 0.05 * ease_out(p))

        byline = text_img("by Samir Puri", MED, int(self.W * 0.042), (200, 210, 240, 255), tracking=3)
        self.stamp(frame, byline, (self.W / 2, self.H * 0.40 + self.W * 0.125),
                   alpha=ease_out(seg(lt, 0.45, 0.8)))

        site = text_img("samirpuri.com.np", MED, int(self.W * 0.038), (150, 200, 255, 255), tracking=1)
        self.stamp(frame, site, (self.W / 2, self.H * 0.40 + self.W * 0.19),
                   alpha=ease_out(seg(lt, 0.75, 0.8)))

        claim = text_img("Developed by Samir Puri", MED, int(self.W * 0.030), (150, 160, 190, 255),
                         tracking=2)
        self.stamp(frame, claim, (self.W / 2, self.H * 0.86), alpha=ease_out(seg(lt, 1.05, 0.8)))

    # ---- timeline
    def frame_at(self, t):
        frame = self.base(t).convert("RGBA")
        if t < 4.6:
            self.scene_logo(frame, t)
        elif t < 11.4:
            self.scene_phone(frame, t - 4.6)
        elif t < 18.0:
            self.scene_cards(frame, t - 11.4)
        elif t < 24.6:
            self.scene_name(frame, t - 18.0)
        else:
            self.scene_end(frame, t - 24.6)

        # global dip between scenes
        fade = 1.0
        for edge in (4.6, 11.4, 18.0, 24.6):
            d = abs(t - edge)
            if d < 0.22:
                fade = min(fade, 0.55 + 0.45 * (d / 0.22))
        return self.finish(frame, t, fade)


def render(W, H, landscape, out_path):
    film = Film(W, H, landscape)
    total = int(DURATION * FPS)
    cmd = [
        "ffmpeg", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24",
        "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
        "-an", "-c:v", "libx264", "-preset", "medium", "-crf", "17",
        "-pix_fmt", "yuv420p", "-movflags", "+faststart", out_path,
    ]
    proc = subprocess.Popen(cmd, stdin=subprocess.PIPE, stdout=subprocess.DEVNULL,
                            stderr=subprocess.PIPE)
    for i in range(total):
        frame = film.frame_at(i / FPS)
        proc.stdin.write(frame.tobytes())
        if i % 90 == 0:
            print(f"  {out_path}: frame {i}/{total}", flush=True)
    proc.stdin.close()
    err = proc.stderr.read().decode()[-600:]
    if proc.wait() != 0:
        raise SystemExit(f"ffmpeg failed:\n{err}")
    print(f"  wrote {out_path}")


def audio(out_path):
    """Procedural bed: low pad + transition whooshes + reveal hit."""
    sr = 48000
    n = int(sr * DURATION)
    t = np.arange(n) / sr
    rng = np.random.default_rng(3)

    pad = (0.5 * np.sin(2 * np.pi * 55 * t)
           + 0.32 * np.sin(2 * np.pi * 82.5 * t + 0.3)
           + 0.20 * np.sin(2 * np.pi * 110 * t + 1.1)
           + 0.12 * np.sin(2 * np.pi * 164 * t + 2.0))
    pad *= 0.5 + 0.5 * np.sin(2 * np.pi * 0.07 * t)          # slow swell
    pad *= np.clip(t / 2.0, 0, 1) * np.clip((DURATION - t) / 2.5, 0, 1)

    mix = pad * 0.22

    def whoosh(at, dur=0.7, gain=0.22):
        m = (t >= at) & (t < at + dur)
        if not m.any():
            return
        k = (t[m] - at) / dur
        noise = rng.normal(0, 1, m.sum())
        # simple one-pole low-pass sweep for a "swell" rather than a hiss
        out = np.zeros_like(noise)
        alpha = 0.02 + 0.5 * k
        acc = 0.0
        for i in range(noise.size):
            acc += alpha[i] * (noise[i] - acc)
            out[i] = acc
        mix[m] += out * np.sin(np.pi * k) ** 2 * gain

    for at in (4.4, 11.2, 17.8, 24.4):
        whoosh(at)

    # reveal hit
    hit = np.exp(-((t - 0.35) ** 2) / 0.02) * np.sin(2 * np.pi * 70 * (t - 0.35))
    mix += hit * 0.5

    # gentle stereo width
    left = mix
    right = np.roll(mix, 240)
    stereo = np.stack([left, right], axis=1)
    stereo = np.tanh(stereo * 1.2) * 0.85
    pcm = (stereo * 32767).astype(np.int16)

    import wave
    with wave.open(out_path, "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(sr)
        w.writeframes(pcm.tobytes())
    print(f"  wrote {out_path}")


if __name__ == "__main__":
    os.makedirs(os.path.join(HERE, "out"), exist_ok=True)
    audio(os.path.join(HERE, "out", "bed.wav"))

    vertical = os.path.join(HERE, "out", "instanep_promo_9x16.mp4")
    render(1080, 1920, False, vertical)

    horizontal = os.path.join(HERE, "out", "instanep_promo_16x9.mp4")
    render(1920, 1080, True, horizontal)

    for src, dst in ((vertical, os.path.join(HERE, "out", "instanep_promo_9x16_muxed.mp4")),
                     (horizontal, os.path.join(HERE, "out", "instanep_promo_16x9_muxed.mp4"))):
        subprocess.run(["ffmpeg", "-y", "-i", src, "-i", os.path.join(HERE, "out", "bed.wav"),
                        "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-shortest", dst],
                       check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        print("muxed", dst)
