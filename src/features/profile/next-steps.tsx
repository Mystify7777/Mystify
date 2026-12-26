import React from "react";
import type { AppProps } from "@/components/shell/apps/contract";
import type { ProfileAccent } from "@/features/profile/accent";

/** The end of the profile: two ways on, so it is not a dead end. */
export function NextSteps({
  accent,
  leaveFor,
}: {
  accent: ProfileAccent;
  leaveFor: NonNullable<AppProps["leaveFor"]>;
}) {
  const button = `min-h-11 rounded-lg border px-4 py-2 font-mono text-xs hover:bg-white/10 focus-visible:outline focus-visible:outline-2 ${accent.focus}`;
  return (
    <nav
      aria-label="Where next"
      data-next-steps=""
      className={`rounded-2xl border p-5 text-center ${accent.border} ${accent.wash}`}
    >
      <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-observatory-muted">
        Where next
      </p>
      <div className="mt-3 flex flex-wrap justify-center gap-3">
        <button
          type="button"
          onClick={() => leaveFor("projects")}
          className={`${button} ${accent.border} ${accent.text}`}
        >
          See the projects <span aria-hidden="true">→</span>
        </button>
        <button
          type="button"
          onClick={() => leaveFor("contact")}
          className={`${button} border-white/15 text-observatory-ink`}
        >
          Get in touch <span aria-hidden="true">→</span>
        </button>
      </div>
    </nav>
  );
}
