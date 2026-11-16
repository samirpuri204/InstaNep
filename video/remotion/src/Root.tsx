import React from "react";
import { Composition } from "remotion";
import { Promo, TOTAL_FRAMES } from "./Promo";

export const RemotionRoot: React.FC = () => (
  <>
    <Composition
      id="InstaNep-9x16"
      component={Promo}
      durationInFrames={TOTAL_FRAMES}
      fps={30}
      width={1080}
      height={1920}
      defaultProps={{ format: "vertical" as const }}
    />

  </>
);
