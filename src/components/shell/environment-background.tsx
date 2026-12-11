import type { ObservatoryMode } from "@/lib/observatory-mode";

/**
 * Decorative backdrop for the gateway and each mode. Images, shading and the
 * gradient fallback are all CSS (see globals.css), so a missing file needs no
 * error handling.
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
    />
  );
}
