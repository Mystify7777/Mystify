"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import { SocialLinks } from "./social-links";
import { ChaosGate } from "@/components/shell/chaos";
import { ChaosPanel } from "@/components/shell/chaos-panel";
import { CommandPalette } from "@/components/shell/command-palette";
import { ShellContextMenu } from "@/components/shell/context-menu";
import { Dock } from "@/components/shell/dock";
import { CompactShellChrome } from "@/components/shell/compact-shell-chrome";
import { useMobileViewport } from "./mobile-viewport";
import { CompactEntry } from "@/components/modes/compact-entry";
import { ModeSelector } from "@/components/modes/mode-selector";
import { Notifications } from "@/components/shell/notifications";
import { EnvironmentBackground } from "./environment-background";
import { ChromeController } from "@/components/shell/chrome-controller";
import {
  toggleChromePreference,
  useCanAutoHide,
  useChromePreference,
} from "@/components/shell/chrome-visibility";
import { StatusBar } from "@/components/shell/status-bar";
import { StatusStrip } from "@/components/shell/status-strip";
import { WindowManager, useIsDesktop } from "@/components/shell/window-manager";
import { useCompactHistory } from "./use-compact-history";
import {
  DesktopIcons,
  type DesktopIcon,
} from "@/components/shell/desktop-icons";
import { useWindowBudget } from "@/components/shell/use-window-budget";
import { SummaryCommand } from "@/features/insights/summary-overlay";
import { preserveLegacyPreference } from "@/features/insights/measurement";
import { VisitorTools } from "@/features/insights/visitor-tools";
import { ModalOverlay } from "@/components/shell/modal-overlay";
import { resetObservatory } from "@/components/shell/reset-observatory";
import { ResetObservatoryDialog } from "@/components/shell/reset-observatory-dialog";
import { QuickAccessDesktop } from "@/features/recruiter/quick-access";
import { useShellCommand } from "@/components/shell/use-shell-command";
import { useShellCommands } from "@/components/shell/use-shell-commands";
import { ModeBootSequence } from "@/features/mode-boot";
import { RecruiterContactCard } from "@/features/recruiter/contact-card";
import { EngineerDesktop } from "@/features/engineer/engineer-desktop";
import {
  CompactExplorer,
  emptyDiscovery,
} from "@/features/explorer/compact-explorer";
import { ExplorerDesktop } from "@/features/explorer/explorer-desktop";
import type { ObservatoryMode } from "@/lib/observatory-mode";
import { appRegistry } from "@/components/shell/apps/app-registry";
import type { AppId, AppIntent } from "@/components/shell/apps/contract";
import {
  buildAppCommands,
  effectiveMode,
  planLaunch,
  appTitle,
  type LaunchRequest,
} from "@/components/shell/apps/registry";
import { sharedProject } from "@/features/projects/project-link";
import { getProjects } from "@/data/registry/store";
import { investigationsFor } from "@/features/engineer/engine-room/investigation/registry";
import {
  LiveProjectFrame,
  OpenInNewTab,
} from "@/features/live/live-project-window";
import {
  getLiveProjects,
  isLiveWindowId,
  siteIconUrl,
  type LiveProject,
} from "@/features/live/live-projects";
import { projectLabel } from "@/features/projects/portfolio";
import { ProjectsApp } from "@/features/projects/projects-app";
import { canOfferFullscreen } from "@/features/observatory-boot/fullscreen";
import { FullscreenPrompt } from "@/features/observatory-boot/fullscreen-prompt";
import { ObservatoryBootSequence } from "@/features/observatory-boot/boot-sequence";
import {
  INTRO_SEEN_KEY,
  MODE_INTRO_KEYS,
  clearIntroSeen,
  hasSeenIntro,
  markIntroSeen,
} from "@/features/observatory-boot/boot-state";
import { useObservatoryStore } from "@/state/use-observatory-store";

const CONTACT_WINDOW = {
  id: "contact",
  title: "Contact",
  appId: "contact",
};

const SHELL_BUTTON =
  "rounded-xl border border-white/10 px-4 py-2 [@media(pointer:coarse)]:min-h-11 font-mono text-xs text-observatory-muted transition duration-observatory hover:bg-white/5 hover:text-observatory-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-observatory-amber";

// The shell owns which project the shared Projects App shows. Recruiter cards
// and the evolution chain both request a project through the same callback.
const PROJECTS_WINDOW = {
  id: "projects",
  title: "Projects",
  appId: "projects",
};

/** An app's window title in a mode, or its id if it is not registered. */
function launchTitle(appId: string, mode: ObservatoryMode | null): string {
  const app = appRegistry.get(appId);
  return app ? appTitle(app, mode) : appId;
}

export function ObservatoryShell({
  delivery = null,
}: { delivery?: "inbox" | "webhook" | null } = {}) {
  const mode = useObservatoryStore((state) => state.mode);
  const hydrateMode = useObservatoryStore((state) => state.hydrateMode);
  const setMode = useObservatoryStore((state) => state.setMode);
  const openWindow = useObservatoryStore((state) => state.openWindow);
  const restoreWindow = useObservatoryStore((state) => state.restoreWindow);
  const addNotification = useObservatoryStore((state) => state.addNotification);
  const setWindowTitle = useObservatoryStore((state) => state.setWindowTitle);

  // An app a mode names differently keeps its window title in step with a mode
  // switch: an open "Recycle Bin" becomes the "Archive Vault" in Explorer.
  useEffect(() => {
    for (const item of useObservatoryStore.getState().windows) {
      const app = appRegistry.get(item.appId);
      if (app?.titles) setWindowTitle(item.id, appTitle(app, mode));
    }
  }, [mode, setWindowTitle]);
  const { openWithinLimit, notice, dismissNotice } = useWindowBudget();
  const windows = useObservatoryStore((state) => state.windows);
  // At the gateway there is no mode, so no launchers: the dock would be an
  // empty pill saying "no open windows". It appears with a mode, or as soon as
  // a window is open, since the dock is where that window is found again.
  const showDock = mode !== null || windows.some((item) => item.isOpen);
  useMobileViewport();
  const desktop = useIsDesktop();
  const compactShell =
    !desktop &&
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    mode !== null;
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [summaryOpen, setSummaryOpen] = useState(false);
  const showSummary =
    process.env.NEXT_PUBLIC_SUMMARY_ENABLED === "true" &&
    (mode === "engineer" || mode === "explorer");
  useEffect(() => {
    if (!showSummary) setSummaryOpen(false);
  }, [showSummary]);
  // Reset Observatory asks first; nothing is cleared until this is confirmed.
  const [resetPending, setResetPending] = useState(false);
  // "checking" keeps the intro out of the server markup, so a returning
  // visitor never sees it flash before storage has been read.
  const [intro, setIntro] = useState<
    "checking" | "prompt" | "playing" | "done"
  >("checking");
  const [compactEntry, setCompactEntry] = useState(false);
  const observatoryBootComplete = intro === "done";
  // Each mode's own entrance plays once, then is skipped (same flags as the
  // Observatory intro, one per mode).
  const [modeBootDone, setModeBootDone] = useState({
    recruiter: false,
    explorer: false,
    engineer: false,
  });
  const recruiterBootComplete = modeBootDone.recruiter;
  const [requestedProjectId, setRequestedProjectId] = useState<string | null>(
    null,
  );
  // The app window the visitor was in when they opened a project, so the
  // detail can offer a way back to it.
  const [projectOrigin, setProjectOrigin] = useState<AppId | null>(null);
  const [discovery, setDiscovery] = useState(emptyDiscovery);
  const [lastStop, setLastStop] = useState<string | null>(null);
  useEffect(() => {
    if (mode === "explorer" && requestedProjectId?.startsWith("aquaveda-v"))
      setLastStop(requestedProjectId);
  }, [mode, requestedProjectId]);
  useCompactHistory(requestedProjectId, setRequestedProjectId);

  // The shell owns each registry app's intent (the contract's AppProps).
  const [appIntents, setAppIntents] = useState<
    Partial<Record<AppId, AppIntent>>
  >({});

  const [startedAt, setStartedAt] = useState<number | null>(null);
  const surfaceRef = useRef<HTMLDivElement>(null);
  // The Portfolio navigation wraps on narrow screens, so its height varies.
  // Publish where it ends so the fixed desktop icons start below it.
  const publishNavEnd = useCallback((nav: HTMLElement | null) => {
    if (!nav) return;
    const root = document.documentElement;
    const publish = () => {
      let top = 0;
      for (
        let el: HTMLElement | null = nav;
        el;
        el = el.offsetParent as HTMLElement | null
      ) {
        top += el.offsetTop;
      }
      root.style.setProperty(
        "--desktop-icons-top",
        `${top + nav.offsetHeight + 8}px`,
      );
    };
    publish();
    const observer =
      typeof ResizeObserver === "undefined"
        ? null
        : new ResizeObserver(publish);
    observer?.observe(nav);
    window.addEventListener("resize", publish);
    return () => {
      observer?.disconnect();
      window.removeEventListener("resize", publish);
      root.style.removeProperty("--desktop-icons-top");
    };
  }, []);

  useEffect(() => {
    if (process.env.NEXT_PUBLIC_INSIGHTS_ENABLED === "true")
      preserveLegacyPreference();
    hydrateMode();
    const smallScreen = window.matchMedia?.("(max-width: 1023px)");
    const compact = smallScreen?.matches ?? false;
    setCompactEntry(compact);
    setIntro(
      compact || hasSeenIntro(INTRO_SEEN_KEY)
        ? "done"
        : canOfferFullscreen()
          ? "prompt"
          : "playing",
    );
    setModeBootDone({
      recruiter: hasSeenIntro(MODE_INTRO_KEYS.recruiter),
      explorer: hasSeenIntro(MODE_INTRO_KEYS.explorer),
      engineer: hasSeenIntro(MODE_INTRO_KEYS.engineer),
    });
    setStartedAt(Date.now());
  }, [hydrateMode]);

  // Re-evaluate while the visitor is choosing, including device emulation
  // enabled after a desktop load. Never interrupt an active perspective.
  useEffect(() => {
    if (mode !== null) return;
    const query = window.matchMedia?.("(max-width: 1023px)");
    const resize = () => {
      setCompactEntry(Boolean(query?.matches));
      if (query?.matches) setIntro("done");
    };
    query?.addEventListener?.("change", resize);
    return () => query?.removeEventListener?.("change", resize);
  }, [mode]);

  const startIntro = useCallback(() => setIntro("playing"), []);
  const completeObservatoryBoot = useCallback(() => {
    markIntroSeen(INTRO_SEEN_KEY);
    setIntro("done");
  }, []);

  const completeModeBoot = useCallback(
    (entered: keyof typeof MODE_INTRO_KEYS) => {
      markIntroSeen(MODE_INTRO_KEYS[entered]);
      setModeBootDone((current) => ({ ...current, [entered]: true }));
    },
    [],
  );
  const enterCompactMode = useCallback(
    (selected: ObservatoryMode) => {
      completeObservatoryBoot();
      completeModeBoot(selected);
      setMode(selected);
    },
    [completeObservatoryBoot, completeModeBoot, setMode],
  );

  const completeRecruiterBoot = useCallback(
    () => completeModeBoot("recruiter"),
    [completeModeBoot],
  );
  const completeExplorerBoot = useCallback(
    () => completeModeBoot("explorer"),
    [completeModeBoot],
  );
  const completeEngineerBoot = useCallback(
    () => completeModeBoot("engineer"),
    [completeModeBoot],
  );

  const openProjects = useCallback(
    (projectId: string) => {
      const { activeWindowId, windows: current } =
        useObservatoryStore.getState();
      // Opening from inside the Projects window keeps whatever it came from.
      if (activeWindowId !== PROJECTS_WINDOW.id) {
        const from = appRegistry.get(activeWindowId ?? "");
        const open = current.some(
          (item) => item.id === activeWindowId && item.isOpen,
        );
        setProjectOrigin(from && open ? from.id : null);
      }
      if (openWithinLimit(PROJECTS_WINDOW)) setRequestedProjectId(projectId);
    },
    [openWithinLimit],
  );

  const showProjectsIndex = useCallback(() => {
    if (openWithinLimit(PROJECTS_WINDOW)) setRequestedProjectId(null);
  }, [openWithinLimit]);

  // A shared link (?project=<id>) opens that project once. It waits for boot
  // and for a mode, so first-time visitors still choose their perspective and
  // the project renders at that depth. Unknown ids reach the not-found view.
  const linkHandled = useRef(false);
  useEffect(() => {
    if (!observatoryBootComplete || mode === null || linkHandled.current)
      return;
    linkHandled.current = true;
    const projectId = sharedProject(window.location.search);
    if (projectId) openProjects(projectId);
  }, [observatoryBootComplete, mode, openProjects]);

  // The dock returns to an open (or minimized) Projects window where the
  // visitor left it; otherwise it opens the index.
  const openProjectsFromDock = useCallback(() => {
    const isOpen = useObservatoryStore
      .getState()
      .windows.some((item) => item.id === PROJECTS_WINDOW.id && item.isOpen);
    if (isOpen) restoreWindow(PROJECTS_WINDOW.id);
    else showProjectsIndex();
  }, [restoreWindow, showProjectsIndex]);

  const compactHome = useCallback(() => {
    const state = useObservatoryStore.getState();
    state.windows.forEach((item) => {
      if (item.isOpen && !item.isMinimized) state.minimizeWindow(item.id);
    });
    window.requestAnimationFrame(() =>
      document
        .querySelector<HTMLElement>("[data-shell-surface]")
        ?.focus({ preventScroll: true }),
    );
  }, []);

  const compactBack = useCallback(() => {
    const index = history.state?.observatoryWindow?.index;
    if (Number.isSafeInteger(index) && index > 0) {
      history.back();
      return;
    }
    const activeId = useObservatoryStore.getState().activeWindowId;
    if (activeId === "projects" && requestedProjectId)
      setRequestedProjectId(null);
    else if (activeId) useObservatoryStore.getState().closeWindow(activeId);
  }, [requestedProjectId]);

  // From the end of one app on to the next. Closing first frees its place, so
  // the window limit never refuses the move.
  const handOff = useCallback(
    (from: string, destination: "projects" | "contact") => {
      useObservatoryStore.getState().closeWindow(from);
      if (destination === "projects") showProjectsIndex();
      else openWithinLimit(CONTACT_WINDOW);
      window.requestAnimationFrame(() =>
        document
          .querySelector<HTMLElement>(`[data-window="${destination}"]`)
          ?.focus({ preventScroll: true }),
      );
    },
    [showProjectsIndex, openWithinLimit],
  );

  const openPalette = useCallback(() => setPaletteOpen(true), []);

  const togglePalette = useCallback(() => setPaletteOpen((open) => !open), []);

  // Launch a registry app. The plan (window budget, mode surfacing, target
  // support) is decided by planLaunch; a refusal is said, never silent.
  const launchApp = useCallback(
    (request: LaunchRequest) => {
      const { mode: currentMode, windows: currentWindows } =
        useObservatoryStore.getState();
      const plan = planLaunch(
        appRegistry,
        { mode: currentMode, windows: currentWindows },
        request,
      );
      if (plan.kind === "launch") {
        const launchIntent = plan.intent;
        if (launchIntent) {
          setAppIntents((current) => ({
            ...current,
            [plan.window.appId]: {
              view: current[plan.window.appId]?.view,
              ...launchIntent,
            },
          }));
        }
        openWindow(plan.window);
        return;
      }
      if (plan.kind === "window-limit") {
        openWithinLimit({
          id: request.appId,
          appId: request.appId,
          title: launchTitle(request.appId, currentMode),
        });
        return;
      }
      const title = launchTitle(request.appId, currentMode);
      addNotification({
        id: `launch-${request.appId}-${Date.now()}`,
        createdAt: Date.now(),
        message: `${title} is not available here.`,
        severity: "warning",
      });
    },
    [openWindow, openWithinLimit, addNotification],
  );

  const surfacedApps = appRegistry.forMode(mode);
  // An app with a window, open or suspended, stays mounted: a window the mode
  // does not offer is hidden (see useWindowBudget), never unmounted, so it
  // comes back with its content as it was.
  const mountedApps = appRegistry
    .all()
    .filter(
      (app) =>
        surfacedApps.includes(app) ||
        windows.some(
          (item) => item.id === app.id && (item.isOpen || item.isSuspended),
        ),
    );
  // Hosted projects. Every project with a recorded URL can have a window; the
  // mode decides which of them sit on its desktop.
  const allLive = useMemo(() => getLiveProjects(getProjects(), "explorer"), []);
  const modeLive = useMemo(() => getLiveProjects(getProjects(), mode), [mode]);
  const openLive = useCallback(
    (project: LiveProject) =>
      openWithinLimit({
        id: project.windowId,
        title: project.title,
        appId: "live",
      }),
    [openWithinLimit],
  );
  const liveIcons: DesktopIcon[] = modeLive.map((project) => ({
    id: project.projectId,
    title: project.title,
    caption: project.verified ? "Verified live" : "URL recorded",
    href: project.url,
    iconUrl: siteIconUrl(project.url),
    // Detail first: the project opens as its detail, and launching the hosted
    // site is an action there.
    onOpen: () => openProjects(project.projectId),
  }));
  // A window the new mode does not put on its desktop is closed, so no hidden
  // frame counts toward the limit.
  useEffect(() => {
    if (mode === null) return;
    // A hosted window opened from a project's detail belongs to the visitor,
    // not to the desktop, so any launchable project's window may stay.
    const offered = new Set(allLive.map((project) => project.windowId));
    const state = useObservatoryStore.getState();
    state.windows.forEach((item) => {
      if (isLiveWindowId(item.id) && !offered.has(item.id)) {
        state.closeWindow(item.id);
      }
    });
  }, [mode, allLive]);
  // Opens the hosted project from its detail. Only a verified deployment is
  // launchable; a touch screen gets a tab, as the palette command does.
  const launchLive = useCallback(
    (projectId: string) => {
      const project = allLive.find(
        (item) => item.projectId === projectId && item.verified,
      );
      if (!project) return;
      if (window.matchMedia?.("(any-pointer: coarse)").matches) {
        window.open(project.url, "_blank", "noopener,noreferrer");
      } else {
        openLive(project);
      }
    },
    [allLive, openLive],
  );
  const liveCommands = useMemo(
    () =>
      modeLive
        .filter((project) => project.verified)
        .map((project) => ({
          id: `live.open.${project.projectId}`,
          label: `Open live: ${project.title}`,
          description: "Open the hosted project in a window.",
          keywords: ["live", "demo", "hosted", "site", project.title],
          type: "NAV" as const,
          terminal: {
            name: "live",
            arguments: [project.projectId, project.title.toLowerCase()],
            usage: "live <project>",
            description: "open a hosted project",
          },
          // Shift+Enter in the palette: the site in its own browser tab.
          executeInNewWindow: () =>
            window.open(project.url, "_blank", "noopener,noreferrer"),
          execute: () => {
            // A touch screen opens a tab, as a tap on the icon does.
            if (window.matchMedia?.("(any-pointer: coarse)").matches) {
              window.open(project.url, "_blank", "noopener,noreferrer");
            } else {
              openLive(project);
            }
          },
        })),
    [modeLive, openLive],
  );
  useShellCommands(liveCommands);
  const openAppKey = windows
    .filter((window) => window.isOpen)
    .map((window) => window.id)
    .join(",");
  const appCommands = useMemo(
    () =>
      appRegistry.forMode(mode).flatMap((app) =>
        buildAppCommands(app, {
          mode,
          isOpen: openAppKey.split(",").includes(app.id),
          open: (intent) => launchApp({ appId: app.id, intent }),
        }),
      ),
    [mode, openAppKey, launchApp],
  );
  useShellCommands(appCommands);

  // From a project's detail into its investigation. The Engine Room belongs to
  // Engineer mode, so another mode switches there first (the project stays
  // selected); the Engine Room's own "Open project" returns to the detail.
  const inspectInEngineer = useCallback(
    (projectId: string) => {
      if (useObservatoryStore.getState().mode !== "engineer") {
        setMode("engineer");
      }
      launchApp({
        appId: "engine-room",
        intent: { target: { kind: "project", id: projectId } },
      });
    },
    [setMode, launchApp],
  );
  const origin = useMemo(() => {
    const app = projectOrigin ? appRegistry.get(projectOrigin) : undefined;
    const open = windows.some(
      (item) => item.id === projectOrigin && item.isOpen,
    );
    return app && open
      ? {
          // App-facing, so it uses the mode's own name for the app.
          label: appTitle(app, mode),
          onReturn: () => launchApp({ appId: app.id }),
        }
      : null;
  }, [projectOrigin, windows, launchApp, mode]);

  // Dashboard actions move focus into the window they open, and hand it back
  // to the same control once that window is closed.
  const dashboardOrigin = useRef<{
    windowId: string;
    control: HTMLElement;
    entered: boolean;
  } | null>(null);
  const fromDashboard = (windowId: string, open: () => void) => {
    const control = document.activeElement as HTMLElement;
    dashboardOrigin.current = { windowId, control, entered: false };
    open();
  };
  useEffect(() => {
    const origin = dashboardOrigin.current;
    if (!origin) return;
    const isOpen = windows.some(
      (item) => item.id === origin.windowId && item.isOpen,
    );
    if (isOpen && !origin.entered) {
      origin.entered = true;
      const target = document.querySelector<HTMLElement>(
        `[data-window="${origin.windowId}"]`,
      );
      if (target && !target.contains(document.activeElement)) {
        target.focus({ preventScroll: true });
      }
    } else if (!isOpen) {
      // Closed, or refused by the window limit (focus never left).
      dashboardOrigin.current = null;
      if (origin.entered && origin.control.isConnected) {
        origin.control.focus({ preventScroll: true });
      }
    }
  }, [windows]);

  // Direct navigation: one command to open the index, plus one per registry
  // project, so any project can be reached deterministically by its id.
  const projectCommands = useMemo(
    () => [
      {
        id: "projects.open",
        label: "Open Projects",
        description: "Browse every project in the portfolio.",
        keywords: ["projects", "index", "portfolio", "browse"],
        execute: showProjectsIndex,
      },
      ...getProjects().map((project) => ({
        id: `projects.open.${project.id}`,
        label: `Open project: ${projectLabel(project)}`,
        description: project.entryQuestion ?? project.summary,
        keywords: [
          "project",
          project.name,
          ...(project.engineeringIdentity ? [project.engineeringIdentity] : []),
        ],
        execute: () => openProjects(project.id),
      })),
    ],
    [openProjects, showProjectsIndex],
  );
  useShellCommands(projectCommands);

  const compactCommands = useMemo(
    () =>
      compactShell
        ? [
            {
              id: "compact.contact",
              label: "Contact",
              description: "Send Aryan a message.",
              keywords: ["email", "message", "reach out"],
              execute: () => openWithinLimit(CONTACT_WINDOW),
            },
            {
              id: "compact.resume",
              label: "Résumé PDF",
              description: "Open Aryan's résumé in a new tab.",
              keywords: ["resume", "cv", "download"],
              execute: () =>
                window.open("/resume.pdf", "_blank", "noopener,noreferrer"),
            },
          ]
        : [],
    [compactShell, openWithinLimit],
  );
  useShellCommands(compactCommands);

  // Into a project's investigations, for the Journey's chapters. Not a Palette
  // entry: the Palette already reaches the Engine Room, and the Journey is
  // where this one makes sense.
  const inspectCommands = useMemo(
    () =>
      getProjects()
        .filter((project) => investigationsFor(project.id).length > 0)
        .map((project) => ({
          id: `projects.inspect.${project.id}`,
          label: `Inspect ${projectLabel(project)} in the Engine Room`,
          description: "Switches to Engineer mode.",
          palette: false as const,
          execute: () => inspectInEngineer(project.id),
        })),
    [inspectInEngineer],
  );
  useShellCommands(inspectCommands);

  const command = useMemo(
    () => ({
      id: "shell.open-palette",
      label: "Open Command Palette",
      description: "Search registered Observatory actions.",
      keywords: ["command", "palette", "search"],
      // Opening the palette from inside itself would just close it again.
      palette: false as const,
      terminal: {
        name: "palette",
        aliases: ["cmd"],
        usage: "palette",
        description: "open the command palette",
      },
      execute: openPalette,
    }),
    [openPalette],
  );
  useShellCommand(command);

  const ownerCommand = useMemo(
    () => ({
      id: "shell.owner",
      label: "Owner Dashboard",
      description:
        "Open the private dashboard in this tab. GitHub sign-in required.",
      keywords: ["owner", "analytics", "inbox", "feedback"],
      terminal: {
        name: "owner",
        usage: "owner",
        description: "open the private owner dashboard",
      },
      execute: () => {
        window.location.assign("/owner");
      },
    }),
    [],
  );
  useShellCommand(ownerCommand);

  const chromePreference = useChromePreference();
  const canAutoHide = useCanAutoHide();
  const chromeCommand = useMemo(
    () => ({
      id: "shell.toggle-autohide",
      type: "LAY" as const,
      label:
        chromePreference === "autohide"
          ? "Always Show Status Bar and Dock"
          : "Auto-hide Status Bar and Dock",
      description: canAutoHide
        ? "Give windows the whole screen. Rest at the top or bottom edge to bring them back."
        : "Needs a mouse or trackpad and a wider screen.",
      keywords: [
        "auto-hide",
        "autohide",
        "hide",
        "dock",
        "status bar",
        "full screen",
        "fullscreen",
        "space",
        "pin",
      ],
      ...(canAutoHide ? {} : { unavailable: "disabled" as const }),
      execute: toggleChromePreference,
    }),
    [chromePreference, canAutoHide],
  );
  useShellCommand(chromeCommand);

  const replayModeBoot = useCallback(
    (entered: keyof typeof MODE_INTRO_KEYS) => {
      setMode(entered);
      setModeBootDone((current) => ({ ...current, [entered]: false }));
    },
    [setMode],
  );
  const introCommands = useMemo(
    () => [
      {
        id: "shell.replay-intro",
        label: "Replay Observatory intro",
        description: "Play the startup animation again.",
        keywords: ["intro", "boot", "animation", "greeting", "startup"],
        terminal: {
          name: "replay",
          arguments: ["intro"],
          usage: "replay <intro|entrance>",
          description: "play the intro, or this mode's entrance, again",
          modes: ["explorer", "engineer"] as const,
        },
        execute: () => setIntro("playing"),
      },
      {
        id: "shell.replay-recruiter-loader",
        label: "Replay Recruiter entrance",
        description: "Switch to Recruiter mode and show its entrance again.",
        keywords: ["intro", "boot", "entrance", "loader", "recruiter"],
        terminal: {
          name: "replay",
          arguments: ["entrance"],
          usage: "replay <intro|entrance>",
          description: "play the intro, or this mode's entrance, again",
          modes: ["recruiter"] as const,
        },
        execute: () => replayModeBoot("recruiter"),
      },
      {
        id: "shell.replay-explorer-boot",
        label: "Replay Explorer entrance",
        description: "Switch to Explorer mode and show its entrance again.",
        keywords: ["intro", "boot", "entrance", "explorer"],
        terminal: {
          name: "replay",
          arguments: ["entrance"],
          usage: "replay <intro|entrance>",
          description: "play the intro, or this mode's entrance, again",
          modes: ["explorer"] as const,
        },
        execute: () => replayModeBoot("explorer"),
      },
      {
        id: "shell.replay-engineer-boot",
        label: "Replay Engineer entrance",
        description: "Switch to Engineer mode and show its entrance again.",
        keywords: ["intro", "boot", "entrance", "engineer"],
        terminal: {
          name: "replay",
          arguments: ["entrance"],
          usage: "replay <intro|entrance>",
          description: "play the intro, or this mode's entrance, again",
          modes: ["engineer"] as const,
        },
        execute: () => replayModeBoot("engineer"),
      },
      {
        id: "shell.reset-intro-skip",
        label: "Reset intro skip",
        description: "Show every intro again on your next visit.",
        keywords: ["intro", "skip", "reset", "first visit"],
        terminal: {
          name: "reset-intro",
          usage: "reset-intro",
          description: "show every intro again on your next visit",
          modes: ["explorer", "engineer"] as const,
        },
        execute: () => {
          clearIntroSeen(INTRO_SEEN_KEY);
          for (const key of Object.values(MODE_INTRO_KEYS)) clearIntroSeen(key);
          addNotification({
            id: `intro-reset-${Date.now()}`,
            createdAt: Date.now(),
            message: "Every intro will play on your next visit.",
            severity: "info",
          });
        },
      },
    ],
    [addNotification, replayModeBoot],
  );
  useShellCommands(introCommands);

  const resetCommand = useMemo(
    () => ({
      id: "shell.reset-observatory",
      label: "Reset Observatory",
      description:
        "Forget your preferences and progress on this site and start again as a first-time visitor.",
      keywords: [
        "reset",
        "clear",
        "forget",
        "start over",
        "first visit",
        "preferences",
        "blank slate",
      ],
      // Only opens the confirmation. The reset itself is the visitor's
      // second, deliberate step.
      execute: () => setResetPending(true),
    }),
    [],
  );
  useShellCommand(resetCommand);

  const chromeReady = observatoryBootComplete && mode !== null;
  const showPanels = mode === "recruiter" && recruiterBootComplete;

  return (
    <main
      data-entry-mobile={compactEntry && mode === null ? true : undefined}
      style={
        compactShell
          ? ({
              "--window-top": "calc(3.5rem + env(safe-area-inset-top, 0px))",
              "--window-bottom":
                "calc(4.75rem + env(safe-area-inset-bottom, 0px))",
            } as React.CSSProperties)
          : undefined
      }
      className={`relative isolate overflow-x-clip bg-observatory-surface font-sans text-observatory-ink ${showPanels && !compactShell ? "h-dvh" : observatoryBootComplete ? "min-h-screen" : "observatory-boot-shell"}`}
    >
      {observatoryBootComplete && (
        <ChaosGate id="background">
          <EnvironmentBackground mode={mode} />
        </ChaosGate>
      )}
      {!compactShell && !(compactEntry && mode === null) ? (
        <StatusBar
          onTogglePalette={observatoryBootComplete ? togglePalette : undefined}
          onOpenProfile={
            observatoryBootComplete && appRegistry.get("profile")
              ? () => launchApp({ appId: "profile" })
              : undefined
          }
        />
      ) : null}

      {compactShell && mode ? (
        <CompactShellChrome
          mode={mode}
          apps={surfacedApps}
          project={requestedProjectId}
          onHome={compactHome}
          onProjects={showProjectsIndex}
          onThird={() =>
            mode === "recruiter"
              ? openWithinLimit(CONTACT_WINDOW)
              : launchApp({
                  appId: mode === "explorer" ? "journey" : "engine-room",
                })
          }
          onApp={(appId) => launchApp({ appId })}
          onContact={() => openWithinLimit(CONTACT_WINDOW)}
          onSearch={openPalette}
          onBack={compactBack}
          onClose={(id) => useObservatoryStore.getState().closeWindow(id)}
          onReset={() => setResetPending(true)}
        />
      ) : null}

      <div
        className={`relative ${showPanels && !compactShell ? "h-[calc(100dvh-2rem-var(--shell-bottom))] [@media(pointer:coarse)]:h-[calc(100dvh-2.5rem-var(--shell-bottom))] overflow-y-auto scroll-py-4" : observatoryBootComplete ? "min-h-[calc(100vh-2rem)]" : ""}`}
      >
        {intro === "checking" ? null : intro === "prompt" ? (
          <FullscreenPrompt onDone={startIntro} />
        ) : intro === "playing" ? (
          <ObservatoryBootSequence onComplete={completeObservatoryBoot} />
        ) : (
          <>
            <div
              ref={surfaceRef}
              data-shell-surface
              tabIndex={-1}
              className={`relative mx-auto flex items-center justify-center has-[[data-desktop-icons]]:items-start gap-4 p-4 outline-none sm:p-8 ${showPanels ? "min-h-full max-w-[96rem] lg:has-[[data-flagship]]:py-2" : "min-h-[calc(100vh-2rem)] max-w-7xl pb-[calc(var(--shell-bottom,5rem)+1rem)] sm:pb-[calc(var(--shell-bottom,5rem)+1rem)]"}`}
            >
              <motion.div
                className={
                  compactEntry && mode === null
                    ? "w-full min-w-0 flex-1 self-stretch flex flex-col"
                    : "w-full min-w-0 flex-1"
                }
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.18, ease: "easeOut" }}
              >
                {mode === null ? (
                  compactEntry ? (
                    <CompactEntry enter={enterCompactMode} />
                  ) : (
                    <ModeSelector />
                  )
                ) : mode === "recruiter" && !recruiterBootComplete ? (
                  <ModeBootSequence
                    mode="recruiter"
                    onComplete={completeRecruiterBoot}
                  />
                ) : mode === "explorer" && !modeBootDone.explorer ? (
                  <ModeBootSequence
                    mode="explorer"
                    onComplete={completeExplorerBoot}
                  />
                ) : mode === "engineer" && !modeBootDone.engineer ? (
                  <ModeBootSequence
                    mode="engineer"
                    onComplete={completeEngineerBoot}
                  />
                ) : (
                  <div className="space-y-4">
                    <nav
                      ref={publishNavEnd}
                      aria-label="Portfolio"
                      hidden={compactShell}
                      className={`flex flex-wrap gap-2 ${compactShell ? "hidden" : ""} ${mode === "recruiter" ? "justify-center" : "justify-end"}`}
                    >
                      <SocialLinks />
                      {process.env.NEXT_PUBLIC_INSIGHTS_ENABLED === "true" && (
                        <VisitorTools
                          compact={compactShell}
                          mode={mode}
                          project={requestedProjectId}
                          palette={paletteOpen}
                          paused={
                            resetPending || summaryOpen || Boolean(notice)
                          }
                          buttonClass={SHELL_BUTTON}
                        />
                      )}
                      <button
                        type="button"
                        className={SHELL_BUTTON}
                        onClick={showProjectsIndex}
                      >
                        Browse all projects
                      </button>
                    </nav>

                    {mode === "recruiter" ? (
                      <QuickAccessDesktop
                        compact={compactShell}
                        onOpenProfile={() =>
                          fromDashboard("profile", () =>
                            launchApp({ appId: "profile" }),
                          )
                        }
                        onViewProject={(projectId) =>
                          fromDashboard(PROJECTS_WINDOW.id, () =>
                            openProjects(projectId),
                          )
                        }
                        onBrowseProjects={() =>
                          fromDashboard(PROJECTS_WINDOW.id, showProjectsIndex)
                        }
                        onContact={() =>
                          fromDashboard(CONTACT_WINDOW.id, () =>
                            openWithinLimit(CONTACT_WINDOW),
                          )
                        }
                        desktop={
                          <DesktopIcons
                            label="Recruiter desktop"
                            hint="Featured projects. Click one to see its details."
                            accent="recruiter"
                            side="right"
                            icons={liveIcons}
                          />
                        }
                      />
                    ) : mode === "explorer" ? (
                      compactShell ? (
                        <CompactExplorer
                          value={discovery}
                          change={setDiscovery}
                          open={(id) =>
                            fromDashboard(PROJECTS_WINDOW.id, () =>
                              openProjects(id),
                            )
                          }
                          browse={() =>
                            fromDashboard(PROJECTS_WINDOW.id, showProjectsIndex)
                          }
                          last={lastStop}
                          journey={() =>
                            fromDashboard("journey", () =>
                              launchApp({ appId: "journey" }),
                            )
                          }
                        />
                      ) : (
                        <ExplorerDesktop icons={liveIcons} />
                      )
                    ) : (
                      <EngineerDesktop icons={liveIcons} />
                    )}
                  </div>
                )}
              </motion.div>
            </div>
          </>
        )}

        {observatoryBootComplete ? (
          <WindowManager windowId={PROJECTS_WINDOW.id}>
            <ProjectsApp
              discovery={
                compactShell && mode === "explorer"
                  ? { value: discovery, change: setDiscovery }
                  : undefined
              }
              projectId={requestedProjectId}
              onSelectProject={setRequestedProjectId}
              onShowIndex={() => setRequestedProjectId(null)}
              onLaunchLive={launchLive}
              onInspect={inspectInEngineer}
              origin={origin}
            />
          </WindowManager>
        ) : null}

        {observatoryBootComplete
          ? allLive.map((project) => (
              <WindowManager
                key={project.windowId}
                windowId={project.windowId}
                actions={<OpenInNewTab project={project} />}
                flush
              >
                <LiveProjectFrame project={project} />
              </WindowManager>
            ))
          : null}

        {observatoryBootComplete ? (
          <WindowManager windowId={CONTACT_WINDOW.id}>
            <RecruiterContactCard
              compact={compactShell}
              delivery={delivery}
              defaultOpen
            />
          </WindowManager>
        ) : null}

        {observatoryBootComplete
          ? mountedApps.map((app) => {
              const AppComponent = app.component;
              return (
                <WindowManager key={app.id} windowId={app.id}>
                  <AppComponent
                    mode={effectiveMode(mode)}
                    intent={appIntents[app.id] ?? null}
                    leaveFor={(destination) => handOff(app.id, destination)}
                    navigate={(intent) =>
                      setAppIntents((current) => ({
                        ...current,
                        [app.id]: intent,
                      }))
                    }
                  />
                </WindowManager>
              );
            })
          : null}
      </div>

      {observatoryBootComplete ? (
        <>
          <ChaosGate id="notifications">
            <Notifications />
          </ChaosGate>
          <ChaosPanel />
          <ChromeController />
          <ChaosGate id="dock">
            {!compactShell && showDock ? (
              <Dock
                projects={
                  mode === null
                    ? undefined
                    : {
                        windowId: PROJECTS_WINDOW.id,
                        onOpen: openProjectsFromDock,
                      }
                }
                apps={
                  mode === null
                    ? undefined
                    : surfacedApps.map((app) => ({
                        windowId: app.id,
                        // The dock's label is fixed on purpose ("Trash" in every
                        // mode); the mode's own name is its tooltip. Everything
                        // else app-facing uses appTitle(app, mode).
                        title: app.title,
                        onOpen: () => launchApp({ appId: app.id }),
                      }))
                }
                onOpenEngineRoom={() => launchApp({ appId: "engine-room" })}
                onOpenPalette={mode === null ? undefined : openPalette}
              />
            ) : null}
          </ChaosGate>
          {chromeReady && !compactShell ? (
            <StatusStrip
              mode={mode}
              startedAt={startedAt}
              onOpenTerminal={
                surfacedApps.some((app) => app.id === "terminal")
                  ? () => launchApp({ appId: "terminal" })
                  : undefined
              }
              onOpenAssistant={
                surfacedApps.some((app) => app.id === "assistant")
                  ? () => launchApp({ appId: "assistant" })
                  : undefined
              }
            />
          ) : null}
          {showSummary && (
            <SummaryCommand open={summaryOpen} onChange={setSummaryOpen} />
          )}
          {resetPending ? (
            <ResetObservatoryDialog
              onCancel={() => setResetPending(false)}
              onConfirm={() => {
                setResetPending(false);
                resetObservatory();
              }}
            />
          ) : null}
          {notice ? (
            <ModalOverlay title={notice.title} onClose={dismissNotice}>
              <p className="text-observatory-muted">{notice.message}</p>
              <button
                type="button"
                className="mt-4 min-h-10 rounded-lg border border-white/10 px-5 hover:bg-white/5"
                onClick={dismissNotice}
              >
                Got it
              </button>
            </ModalOverlay>
          ) : null}
          <ShellContextMenu mode={mode} onOpenPalette={openPalette} />
          {compactShell ? (
            <CommandPalette
              open={paletteOpen}
              onClose={() => setPaletteOpen(false)}
              onOpen={openPalette}
              startedAt={startedAt}
            />
          ) : (
            <ChaosGate id="palette">
              <CommandPalette
                open={paletteOpen}
                onClose={() => setPaletteOpen(false)}
                onOpen={openPalette}
                startedAt={startedAt}
              />
            </ChaosGate>
          )}
        </>
      ) : null}
    </main>
  );
}
