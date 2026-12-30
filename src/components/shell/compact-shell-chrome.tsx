"use client";

import { FullscreenToggle } from "./mobile-viewport";
import { useSheetHistory } from "./use-sheet-history";
import { useState } from "react";
import type { AppDefinition } from "./apps/contract";
import { appTitle } from "./apps/registry";
import { Icon } from "./icons";
import { ModalOverlay } from "./modal-overlay";
import { ModeSwitch, OPEN_MODE_SWITCH_EVENT } from "./mode-switch";
import { SocialLinks } from "./social-links";
import { OPEN_FEEDBACK_EVENT } from "@/features/insights/visitor-tools";
import { listable } from "./notification-model";
import { REDUCED_MOTION_CSS, useMotionPreference } from "./motion-preference";
import type { ObservatoryMode } from "@/lib/observatory-mode";
import { useObservatoryStore } from "@/state/use-observatory-store";
import packageJson from "../../../package.json";

const THIRD = {
  recruiter: { id: "contact", label: "Contact", icon: "profile" },
  explorer: { id: "journey", label: "Journey", icon: "journey" },
  engineer: { id: "engine-room", label: "Engine Room", icon: "engine" },
} as const;

const MORE_ORDER = [
  "profile",
  "certifications",
  "discover",
  "assistant",
  "lab",
  "terminal",
  "observatory-index",
  "trash",
];
const ROW =
  "flex min-h-11 w-full items-center rounded-xl border border-white/10 px-4 py-2 text-left text-sm text-observatory-ink hover:bg-white/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-observatory-amber";
const TAB =
  "flex min-h-14 min-w-0 flex-col items-center justify-center gap-1 rounded-xl px-1 py-1 text-center font-mono text-xs leading-tight focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-observatory-amber";
const HEADER_BUTTON =
  "flex min-h-11 min-w-11 items-center justify-center rounded-lg px-2 text-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-observatory-amber";

type Props = {
  mode: ObservatoryMode;
  apps: readonly AppDefinition[];
  project: string | null;
  onHome: () => void;
  onProjects: () => void;
  onThird: () => void;
  onApp: (id: AppDefinition["id"]) => void;
  onContact: () => void;
  onSearch: () => void;
  onBack: () => void;
  onClose: (id: string) => void;
  onReset: () => void;
};

/** The compact shell has one navigation bar and one More sheet in every mode. */
export function CompactShellChrome({
  mode,
  apps,
  project,
  onHome,
  onProjects,
  onThird,
  onApp,
  onContact,
  onSearch,
  onBack,
  onClose,
  onReset,
}: Props) {
  const activeId = useObservatoryStore((state) => state.activeWindowId);
  const windows = useObservatoryStore((state) => state.windows);
  const notifications = useObservatoryStore((state) => state.notifications);
  const markAllRead = useObservatoryStore(
    (state) => state.markAllNotificationsRead,
  );
  const clearNotification = useObservatoryStore(
    (state) => state.clearNotification,
  );
  const motion = useMotionPreference();
  const active = windows.find(
    (item) => item.id === activeId && item.isOpen && !item.isMinimized,
  );
  const third = THIRD[mode];
  const selected = !active
    ? "home"
    : active.id === "projects" || active.id === third.id
      ? active.id
      : "more";
  const [more, setMore] = useState(false);
  const openMore = () => setMore(true);
  const closeMore = useSheetHistory(
    "more",
    more,
    () => setMore(false),
    openMore,
  );
  const navigate = (action: () => void) => {
    if (more) closeMore(action);
    else action();
  };
  const entries = [...apps]
    .filter((app) => app.id !== third.id)
    .sort((a, b) => MORE_ORDER.indexOf(a.id) - MORE_ORDER.indexOf(b.id));
  const notices = listable(notifications, Date.now());

  return (
    <>
      <header
        data-compact-header
        className="sticky top-0 z-[900] flex min-h-14 items-center gap-1 border-b border-white/10 bg-observatory-panel/95 px-[max(0.5rem,env(safe-area-inset-left,0px))] pt-[env(safe-area-inset-top,0px)] pr-[max(0.5rem,env(safe-area-inset-right,0px))] backdrop-blur"
      >
        <style>{REDUCED_MOTION_CSS}</style>
        {active ? (
          <button type="button" className={HEADER_BUTTON} onClick={onBack}>
            <span aria-hidden="true">‹</span>
            <span className="sr-only">Back</span>
          </button>
        ) : (
          <button type="button" className={HEADER_BUTTON} onClick={onHome}>
            My
          </button>
        )}
        <div className="min-w-0 flex-1 truncate text-sm font-medium">
          {active
            ? active.id === "projects" && project
              ? "Project detail"
              : active.title
            : null}
          <div className={active ? "hidden" : ""}>
            <ModeSwitch />
          </div>
        </div>
        <FullscreenToggle />
        <button
          type="button"
          className={HEADER_BUTTON}
          aria-label="Search"
          onClick={() => navigate(onSearch)}
        >
          <Icon name="search" />
        </button>
        {active ? (
          <button
            type="button"
            className={HEADER_BUTTON}
            aria-label={`Close ${active.title}`}
            onClick={() => onClose(active.id)}
          >
            <span aria-hidden="true">×</span>
          </button>
        ) : null}
      </header>

      <nav
        aria-label="Applications"
        data-compact-nav
        className="fixed inset-x-0 bottom-0 z-[1000] grid grid-cols-4 gap-1 border-t border-white/10 bg-observatory-panel/95 px-[max(0.5rem,env(safe-area-inset-left,0px))] pb-[max(0.5rem,env(safe-area-inset-bottom,0px))] pt-1 pr-[max(0.5rem,env(safe-area-inset-right,0px))] backdrop-blur lg:hidden"
      >
        {[
          { id: "home", label: "Home", icon: "grid" as const, action: onHome },
          {
            id: "projects",
            label: "Projects",
            icon: "projects" as const,
            action: onProjects,
          },
          {
            id: third.id,
            label: third.label,
            icon: third.icon,
            action: onThird,
          },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            aria-current={selected === item.id ? "page" : undefined}
            className={`${TAB} ${selected === item.id ? "bg-white/10 text-observatory-ink" : "text-observatory-muted"}`}
            onClick={() => navigate(item.action)}
          >
            <Icon name={item.icon} />
            <span>{item.label}</span>
          </button>
        ))}
        <button
          type="button"
          aria-current={selected === "more" ? "page" : undefined}
          aria-haspopup="dialog"
          aria-expanded={more}
          className={`${TAB} ${more || selected === "more" ? "bg-white/10 text-observatory-ink" : "text-observatory-muted"}`}
          onClick={openMore}
        >
          <Icon name="grid" />
          <span>More</span>
        </button>
      </nav>

      {more ? (
        <ModalOverlay title="More" sheet onClose={() => closeMore()}>
          <div className="space-y-2 text-left">
            {process.env.NEXT_PUBLIC_INSIGHTS_ENABLED === "true" ? (
              <button
                className={ROW}
                onClick={() =>
                  closeMore(() =>
                    window.dispatchEvent(new Event(OPEN_FEEDBACK_EVENT)),
                  )
                }
              >
                Feedback &amp; privacy
              </button>
            ) : null}
            {mode !== "recruiter" ? (
              <button className={ROW} onClick={() => closeMore(onContact)}>
                Contact
              </button>
            ) : null}
            {entries.map((app) => (
              <button
                key={app.id}
                className={ROW}
                onClick={() => closeMore(() => onApp(app.id))}
              >
                {appTitle(app, mode)}
              </button>
            ))}
            <button className={ROW} onClick={() => closeMore(onSearch)}>
              Search actions and projects
            </button>
            <button
              className={ROW}
              onClick={() =>
                closeMore(() =>
                  window.dispatchEvent(new Event(OPEN_MODE_SWITCH_EVENT)),
                )
              }
            >
              Switch perspective
            </button>
            <details className="rounded-xl border border-white/10 p-3 text-sm">
              <summary className="min-h-11 cursor-pointer py-3">
                Notifications ({notices.length})
              </summary>
              <div className="space-y-2 pt-2">
                {notices.length ? (
                  notices.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-start gap-2 rounded-lg bg-white/5 p-2"
                    >
                      <span className="min-w-0 flex-1">{item.message}</span>
                      <button
                        type="button"
                        className="min-h-11 px-2 underline"
                        onClick={() => clearNotification(item.id)}
                      >
                        Dismiss
                      </button>
                    </div>
                  ))
                ) : (
                  <p className="text-observatory-muted">
                    No recent notifications.
                  </p>
                )}
                {notices.length ? (
                  <button type="button" className={ROW} onClick={markAllRead}>
                    Mark all read
                  </button>
                ) : null}
              </div>
            </details>
            <button
              type="button"
              className={ROW}
              aria-pressed={motion.reduced}
              disabled={motion.system}
              onClick={motion.toggle}
            >
              Reduced motion: {motion.reduced ? "On" : "Off"}
              {motion.system ? " (system setting)" : ""}
            </button>
            <p className="px-4 text-xs text-observatory-muted">
              Mystify v{packageJson.version}
            </p>
            <div className="pt-2">
              <SocialLinks />
            </div>
            <button className={ROW} onClick={() => closeMore(onReset)}>
              Reset Observatory
            </button>
            <button className={ROW} onClick={() => closeMore()}>
              Close More
            </button>
          </div>
        </ModalOverlay>
      ) : null}
    </>
  );
}
