import { useEffect, useState } from "react";
import { continueRender, delayRender, staticFile } from "remotion";

const FACES: { file: string; weight: string }[] = [
  { file: "fonts/Poppins-SemiBold.ttf", weight: "600" },
  { file: "fonts/Poppins-Medium.ttf", weight: "500" },
];

export const useFonts = () => {
  const [handle] = useState(() => delayRender("Loading Poppins"));
  useEffect(() => {
    let cancelled = false;
    Promise.all(
      FACES.map(async ({ file, weight }) => {
        const face = new FontFace("Poppins", `url(${staticFile(file)})`, { weight, style: "normal" });
        await face.load();
        if (!cancelled) (document.fonts as unknown as { add: (f: FontFace) => void }).add(face);
      }),
    )
      .then(() => document.fonts.ready)
      .then(() => continueRender(handle))
      .catch(() => continueRender(handle));
    return () => {
      cancelled = true;
    };
  }, [handle]);
};
