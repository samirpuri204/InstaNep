import React from "react";
import { AbsoluteFill, Img, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { C, GRAD, MONO, SANS, type Layout } from "./theme";
import { Caption, Device, Headline, Kicker, Numeric, Rule, Stage, Sub, useEnter } from "./components";
import { Shell } from "./scenes-a";

/* ================================================================== */
/* 5 — fast, light, clean                                             */
/* ================================================================== */
const Stat: React.FC<{
  value: number; label: string; delay: number; L: Layout; suffix?: string;
}> = ({ value, label, delay, L, suffix = "" }) => {
  const s = useEnter(delay, 110, 200);
  return (
    <div
      style={{
        flex: 1, display: "flex", flexDirection: "column", gap: 8,
        opacity: s, transform: `translateY(${interpolate(s, [0, 1], [18, 0])}px)`,
      }}
    >
      <div style={{ display: "flex", alignItems: "baseline" }}>
        <Numeric value={value} suffix={suffix} delay={delay} size={L.portrait ? 78 : 56} />
      </div>
      <div
        style={{
          fontFamily: MONO, fontSize: L.portrait ? 15 : 12, letterSpacing: "0.18em",
          textTransform: "uppercase", color: C.mute, lineHeight: 1.4,
        }}
      >
        {label}
      </div>
      <div style={{ height: 2, background: "rgba(255,255,255,0.10)", marginTop: 4 }}>
        <div style={{ width: "28%", height: "100%", background: GRAD }} />
      </div>
    </div>
  );
};

export const SceneFast: React.FC<{ L: Layout; cap: { text: string; from: number; dur: number } }> = ({ L, cap }) => {
  const phoneS = useEnter(8, 70, 200);
  return (
  <Stage tint={C.violet} energy={0.55}>
    <Shell
      L={L}
      top={L.portrait ? L.h * 0.335 : undefined}
      textTop={L.portrait ? L.h * 0.095 : undefined}
      text={
        <>
          <Kicker>Daily use</Kicker>
          <Headline text="FAST. LIGHT. CLEAN." size={L.head * 0.8} delay={2} stagger={1.3} />
          <div style={{ display: "flex", gap: L.portrait ? 18 : 28, marginTop: 14, maxWidth: L.portrait ? L.w * 0.9 : 520 }}>
            <Stat L={L} value={0} label="Ads in feed" delay={18} />
            <Stat L={L} value={0} label="Sponsored reels" delay={26} />
            <Stat L={L} value={1} label="Change to the app" delay={34} />
          </div>
        </>
      }
      phone={
        <div style={{ opacity: Math.min(1, phoneS * 1.3), transform: `translateY(${interpolate(phoneS, [0, 1], [70, 0])}px)` }}>
          <Device width={L.portrait ? L.w * 0.44 : L.phoneW * 0.9} src="clips/post.mp4" />
        </div>
      }
    />
    <Caption {...cap} cap={L.cap} />
  </Stage>
  );
};

/* ================================================================== */
/* 6 — customisation                                                  */
/* ================================================================== */
const Card: React.FC<{ title: string; delay: number; children: React.ReactNode; L: Layout }> = ({
  title, delay, children, L,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame: frame - delay, fps, config: { stiffness: 95, damping: 18, mass: 0.8 } });
  return (
    <div
      style={{
        width: "100%", borderRadius: 20, padding: L.portrait ? 22 : 17,
        background: "rgba(255,255,255,0.055)", border: `1px solid ${C.line}`,
        display: "flex", flexDirection: "column", gap: 13,
        opacity: Math.min(1, s * 1.3),
        transform: `perspective(900px) rotateX(${interpolate(s, [0, 1], [20, 0])}deg)
                    translateY(${interpolate(s, [0, 1], [34, 0])}px)`,
        boxShadow: "0 28px 60px -40px rgba(0,0,0,0.9)",
      }}
    >
      <div
        style={{
          fontFamily: MONO, fontSize: L.portrait ? 15 : 12, letterSpacing: "0.22em",
          color: C.mute, textTransform: "uppercase",
        }}
      >
        {title}
      </div>
      {children}
    </div>
  );
};

const IconTile: React.FC<{ g: string; size: number; delay: number; on?: boolean }> = ({ g, size, delay, on }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame: frame - delay, fps, config: { stiffness: 150, damping: 16 } });
  return (
    <div
      style={{
        width: size, height: size, borderRadius: size * 0.28, background: g,
        transform: `scale(${interpolate(s, [0, 1], [0.55, 1])})`,
        boxShadow: on ? `0 0 0 2.5px ${C.white}, 0 12px 30px -8px ${C.pink}aa` : "0 10px 24px -14px rgba(0,0,0,0.9)",
      }}
    />
  );
};

const Toggle: React.FC<{ on: boolean; size?: number }> = ({ on, size = 22 }) => (
  <div
    style={{
      width: size * 2.1, height: size * 1.16, borderRadius: 100,
      background: on ? "rgba(255,255,255,0.92)" : "rgba(255,255,255,0.16)",
      display: "flex", alignItems: "center", padding: 3, justifyContent: on ? "flex-end" : "flex-start",
      transition: "none",
    }}
  >
    <div style={{ width: size * 0.86, height: size * 0.86, borderRadius: 100, background: on ? GRAD : "rgba(255,255,255,0.55)" }} />
  </div>
);

export const SceneCustom: React.FC<{ L: Layout; cap: { text: string; from: number; dur: number } }> = ({ L, cap }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const swatchOn = Math.min(
    3,
    Math.floor(interpolate(frame, [66, 100], [0, 3.99], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })),
  );

  return (
    <Stage tint={C.cyan} energy={0.6}>
      <AbsoluteFill
        style={{
          paddingLeft: L.pad, paddingRight: L.pad,
          paddingTop: L.portrait ? L.h * 0.085 : 0,
          flexDirection: L.portrait ? "column" : "row",
          alignItems: "center", justifyContent: L.portrait ? "flex-start" : "center",
          gap: L.portrait ? 22 : 54,
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", gap: 16, width: L.portrait ? "100%" : "46%" }}>
          <Kicker>Your build</Kicker>
          <Headline text="MADE TO YOUR TASTE." size={L.head * 0.72} delay={2} stagger={1.2} />
          <Sub size={L.sub} delay={16}>
            Name, icon, colour, what is blocked — all decided by you.
            Every build is customised before it ships.
          </Sub>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 11, width: L.portrait ? "100%" : "48%" }}>
          <Card title="App name" delay={22} L={L}>
            <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between" }}>
              <div style={{ fontFamily: SANS, fontWeight: 600, fontSize: L.portrait ? 31 : 24, color: C.white }}>
                InstaNep
              </div>
              <div style={{ fontFamily: MONO, fontSize: 12, color: C.mute, letterSpacing: "0.16em" }}>BY SAMIR PURI</div>
            </div>
          </Card>

          <Card title="App icon" delay={30} L={L}>
            <div style={{ display: "flex", gap: 13 }}>
              <IconTile g={`linear-gradient(140deg,${C.gold},${C.pink} 52%,${C.violet})`} size={L.portrait ? 54 : 42} delay={36} />
              <IconTile g="linear-gradient(140deg,#1b1e28,#35394b)" size={L.portrait ? 54 : 42} delay={40} />
              <IconTile g={`linear-gradient(140deg,${C.cyan},${C.violet})`} size={L.portrait ? 54 : 42} delay={44} on />
            </div>
          </Card>

          <Card title="Accent colour" delay={38} L={L}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <div style={{ display: "flex", gap: 11 }}>
                {[C.gold, C.pink, C.violet, C.cyan].map((c, i) => (
                  <div
                    key={c}
                    style={{
                      width: L.portrait ? 34 : 27, height: L.portrait ? 34 : 27, borderRadius: 100, background: c,
                      boxShadow: swatchOn === i ? `0 0 0 3px ${C.white}, 0 0 24px ${c}` : "none",
                      transform: `scale(${swatchOn === i ? 1.1 : 1})`,
                    }}
                  />
                ))}
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
                <Toggle on size={L.portrait ? 20 : 16} />
              </div>
            </div>
          </Card>

          <Card title="What is blocked" delay={46} L={L}>
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {["Sponsored posts", "Sponsored reels"].map((t) => (
                <div key={t} style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                  <div style={{ fontFamily: SANS, fontWeight: 500, fontSize: L.portrait ? 20 : 15, color: C.dim }}>{t}</div>
                  <Toggle on size={L.portrait ? 18 : 14} />
                </div>
              ))}
            </div>
          </Card>
        </div>
      </AbsoluteFill>
      <Caption {...cap} cap={L.cap} />
    </Stage>
  );
};

/* ================================================================== */
/* 7 — credit + end card                                              */
/* ================================================================== */
export const SceneCredit: React.FC<{ L: Layout; cap: { text: string; from: number; dur: number } }> = ({ L, cap }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const cardS = spring({ frame: frame - 16, fps, config: { stiffness: 70, damping: 18 } });
  const headS = spring({ frame: frame - 6, fps, config: { stiffness: 90, damping: 200 } });
  const cardW = L.portrait ? L.w * 0.84 : 520;

  return (
    <Stage tint={C.pink} energy={0.9}>
      <AbsoluteFill
        style={{
          paddingLeft: L.pad, paddingRight: L.pad,
          paddingTop: L.portrait ? L.h * 0.13 : 0,
          flexDirection: L.portrait ? "column" : "row",
          alignItems: "center", justifyContent: "center", gap: L.portrait ? 26 : 56,
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", gap: 15, width: L.portrait ? "100%" : "46%" }}>
          <Kicker>Built by</Kicker>
          <div
            style={{
              fontFamily: SANS, fontWeight: 600, color: C.white,
              fontSize: L.portrait ? 84 : 70, lineHeight: 0.98, letterSpacing: "-0.03em",
              opacity: headS, transform: `translateY(${interpolate(headS, [0, 1], [24, 0])}px)`,
            }}
          >
            Samir&nbsp;Puri
          </div>
          <div style={{ display: "flex", marginTop: 2 }}>
            <Rule w={L.portrait ? 250 : 210} delay={18} />
          </div>
          <Sub size={L.sub} delay={24}>
            Designed, patched and shipped — one person, one build at a time.
          </Sub>
          <div
            style={{
              fontFamily: MONO, fontSize: L.portrait ? 24 : 19, letterSpacing: "0.14em",
              color: C.white, opacity: spring({ frame: frame - 40, fps, config: { stiffness: 80, damping: 200 } }),
            }}
          >
            samirpuri.com.np
          </div>
        </div>

        <div style={{ width: cardW, display: "flex", flexDirection: "column", gap: 10 }}>
          <div
            style={{
              borderRadius: 20, overflow: "hidden", position: "relative",
              border: "1px solid rgba(255,255,255,0.16)", background: "#fff",
              boxShadow: "0 46px 100px -36px rgba(0,0,0,0.9)",
              opacity: Math.min(1, cardS * 1.35),
              transform: `translateY(${interpolate(cardS, [0, 1], [54, 0])}px) scale(${interpolate(cardS, [0, 1], [0.96, 1])})`,
            }}
          >
            <Img src={staticFile("img/header.png")} style={{ width: "100%", display: "block" }} />
            <div
              style={{
                position: "absolute", left: 0, right: 0, bottom: 0, height: 34,
                background: "linear-gradient(to top, rgba(255,255,255,0.98), rgba(255,255,255,0))",
              }}
            />
            <div
              style={{
                position: "absolute", left: 0, right: 0, bottom: 0, height: 3,
                background: GRAD, boxShadow: `0 0 20px ${C.pink}bb`,
              }}
            />
          </div>
          <div
            style={{
              fontFamily: MONO, fontSize: 12, letterSpacing: "0.2em", color: C.mute,
              textTransform: "uppercase", textAlign: "center",
            }}
          >
            the real header · live build
          </div>
        </div>
      </AbsoluteFill>
      {/* end card */}
      <AbsoluteFill
        style={{
          background: "radial-gradient(60% 50% at 50% 46%, #0A0911 0%, #05060A 72%)",
          alignItems: "center", justifyContent: "center", gap: 20,
          opacity: spring({ frame: frame - 112, fps, config: { stiffness: 420, damping: 200 } }),
        }}
      >
        <div
          style={{
            display: "flex", flexDirection: "column", alignItems: "center", gap: 16,
            opacity: spring({ frame: frame - 124, fps, config: { stiffness: 120, damping: 200 } }),
            transform: `scale(${interpolate(spring({ frame: frame - 124, fps, config: { stiffness: 90, damping: 200 } }), [0, 1], [0.96, 1])})`,
          }}
        >
          <div style={{ fontFamily: SANS, fontWeight: 600, fontSize: L.portrait ? 104 : 76, color: C.white, letterSpacing: "-0.035em", lineHeight: 1 }}>
            InstaNep
          </div>
          <Rule w={L.portrait ? 236 : 196} delay={118} h={3} />
          <div style={{ fontFamily: MONO, fontSize: L.portrait ? 25 : 20, letterSpacing: "0.30em", color: C.dim, textTransform: "uppercase" }}>
            by Samir Puri
          </div>
          <div style={{ fontFamily: MONO, fontSize: L.portrait ? 19 : 15, letterSpacing: "0.16em", color: C.mute, marginTop: 6 }}>
            samirpuri.com.np
          </div>
        </div>
      </AbsoluteFill>
      <Caption {...cap} cap={L.cap} />
    </Stage>
  );
};
