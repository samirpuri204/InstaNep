import React from "react";
import {
  AbsoluteFill, Audio, Sequence, interpolate, staticFile, useCurrentFrame, useVideoConfig,
} from "remotion";
import { layoutOf } from "./theme";
import { SceneAds, SceneBrand, SceneFeatures, SceneServers } from "./scenes-a";
import { SceneCredit, SceneCustom, SceneFast } from "./scenes-b";
import { FrameRail } from "./components";

const FPS = 30;

type Cut = { id: string; from: number; dur: number; vo: string; voAt: number; voDur: number; en: string };

export const CUTS: Cut[] = [
  { id: "brand", from: 0, dur: 168, vo: "audio/v1.mp3", voAt: 0.80, voDur: 4.72,
    en: "This is InstaNep — a private Instagram, built by Samir Puri." },
  { id: "servers", from: 168, dur: 192, vo: "audio/v2.mp3", voAt: 6.20, voDur: 5.52,
    en: "It is the real Instagram app — talking straight to Instagram's servers." },
  { id: "features", from: 360, dur: 228, vo: "audio/v3.mp3", voAt: 12.55, voDur: 6.80,
    en: "Feed, Reels, Stories, DMs, video calls — every feature works as before." },
  { id: "ads", from: 588, dur: 150, vo: "audio/v4.mp3", voAt: 20.10, voDur: 4.08,
    en: "One change only — ads, completely blocked." },
  { id: "fast", from: 738, dur: 192, vo: "audio/v5.mp3", voAt: 25.10, voDur: 5.52,
    en: "Fast, light, clean — no sponsored post ever interrupts you." },
  { id: "custom", from: 930, dur: 174, vo: "audio/v6.mp3", voAt: 31.50, voDur: 4.96,
    en: "Name, icon and colour — customised to whatever you want." },
  { id: "credit", from: 1104, dur: 186, vo: "audio/v7.mp3", voAt: 37.45, voDur: 3.84,
    en: "InstaNep. Your Instagram, your rules." },
];

export const TOTAL_FRAMES = 1290;
export const FPS_OUT = FPS;

const SceneWrap: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const frame = useCurrentFrame();
  const s = interpolate(frame, [0, 5], [0, 1], { extrapolateRight: "clamp" });
  return (
    <AbsoluteFill
      style={{
        opacity: s,
        transform: `scale(${interpolate(frame, [0, 26], [1.018, 1], { extrapolateRight: "clamp" })})`,
      }}
    >
      {children}
    </AbsoluteFill>
  );
};

const LABELS: Record<string, string> = {
  brand: "InstaNep · ad-free build",
  servers: "Real Instagram",
  features: "Every feature",
  ads: "Ads blocked",
  fast: "Daily use",
  custom: "Custom build",
  credit: "Samir Puri",
};

export const Promo: React.FC<{ format?: "vertical" | "landscape" }> = () => {
  const { width, height } = useVideoConfig();
  const L = layoutOf(width, height);
  const frame = useCurrentFrame();
  const active = CUTS.reduce((acc, c, i) => (frame >= c.from ? i : acc), 0);

  const capOf = (c: Cut) => ({
    text: c.en,
    from: Math.round((c.voAt - c.from / FPS) * FPS),
    dur: Math.round(c.voDur * FPS) + 16,
  });

  return (
    <AbsoluteFill style={{ backgroundColor: "#05060A" }}>
      <Audio src={staticFile("audio/bed.wav")} volume={0.52} />

      {CUTS.map((c) => (
        <Sequence key={c.id} from={c.from} durationInFrames={c.dur} name={c.id}>
          <SceneWrap>
            {c.id === "brand" && <SceneBrand L={L} />}
            {c.id === "servers" && <SceneServers L={L} cap={capOf(c)} />}
            {c.id === "features" && <SceneFeatures L={L} cap={capOf(c)} />}
            {c.id === "ads" && <SceneAds L={L} cap={capOf(c)} />}
            {c.id === "fast" && <SceneFast L={L} cap={capOf(c)} />}
            {c.id === "custom" && <SceneCustom L={L} cap={capOf(c)} />}
            {c.id === "credit" && <SceneCredit L={L} cap={capOf(c)} />}
          </SceneWrap>
          <Sequence from={Math.round((c.voAt - c.from / FPS) * FPS)} durationInFrames={Math.round(c.voDur * FPS) + 20}>
            <Audio src={staticFile(c.vo)} volume={1} />
          </Sequence>
        </Sequence>
      ))}

      <FrameRail
        index={active + 1}
        total={CUTS.length}
        label={LABELS[CUTS[active].id]}
        progress={Math.min(1, frame / TOTAL_FRAMES)}
        pad={L.pad}
        size={L.portrait ? 15 : 13}
      />
    </AbsoluteFill>
  );
};
