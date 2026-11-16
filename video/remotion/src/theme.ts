export const C = {
  ink: "#05060A",
  ink2: "#0A0C12",
  white: "#FFFFFF",
  dim: "rgba(255,255,255,0.66)",
  mute: "rgba(255,255,255,0.40)",
  line: "rgba(255,255,255,0.10)",
  gold: "#FFD36E",
  pink: "#FF4D8D",
  violet: "#7B5CFF",
  cyan: "#35E0D6",
};

export const GRAD = `linear-gradient(96deg, ${C.gold} 0%, ${C.pink} 52%, ${C.violet} 100%)`;

export const MONO =
  'ui-monospace, "SF Mono", SFMono-Regular, Menlo, "Roboto Mono", monospace';
export const SANS = "Poppins, system-ui, -apple-system, BlinkMacSystemFont, sans-serif";

export type Layout = {
  w: number;
  h: number;
  portrait: boolean;
  pad: number;
  head: number;      // headline size
  sub: number;       // body size
  cap: number;       // caption size
  kicker: number;
  phoneW: number;
  gap: number;
};

export const layoutOf = (w: number, h: number): Layout => {
  const portrait = h > w;
  return portrait
    ? {
        w, h, portrait, pad: Math.round(w * 0.075), head: 96, sub: 34, cap: 33,
        kicker: 21, phoneW: Math.round(w * 0.585), gap: 34,
      }
    : {
        w, h, portrait, pad: 96, head: 88, sub: 28, cap: 27,
        kicker: 18, phoneW: 436, gap: 56,
      };
};

/** deterministic pseudo random */
export const rnd = (i: number, seed = 1) => {
  const x = Math.sin(i * 127.1 + seed * 311.7) * 43758.5453;
  return x - Math.floor(x);
};

export const clamp = { extrapolateLeft: "clamp" as const, extrapolateRight: "clamp" as const };
