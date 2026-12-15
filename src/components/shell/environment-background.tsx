import type { ObservatoryMode } from "@/lib/observatory-mode";
import { AmbientGeometry } from "./ambient-geometry";

/**
 * Decorative backdrop for the gateway and each mode. Images, shading and the
 * gradient fallback are all CSS (see globals.css), so a missing file needs no
 * error handling. Every mode also carries a faint ambient layer.
 */
export function EnvironmentBackground({
  mode,
}: {
  mode: ObservatoryMode | null;
}) {
  return (
    <div
      aria-hidden="true"
      className="observatory-env"
      data-environment={mode ?? "gateway"}
    >
      <AmbientGeometry mode={mode} />
    </div>
  );
}
