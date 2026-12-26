import { ArrowUpRight, Compass, FileText, Workflow } from "lucide-react";
import {
  MODE_GATEWAY_CONTENT,
  MODE_ORDER,
  type ObservatoryMode,
} from "./mode-gateway";
import { MODE_TEXT, MODE_PILL_BORDER } from "@/components/shell/mode-accent";
import { profileData } from "@/data/profile/data";

const paths = {
  recruiter: { icon: FileText, task: "Review projects, résumé and contact" },
  explorer: { icon: Compass, task: "Follow a project through its versions" },
  engineer: { icon: Workflow, task: "Trace decisions back to source code" },
};

export function CompactEntry({
  enter,
}: {
  enter: (mode: ObservatoryMode) => void;
}) {
  return (
    <section
      aria-labelledby="entry-title"
      className="mx-auto max-w-lg text-observatory-ink"
    >
      <p className="font-mono text-xs uppercase tracking-[0.16em] text-observatory-amber">
        {profileData.name} · Portfolio
      </p>
      <h1 id="entry-title" className="my-4 text-3xl font-medium tracking-tight">
        Where would you like to start?
      </h1>
      <div className="grid gap-3">
        {MODE_ORDER.map((mode) => {
          const { icon: Icon, task } = paths[mode];
          return (
            <button
              type="button"
              key={mode}
              onClick={() => enter(mode)}
              className={`flex w-full items-center gap-3 rounded-2xl border bg-observatory-panel/90 p-3 text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-observatory-ink ${MODE_PILL_BORDER[mode]}`}
            >
              <Icon
                aria-hidden="true"
                size={22}
                className={`shrink-0 ${MODE_TEXT[mode]}`}
              />
              <span className="flex-1">
                <span
                  className={`block font-mono text-xs uppercase tracking-widest ${MODE_TEXT[mode]}`}
                >
                  {MODE_GATEWAY_CONTENT[mode].title}
                </span>
                <span className="mt-1 block text-base leading-5">{task}</span>
              </span>
              <ArrowUpRight aria-hidden="true" size={18} className="shrink-0" />
            </button>
          );
        })}
      </div>
      <p className="mt-4 text-sm text-observatory-muted">
        Switch perspectives anytime from the top bar.
      </p>
    </section>
  );
}
