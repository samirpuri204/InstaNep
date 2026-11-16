import React from "react";
import { AbsoluteFill, OffthreadVideo, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { C, GRAD, MONO, SANS, type Layout } from "./theme";
import {
  BrandZoom, Caption, Device, Headline, HeaderCallout, Kicker, Pill, Rule, Stage, Sub, useEnter,
} from "./components";

/* shared split layout: text block + device */
export const Shell: React.FC<{
  L: Layout;
  text: React.ReactNode;
  phone?: React.ReactNode;
  top?: number;
  textTop?: number;
}> = ({ L, text, phone, top, textTop }) => {
  if (!L.portrait) {
    return (
      <AbsoluteFill>
        <div
          style={{
            position: "absolute", left: L.pad, top: 0, bottom: 0, width: L.w * 0.48,
            display: "flex", flexDirection: "column", justifyContent: "center", gap: 24,
          }}
        >
          {text}
        </div>
        {phone ? (
          <div style={{ position: "absolute", right: L.pad, top: "50%", transform: "translateY(-50%)" }}>
            {phone}
          </div>
        ) : null}
      </AbsoluteFill>
    );
  }
  return (
    <AbsoluteFill>
      <div
        style={{
          position: "absolute", left: L.pad, right: L.pad, top: textTop ?? L.h * 0.105,
          display: "flex", flexDirection: "column", gap: 20,
        }}
      >
        {text}
      </div>
      {phone ? (
        <div style={{ position: "absolute", left: "50%", transform: "translateX(-50%)", top: top ?? L.h * 0.40 }}>
          {phone}
        </div>
      ) : null}
    </AbsoluteFill>
  );
};

/* ================================================================== */
/* 1 — brand reveal                                                    */
/* ================================================================== */
export const SceneBrand: React.FC<{ L: Layout }> = ({ L }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame: frame - 4, fps, config: { stiffness: 80, damping: 200 } });
  const byS = spring({ frame: frame - 34, fps, config: { stiffness: 120, damping: 200 } });
  const bgS = spring({ frame, fps, config: { stiffness: 40, damping: 200 } });
  const big = L.portrait ? L.head * 1.62 : L.head * 1.5;

  return (
    <Stage tint={C.violet} energy={1}>
      {/* real app footage behind, defocused but readable as a phone */}
      <AbsoluteFill style={{ opacity: 0.19 * bgS, filter: "blur(34px) saturate(1.15)" }}>
        <Device
          width={L.portrait ? L.w * 0.92 : L.h * 0.8}
          src="clips/brand.mp4"
          glare={0}
          style={{ position: "absolute", left: "50%", top: "56%", transform: "translate(-50%,-50%)" }}
        />
      </AbsoluteFill>

      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", gap: L.portrait ? 24 : 16 }}>
        <div style={{ transform: `scale(${interpolate(s, [0, 1], [1.07, 1])})` }}>
          <Headline text="InstaNep" size={big} delay={6} stagger={2.4} style={{ justifyContent: "center" }} />
        </div>
        <div style={{ display: "flex", justifyContent: "center", marginTop: 6 }}>
          <Rule w={L.portrait ? 320 : 270} delay={40} />
        </div>
        <div
          style={{
            fontFamily: MONO, fontSize: L.portrait ? 31 : 26, letterSpacing: "0.34em",
            color: C.dim, textTransform: "uppercase", marginTop: 8,
            opacity: byS, transform: `translateY(${interpolate(byS, [0, 1], [14, 0])}px)`,
          }}
        >
          by Samir Puri
        </div>
        <div
          style={{
            marginTop: L.portrait ? 30 : 22, display: "flex", gap: 12,
            opacity: spring({ frame: frame - 56, fps, config: { stiffness: 90, damping: 200 } }),
          }}
        >
          <Pill delay={56} size={L.portrait ? 19 : 16}>Private build</Pill>
          <Pill delay={62} size={L.portrait ? 19 : 16} active>Ad-free</Pill>
          <Pill delay={68} size={L.portrait ? 19 : 16}>Nepal</Pill>
        </div>
      </AbsoluteFill>

      <div
        style={{
          position: "absolute", top: L.pad * 0.72, left: L.pad,
          opacity: spring({ frame: frame - 8, fps, config: { stiffness: 70, damping: 200 } }),
        }}
      >
        <Kicker>Instagram, rebuilt</Kicker>
      </div>
    </Stage>
  );
};

/* ================================================================== */
/* 2 — real servers                                                   */
/* ================================================================== */
export const SceneServers: React.FC<{ L: Layout; cap: { text: string; from: number; dur: number } }> = ({ L, cap }) => {
  const frame = useCurrentFrame();
  const phoneS = useEnter(10, 60, 16, 0.9);
  const push = interpolate(frame, [0, 192], [1, 1.12], { extrapolateRight: "clamp" });
  const pw = L.portrait ? L.w * 0.50 : L.phoneW;
  const ph = (pw * 1920) / 1080;

  return (
    <Stage tint={C.cyan} energy={0.45}>
      <Shell
        L={L}
        text={
          <>
            <Kicker>Connection</Kicker>
            <Headline text="TALKS TO INSTAGRAM." size={L.head * 0.92} delay={4} stagger={1.5} />
            <Sub size={L.sub} delay={20}>
              The official Instagram client, patched — not a copy, not a wrapper.
              Your account talks straight to Instagram&apos;s own servers.
            </Sub>
            <div style={{ display: "flex", gap: 9, flexWrap: "wrap", marginTop: 4 }}>
              <Pill delay={32} size={L.portrait ? 18 : 16}>Same account</Pill>
              <Pill delay={38} size={L.portrait ? 18 : 16}>Same servers</Pill>
              <Pill delay={44} size={L.portrait ? 18 : 16}>No proxy</Pill>
            </div>
          </>
        }
        top={L.portrait ? L.h * 0.395 : undefined}
        phone={
          <div
            style={{
              opacity: Math.min(1, phoneS * 1.35),
              transform: `translateY(${interpolate(phoneS, [0, 1], [80, 0])}px) rotate(${interpolate(phoneS, [0, 1], [3, -1])}deg)`,
            }}
          >
            <Device width={pw} src="clips/feed.mp4" zoom={push} />
          </div>
        }
      />
      <Caption {...cap} cap={L.cap} />
    </Stage>
  );
};

/* ================================================================== */
/* 3 — every feature works + header hero                              */
/* ================================================================== */
export const SceneFeatures: React.FC<{ L: Layout; cap: { text: string; from: number; dur: number } }> = ({ L, cap }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const phoneS = spring({ frame: frame - 6, fps, config: { stiffness: 68, damping: 18, mass: 0.9 } });
  const heroS = spring({ frame: frame - 138, fps, config: { stiffness: 90, damping: 18 } });
  const zoomS = interpolate(frame, [174, 188], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const chips = ["Feed", "Reels", "Stories", "Direct", "Calls", "Explore", "Notes", "Live"];

  return (
    <Stage tint={C.pink} energy={0.7}>
      <Shell
        L={L}
        textTop={L.portrait ? L.h * 0.078 : undefined}
        top={L.portrait ? L.h * 0.265 : undefined}
        text={
          <>
            <Kicker>Nothing removed</Kicker>
            <Headline text="EVERY FEATURE. INTACT." size={L.head * 0.84} delay={2} stagger={1.4} />
            <div
              style={{
                display: "flex", flexWrap: "wrap", gap: 8, marginTop: 6,
                maxWidth: L.portrait ? L.w * 0.88 : 520,
              }}
            >
              {chips.map((c, i) => (
                <Pill key={c} delay={16 + i * 4} size={L.portrait ? 18 : 16} active={i < 2}>
                  {c}
                </Pill>
              ))}
            </div>
          </>
        }
        phone={
          <div
            style={{
              opacity: Math.min(1, phoneS * 1.4) * (1 - heroS * 0.72) * (1 - zoomS),
              transform: `translateY(${interpolate(phoneS, [0, 1], [110, 0])}px) scale(${interpolate(phoneS, [0, 1], [0.94, 1])})`,
            }}
          >
            <Device width={L.portrait ? L.w * 0.47 : L.phoneW} src="clips/reels.mp4" />
          </div>
        }
      />

      {/* beat A: the real in-app header */}
      <AbsoluteFill
        style={{
          alignItems: "center", justifyContent: "center",
          opacity: Math.min(1, heroS * 1.35) * (1 - zoomS),
          transform: `translateY(${interpolate(heroS, [0, 1], [26, 0])}px) scale(${interpolate(heroS, [0, 1], [0.94, 1]) * (1 + zoomS * 0.35)})`,
        }}
      >
        <HeaderCallout width={L.portrait ? L.w * 0.90 : 620} delay={138} />
      </AbsoluteFill>

      {/* beat B: pushed in until "by Samir Puri" reads */}
      <AbsoluteFill style={{ opacity: zoomS }}>
        <AbsoluteFill style={{ justifyContent: "center" }}>
          <BrandZoom width={L.w} delay={176} band={L.h * 0.34} />
        </AbsoluteFill>
        <div
          style={{
            position: "absolute", left: 0, right: 0, top: L.h * 0.5 + L.h * 0.17 + 48,
            display: "flex", flexDirection: "column", alignItems: "center", gap: 12,
            opacity: zoomS,
          }}
        >
          <div style={{ width: 180, height: 3, background: GRAD, borderRadius: 3, boxShadow: `0 0 20px ${C.pink}` }} />
          <div
            style={{
              fontFamily: MONO, letterSpacing: "0.28em", fontSize: 17,
              color: C.dim, textTransform: "uppercase",
            }}
          >
            Your name, on your build
          </div>
        </div>
      </AbsoluteFill>
      <Caption {...cap} cap={L.cap} />
    </Stage>
  );
};

/* ================================================================== */
/* 4 — ads gone                                                       */
/* ================================================================== */
export const SceneAds: React.FC<{ L: Layout; cap: { text: string; from: number; dur: number } }> = ({ L, cap }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const zoom = interpolate(frame, [0, 150], [1.18, 1.02], { extrapolateRight: "clamp" });
  const plates = ["In feed", "In reels", "In explore"];
  const zero = spring({ frame: frame - 74, fps, config: { stiffness: 80, damping: 200 } });

  return (
    <Stage tint={C.gold} energy={0.2}>
      {/* the real, uninterrupted feed behind the type */}
      <AbsoluteFill style={{ opacity: 0.50 }}>
        <div style={{ position: "absolute", inset: -40, transform: `scale(${zoom})` }}>
          <OffthreadVideo
            src={staticFile("clips/post.mp4")}
            muted
            style={{ width: "100%", height: "100%", objectFit: "cover", filter: "saturate(0.6) contrast(1.05) blur(3px)" }}
          />
        </div>
      </AbsoluteFill>
      <AbsoluteFill
        style={{
          background:
            "radial-gradient(66% 46% at 50% 44%, rgba(5,6,10,0.22) 0%, rgba(5,6,10,0.74) 68%, #05060A 100%)",
        }}
      />
      <AbsoluteFill
        style={{
          background:
            "linear-gradient(to bottom, rgba(5,6,10,0) 24%, rgba(5,6,10,0.70) 38%, rgba(5,6,10,0.78) 64%, rgba(5,6,10,0.10) 84%)",
        }}
      />

      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", gap: L.portrait ? 34 : 22 }}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 14 }}>
          <Kicker style={{ justifyContent: "center" }}>The only change</Kicker>
          <Headline text="ADS. GONE." size={L.portrait ? L.head * 1.2 : L.head * 0.95} delay={2} stagger={2.3} gradient />
        </div>

        <div style={{ display: "flex", gap: L.portrait ? 10 : 8, flexWrap: "wrap", justifyContent: "center", maxWidth: L.portrait ? L.w * 0.84 : 520 }}>
          {plates.map((t, i) => {
            const d = 30 + i * 7;
            const strike = interpolate(frame, [d + 22, d + 40], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
            return (
              <div key={t} style={{ position: "relative" }}>
                <Pill delay={d} size={L.portrait ? 20 : 16}>{t}</Pill>
                <div
                  style={{
                    position: "absolute", left: "10%", top: "52%", height: 2.5, borderRadius: 3,
                    width: `${strike * 80}%`, background: GRAD, boxShadow: `0 0 16px ${C.pink}`,
                    opacity: strike > 0.02 ? 1 : 0,
                  }}
                />
              </div>
            );
          })}
        </div>

        <div style={{ display: "flex", alignItems: "baseline", gap: 16, marginTop: L.portrait ? 18 : 10 }}>
          <div
            style={{
              fontFamily: SANS, fontWeight: 600, color: C.white, letterSpacing: "-0.04em",
              fontSize: L.portrait ? 130 : 92, lineHeight: 0.9,
              opacity: zero, transform: `translateY(${interpolate(zero, [0, 1], [18, 0])}px)`,
            }}
          >
            0
          </div>
          <div
            style={{
              fontFamily: MONO, letterSpacing: "0.22em", color: C.dim,
              fontSize: L.portrait ? 18 : 14, textTransform: "uppercase",
              opacity: zero,
            }}
          >
            sponsored posts
          </div>
        </div>
      </AbsoluteFill>
      <Caption {...cap} cap={L.cap} />
    </Stage>
  );
};
