"use client";

import type { CSSProperties } from "react";
import type { ObservatoryMode } from "@/lib/observatory-mode";
import { Stardust } from "./stardust";
import { useChosenBackground } from "./background-choice";

/**
 * Decorative backdrop for the gateway and each mode. Images, shading and the
 * gradient fallback are all CSS (see globals.css), so a missing file needs no
 * error handling. Every mode also carries a layer of stardust.
 */
export function EnvironmentBackground({
  mode,
}: {
  mode: ObservatoryMode | null;
}) {
  // A background picked from the context menu overrides the CSS default.
  const chosen = useChosenBackground(mode ?? "gateway");
  return (
    <div
      aria-hidden="true"
      className="observatory-env"
      data-environment={mode ?? "gateway"}
      style={
        chosen
          ? ({ "--env-image": `url("${chosen}")` } as CSSProperties)
          : undefined
      }
    >
      <Stardust mode={mode} />
    </div>
  );
}
