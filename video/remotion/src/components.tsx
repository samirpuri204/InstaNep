import React from "react";
import {
  AbsoluteFill, Img, OffthreadVideo, interpolate, spring,
  staticFile, useCurrentFrame, useVideoConfig,
} from "remotion";
import { C, GRAD, MONO, SANS, clamp } from "./theme";

/* ------------------------------------------------------------------ */
/* motion helpers                                                      */
/* ------------------------------------------------------------------ */
export const useEnter = (delay = 0, stiffness = 130, damping = 200, mass = 0.7) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return spring({ frame: frame - delay, fps, config: { stiffness, damping, mass } });
};

export const useEase = (from: number, to: number, start: number, end: number) => {
  const frame = useCurrentFrame();
  return interpolate(frame, [start, end], [from, to], clamp);
};

export const reveal = (s: number, dist = 26): React.CSSProperties => ({
  opacity: s,
  transform: `translateY(${interpolate(s, [0, 1], [dist, 0])}px)`,
  filter: `blur(${interpolate(s, [0, 1], [10, 0])}px)`,
});

/* ------------------------------------------------------------------ */
/* background                                                          */
/* ------------------------------------------------------------------ */
export const Stage: React.FC<{
  tint?: string;
  energy?: number;
  children?: React.ReactNode;
}> = ({ tint = C.violet, energy = 1, children }) => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const t = frame / 30;
  const drift = Math.sin(t * 0.34) * 40;
  const drift2 = Math.cos(t * 0.27) * 52;

  return (
    <AbsoluteFill style={{ backgroundColor: C.ink, overflow: "hidden" }}>
      {/* deep colour wash */}
      <AbsoluteFill
        style={{
          background: `radial-gradient(120% 80% at ${22 + energy * 4}% ${18 + drift * 0.1}%, ${tint}3d 0%, transparent 62%),
                       radial-gradient(90% 70% at ${82 - energy * 3}% ${76 + drift2 * 0.1}%, ${C.pink}30 0%, transparent 60%),
                       radial-gradient(70% 60% at 50% 108%, ${C.cyan}18 0%, transparent 60%)`,
        }}
      />
      {/* soft moving light */}
      <AbsoluteFill
        style={{
          background: `radial-gradient(38% 30% at ${50 + drift}% ${46 + drift2 * 0.4}%, rgba(255,255,255,0.055) 0%, transparent 70%)`,
          filter: "blur(10px)",
        }}
      />
      {/* grid */}
      <AbsoluteFill
        style={{
          backgroundImage: `linear-gradient(to right, rgba(255,255,255,0.045) 1px, transparent 1px),
                            linear-gradient(to bottom, rgba(255,255,255,0.045) 1px, transparent 1px)`,
          backgroundSize: `${Math.round(width / 12)}px ${Math.round(width / 12)}px`,
          maskImage: "radial-gradient(75% 65% at 50% 45%, black 0%, transparent 100%)",
          WebkitMaskImage: "radial-gradient(75% 65% at 50% 45%, black 0%, transparent 100%)",
          opacity: 0.55,
        }}
      />
      {children}
      {/* vignette */}
      <AbsoluteFill
        style={{
          background:
            "radial-gradient(78% 62% at 50% 46%, transparent 40%, rgba(0,0,0,0.55) 100%)",
          pointerEvents: "none",
        }}
      />
      {/* grain */}
      <AbsoluteFill
        style={{
          backgroundImage: `url(${staticFile("img/noise.png")})`,
          backgroundSize: "160px 160px",
          opacity: 0.055,
          mixBlendMode: "overlay",
          transform: `translate(${(frame * 7) % 160}px, ${(frame * 11) % 160}px)`,
        }}
      />
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ */
/* type                                                               */
/* ------------------------------------------------------------------ */
export const Kicker: React.FC<{ children: React.ReactNode; style?: React.CSSProperties }> = ({
  children, style,
}) => (
  <div
    style={{
      fontFamily: MONO, fontSize: 20, letterSpacing: "0.30em", textTransform: "uppercase",
      color: C.mute, display: "flex", alignItems: "center", gap: 14, ...style,
    }}
  >
    <span style={{ width: 26, height: 1, background: GRAD, display: "inline-block" }} />
    {children}
  </div>
);

export const Headline: React.FC<{
  text: string;
  size: number;
  delay?: number;
  stagger?: number;
  style?: React.CSSProperties;
  gradient?: boolean;
}> = ({ text, size, delay = 0, stagger = 2.1, style, gradient }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const words = text.split(" ");
  let idx = 0;
  return (
    <div
      style={{
        fontFamily: SANS, fontWeight: 600, fontSize: size, lineHeight: 0.98,
        letterSpacing: "-0.028em", color: C.white, display: "flex", flexWrap: "wrap",
        columnGap: size * 0.22, ...style,
      }}
    >
      {words.map((word, wi) => (
        <span key={wi} style={{ display: "inline-flex", whiteSpace: "nowrap" }}>
          {word.split("").map((ch, ci) => {
            const s = spring({
              frame: frame - delay - idx * stagger, fps,
              config: { stiffness: 150, damping: 200, mass: 0.6 },
            });
            idx += 1;
            return (
              <span
                key={ci}
                style={{
                  display: "inline-block",
                  opacity: s,
                  transform: `translateY(${interpolate(s, [0, 1], [size * 0.42, 0])}px)`,
                  filter: `blur(${interpolate(s, [0, 1], [12, 0])}px)`,
                  backgroundImage: gradient ? GRAD : undefined,
                  WebkitBackgroundClip: gradient ? "text" : undefined,
                  color: gradient ? "transparent" : undefined,
                }}
              >
                {ch}
              </span>
            );
          })}
        </span>
      ))}
    </div>
  );
};

export const Sub: React.FC<{
  children: React.ReactNode; size: number; delay?: number; color?: string;
  style?: React.CSSProperties;
}> = ({ children, size, delay = 0, color = C.dim, style }) => {
  const s = useEnter(delay, 90, 200, 0.9);
  return (
    <div
      style={{
        fontFamily: SANS, fontWeight: 500, fontSize: size, lineHeight: 1.45,
        color, maxWidth: 760, ...reveal(s, 14), ...style,
      }}
    >
      {children}
    </div>
  );
};

/* English burned-in caption (VO is Nepali) */
export const Caption: React.FC<{ text: string; from: number; dur: number; cap: number }> = ({
  text, from, dur, cap,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const inS = spring({ frame: frame - from, fps, config: { stiffness: 160, damping: 22 } });
  const outS = spring({ frame: frame - (from + dur - 9), fps, config: { stiffness: 120, damping: 20 } });
  const y = interpolate(inS, [0, 1], [16, 0]) - interpolate(outS, [0, 1], [0, 10]);
  return (
    <div
      style={{
        position: "absolute", left: 0, right: 0, bottom: 62,
        display: "flex", justifyContent: "center", padding: "0 46px",
        opacity: Math.max(0, Math.min(inS, 1 - outS)),
        transform: `translateY(${y}px)`,
      }}
    >
      <div
        style={{
          fontFamily: SANS, fontWeight: 500, fontSize: cap, lineHeight: 1.32,
          color: "rgba(255,255,255,0.94)", textAlign: "center",
          background: "rgba(8,9,14,0.62)", border: `1px solid ${C.line}`,
          borderRadius: 16, padding: "12px 22px", backdropFilter: "blur(14px)",
          letterSpacing: "0.005em", maxWidth: 860,
          boxShadow: "0 18px 50px rgba(0,0,0,0.45)",
        }}
      >
        {text}
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* device frame                                                        */
/* ------------------------------------------------------------------ */
export const Device: React.FC<{
  width: number;
  src?: string;
  image?: string;
  startFrom?: number;
  radius?: number;
  glare?: number;
  zoom?: number;
  children?: React.ReactNode;
  style?: React.CSSProperties;
}> = ({ width, src, image, startFrom = 0, radius, glare = 1, zoom = 1, children, style }) => {
  const frame = useCurrentFrame();
  const h = (width * 1920) / 1080;
  const r = radius ?? width * 0.083;
  const sweep = ((frame % 150) / 150) * 1.5 - 0.25;

  return (
    <div
      style={{
        width, height: h, borderRadius: r + 10, padding: 8,
        background: "linear-gradient(160deg,#23262f 0%,#0b0c11 42%,#1a1d26 100%)",
        boxShadow: `0 60px 120px -30px rgba(0,0,0,0.85), 0 0 0 1px rgba(255,255,255,0.10),
                    inset 0 0 0 1px rgba(255,255,255,0.06)`,
        position: "relative", ...style,
      }}
    >
      <div
        style={{
          width: "100%", height: "100%", borderRadius: r, overflow: "hidden",
          background: "#000", position: "relative",
        }}
      >
        {src ? (
          <OffthreadVideo
            src={staticFile(src)}
            startFrom={Math.round(startFrom * 30)}
            muted
            style={{
              width: "100%", height: "100%", objectFit: "cover",
              transform: `scale(${zoom})`, transformOrigin: "50% 8%",
            }}
          />
        ) : image ? (
          <Img src={staticFile(image)} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
        ) : null}
        {children}
        {/* specular sweep */}
        <div
          style={{
            position: "absolute", inset: 0, opacity: 0.5 * glare,
            background: `linear-gradient(104deg, transparent ${sweep * 100 - 18}%,
                         rgba(255,255,255,0.10) ${sweep * 100}%, transparent ${sweep * 100 + 20}%)`,
            pointerEvents: "none",
          }}
        />
        {/* soft inner edge */}
        <div
          style={{
            position: "absolute", inset: 0, borderRadius: r, pointerEvents: "none",
            boxShadow: "inset 0 0 40px rgba(0,0,0,0.55)",
          }}
        />
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* small parts                                                         */
/* ------------------------------------------------------------------ */
export const Pill: React.FC<{
  children: React.ReactNode; active?: boolean; delay?: number; size?: number;
}> = ({ children, active = false, delay = 0, size = 26 }) => {
  const s = useEnter(delay, 200, 18);
  return (
    <div
      style={{
        fontFamily: MONO, fontSize: size, letterSpacing: "0.08em",
        padding: `${size * 0.52}px ${size * 0.86}px`, borderRadius: 999,
        border: `1px solid ${active ? "rgba(255,255,255,0.30)" : C.line}`,
        background: active ? "rgba(255,255,255,0.10)" : "rgba(255,255,255,0.035)",
        color: active ? C.white : C.dim, textTransform: "uppercase",
        opacity: s, transform: `translateY(${interpolate(s, [0, 1], [12, 0])}px)`,
        whiteSpace: "nowrap",
      }}
    >
      {children}
    </div>
  );
};

export const Rule: React.FC<{ w?: number; delay?: number; h?: number }> = ({ w = 220, delay = 0, h = 3 }) => {
  const s = useEnter(delay, 90, 200);
  return (
    <div
      style={{
        width: w * s, height: h, borderRadius: h, background: GRAD,
        boxShadow: "0 0 24px rgba(255,77,141,0.55)",
      }}
    />
  );
};

export const Numeric: React.FC<{ value: number; suffix?: string; delay?: number; size: number }> = ({
  value, suffix = "", delay = 0, size,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame: frame - delay, fps, config: { stiffness: 60, damping: 200 } });
  const shown = Math.round(value * s);
  return (
    <div style={{ fontFamily: SANS, fontWeight: 600, fontSize: size, color: C.white, letterSpacing: "-0.03em" }}>
      {shown}
      <span style={{ color: C.pink }}>{suffix}</span>
    </div>
  );
};

/* ------------------------------------------------------------------ */
/* frame furniture: rail, progress, scene index                        */
/* ------------------------------------------------------------------ */
export const FrameRail: React.FC<{
  index: number; total: number; label: string; progress: number; pad: number; size?: number;
}> = ({ index, total, label, progress, pad, size = 15 }) => (
  <>
    <div
      style={{
        position: "absolute", left: pad, bottom: pad * 0.62, display: "flex", gap: 10,
        alignItems: "center", fontFamily: MONO, fontSize: size, letterSpacing: "0.22em",
        color: "rgba(255,255,255,0.30)", textTransform: "uppercase",
      }}
    >
      <span style={{ width: 16, height: 1, background: "rgba(255,255,255,0.30)" }} />
      {label}
    </div>
    <div
      style={{
        position: "absolute", right: pad, bottom: pad * 0.62, fontFamily: MONO,
        fontSize: size, letterSpacing: "0.22em", color: "rgba(255,255,255,0.30)",
      }}
    >
      {String(index).padStart(2, "0")} / {String(total).padStart(2, "0")}
    </div>
    <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 2, background: "rgba(255,255,255,0.07)" }}>
      <div style={{ width: `${progress * 100}%`, height: "100%", background: GRAD, boxShadow: `0 0 14px ${C.pink}aa` }} />
    </div>
  </>
);

/* magnified, legible crop of the real in-app header */
export const HeaderCallout: React.FC<{
  width: number; delay?: number; style?: React.CSSProperties; label?: string; underline?: boolean;
}> = ({ width, delay = 0, style, label, underline }) => {
  const s = useEnter(delay, 120, 18);
  return (
    <div
      style={{
        width, borderRadius: 18, background: "#fff", overflow: "hidden",
        border: "1px solid rgba(255,255,255,0.18)",
        boxShadow: "0 34px 80px -26px rgba(0,0,0,0.9)",
        opacity: Math.min(1, s * 1.25),
        transform: `translateY(${interpolate(s, [0, 1], [26, 0])}px) scale(${interpolate(s, [0, 1], [0.96, 1])})`,
        ...style,
      }}
    >
      <Img src={staticFile("img/header.png")} style={{ width: "100%", display: "block" }} />
      <div
        style={{
          position: "absolute", left: 0, right: 0, bottom: 0, height: 2,
          background: GRAD, opacity: 0.9,
        }}
      />
      <div
        style={{
          position: "absolute", left: 0, right: 0, bottom: 0, height: 26,
          background: "linear-gradient(to top, rgba(255,255,255,0.95), transparent)",
        }}
      />
      {label ? (
        <div
          style={{
            position: "absolute", left: 12, bottom: 8, fontFamily: MONO, fontSize: 10,
            letterSpacing: "0.14em", color: "rgba(0,0,0,0.45)", textTransform: "uppercase",
          }}
        >
          {label}
        </div>
      ) : null}
      {underline ? (
        <div
          style={{
            position: "absolute", left: "50%", top: "46%", width: width * 0.30, height: 4,
            transform: "translateX(-50%)", background: GRAD, borderRadius: 4,
            boxShadow: `0 0 22px ${C.pink}`, opacity: 0.95,
          }}
        />
      ) : null}
    </div>
  );
};

/* full-bleed magnified lockup — the header, pushed in until the byline reads */
export const BrandZoom: React.FC<{
  width: number; delay?: number; band?: number;
}> = ({ width, delay = 0, band }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame: frame - delay, fps, config: { stiffness: 110, damping: 200, mass: 0.8 } });
  const kmark = width * 0.148;
  const kby = width * 0.0468;

  return (
    <div
      style={{
        width, height: band ?? width * 0.62, background: "#FFFFFF",
        display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
        gap: kby * 0.42, overflow: "hidden",
        transform: `scale(${interpolate(s, [0, 1], [1.16, 1])})`,
        opacity: Math.min(1, s * 1.6),
        boxShadow: "0 40px 90px -40px rgba(0,0,0,0.6)",
      }}
    >
      <div
        style={{
          fontFamily: SANS, fontWeight: 600, color: "#0A0B10",
          fontSize: kmark, letterSpacing: "-0.035em", lineHeight: 1,
        }}
      >
        InstaNep
      </div>
      <div
        style={{
          fontFamily: SANS, fontWeight: 500, color: "#5C606E",
          fontSize: kby, letterSpacing: "0.005em", lineHeight: 1,
        }}
      >
        by Samir Puri
      </div>
    </div>
  );
};
