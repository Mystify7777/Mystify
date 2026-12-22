"use client";

import { useEffect, useRef, useState } from "react";
import type { KeyboardEvent, SVGProps } from "react";
import {
  AUTO_ENTER_SECONDS,
  GATEWAY_ORDER,
  getNextGatewayMode,
  MODE_GATEWAY_CONTENT,
} from "@/components/modes/mode-gateway";
import {
  useObservatoryStore,
  type ObservatoryMode,
} from "@/state/use-observatory-store";

function ModeIllustration({
  mode,
  className,
}: {
  mode: ObservatoryMode;
  className?: string;
}) {
  const common = {
    className,
    viewBox: "0 0 120 120",
    fill: "none",
    xmlns: "http://www.w3.org/2000/svg",
    "aria-hidden": true,
  } satisfies SVGProps<SVGSVGElement>;

  if (mode === "recruiter") {
    return (
      <svg {...common}>
        <rect
          x="25"
          y="20"
          width="52"
          height="68"
          rx="5"
          stroke="currentColor"
          strokeWidth="2.5"
        />
        <rect
          x="34"
          y="28"
          width="34"
          height="4"
          rx="2"
          fill="currentColor"
          opacity="0.85"
        />
        <rect
          x="34"
          y="38"
          width="26"
          height="3"
          rx="1.5"
          fill="currentColor"
          opacity="0.55"
        />
        <rect
          x="34"
          y="46"
          width="30"
          height="3"
          rx="1.5"
          fill="currentColor"
          opacity="0.55"
        />
        <rect
          x="34"
          y="54"
          width="20"
          height="3"
          rx="1.5"
          fill="currentColor"
          opacity="0.55"
        />
        <rect
          x="57"
          y="47"
          width="34"
          height="34"
          rx="5"
          fill="var(--observatory-surface)"
          stroke="currentColor"
          strokeWidth="2.5"
        />
        <path
          d="M64 70V62M71 70V57M78 70V52M85 70V47"
          stroke="currentColor"
          strokeWidth="4"
          strokeLinecap="round"
        />
        <circle
          cx="84"
          cy="82"
          r="12"
          fill="var(--observatory-surface)"
          stroke="currentColor"
          strokeWidth="2.5"
        />
        <path
          d="m78 82 4 4 7-8"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M18 31V21M18 21H28M92 99h10M102 99V89"
          stroke="currentColor"
          strokeWidth="1.5"
          opacity="0.7"
        />
      </svg>
    );
  }

  if (mode === "explorer") {
    return (
      <svg {...common}>
        <circle
          cx="60"
          cy="60"
          r="37"
          stroke="currentColor"
          strokeWidth="1.5"
          opacity="0.45"
        />
        <circle
          cx="60"
          cy="60"
          r="25"
          stroke="currentColor"
          strokeWidth="1.5"
          opacity="0.7"
        />
        <circle cx="60" cy="60" r="12" stroke="currentColor" strokeWidth="2" />
        <path
          d="M73 47 65 65 47 73 55 55Z"
          fill="currentColor"
          fillOpacity="0.18"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
        <circle cx="60" cy="23" r="4" fill="currentColor" />
        <circle cx="97" cy="60" r="4" fill="currentColor" />
        <circle cx="60" cy="97" r="4" fill="currentColor" />
        <circle cx="23" cy="60" r="4" fill="currentColor" />
        <path
          d="M60 18V10M102 60h8M60 102v8M18 60h-8"
          stroke="currentColor"
          strokeWidth="1.5"
          opacity="0.5"
        />
      </svg>
    );
  }

  return (
    <svg {...common}>
      <path
        d="m60 18 30 15-30 15-30-15 30-15Z"
        fill="currentColor"
        fillOpacity="0.16"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <path
        d="m30 49 30 15 30-15M30 66l30 15 30-15M30 33v16M90 33v16M30 66v15M90 66v15"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <path
        d="M50 33 46 38l5 5M70 33l4 5-5 5M53 44l14-11"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

const ACCENT: Record<ObservatoryMode, string> = {
  recruiter: "var(--observatory-amber)",
  explorer: "var(--observatory-violet)",
  engineer: "var(--observatory-cyan)",
};

const tint = (accent: string, percent: number) =>
  `color-mix(in srgb, ${accent} ${percent}%, transparent)`;

function ModeCard({
  mode,
  selected,
  onSelect,
  index,
  buttonRef,
  onKeyDown,
}: {
  mode: ObservatoryMode;
  selected: boolean;
  onSelect: (mode: ObservatoryMode) => void;
  index: number;
  buttonRef: (element: HTMLButtonElement | null) => void;
  onKeyDown: (event: KeyboardEvent<HTMLButtonElement>) => void;
}) {
  const content = MODE_GATEWAY_CONTENT[mode];
  const accent = ACCENT[mode];
  const recommended = mode === "recruiter";

  return (
    <button
      ref={buttonRef}
      type="button"
      role="radio"
      aria-checked={selected}
      tabIndex={selected ? 0 : -1}
      onClick={() => onSelect(mode)}
      onKeyDown={onKeyDown}
      data-mode={mode}
      data-selected={selected}
      className={`group relative rounded-observatory border bg-gradient-to-b from-white/[0.04] to-transparent p-3 text-left transition duration-observatory motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-observatory-surface lg:p-6 ${
        recommended ? "lg:min-h-[19rem]" : "lg:min-h-[16.5rem] lg:self-end"
      } ${selected ? "bg-observatory-panel" : "bg-observatory-panel/60 hover:bg-observatory-panel/80"}`}
      style={{
        borderColor: selected ? accent : tint(accent, 32),
        boxShadow: selected
          ? `0 0 0 1px ${accent}, 0 0 32px ${tint(accent, 22)}, inset 0 0 36px ${tint(accent, 8)}`
          : undefined,
        // The ring is the accent, so a focused card is still recognisably its own.
        ["--tw-ring-color" as string]: accent,
      }}
    >
      <span className="grid grid-cols-[3.5rem_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 lg:flex lg:h-full lg:flex-col lg:items-center lg:gap-0 lg:text-center">
        <span
          className={`row-span-2 flex h-14 w-14 items-center justify-center transition duration-observatory motion-reduce:transition-none lg:mt-4 lg:h-28 lg:w-full ${
            selected ? "" : "opacity-75 group-hover:opacity-100"
          }`}
          style={{ color: accent }}
        >
          <ModeIllustration
            mode={mode}
            className="h-full w-full max-w-14 lg:max-w-28"
          />
        </span>

        <span className="flex min-w-0 flex-wrap items-center gap-2 lg:mt-5 lg:justify-center">
          <span
            className="font-mono text-xs font-semibold uppercase tracking-[0.16em] lg:text-sm lg:tracking-[0.22em]"
            style={{ color: selected ? accent : "var(--observatory-ink)" }}
          >
            {content.title}
            <span className="hidden lg:inline"> mode</span>
          </span>
          {recommended ? (
            <span
              className="rounded-full border px-2 py-0.5 font-mono text-[9px] uppercase tracking-[0.14em] lg:absolute lg:right-3 lg:top-3"
              style={{ borderColor: tint(accent, 70), color: accent }}
            >
              Recommended
            </span>
          ) : null}
        </span>

        <span className="col-start-2 block text-sm leading-5 text-observatory-muted lg:mx-auto lg:mt-2 lg:max-w-[16rem] lg:leading-6">
          {content.description}
        </span>

        <span
          className="col-start-3 row-span-2 row-start-1 flex items-center gap-2 justify-self-end font-mono text-[10px] uppercase tracking-[0.14em] lg:mt-auto lg:pt-5"
          style={{ color: selected ? accent : "var(--observatory-muted)" }}
        >
          <span className="hidden lg:inline">
            {selected ? "Selected" : "Select"}
          </span>
          <span
            aria-hidden="true"
            className="h-3 w-3 rounded-full border"
            style={{
              borderColor: selected ? accent : "rgba(138,147,158,0.7)",
              backgroundColor: selected ? accent : "transparent",
              boxShadow: selected ? `0 0 12px ${accent}` : undefined,
            }}
          />
        </span>
      </span>
      <span className="sr-only">
        {index + 1} of {GATEWAY_ORDER.length}
      </span>
    </button>
  );
}

export function ModeSelector() {
  const setMode = useObservatoryStore((state) => state.setMode);
  const [selectedMode, setSelectedMode] =
    useState<ObservatoryMode>("recruiter");
  const buttonRefs = useRef<Array<HTMLButtonElement | null>>([]);
  // Counts down to entering Recruiter; null once the visitor has taken over.
  const [secondsLeft, setSecondsLeft] = useState<number | null>(
    AUTO_ENTER_SECONDS,
  );
  const [cancelled, setCancelled] = useState(false);
  // The countdown row's height, kept once the visitor takes over (see below).
  const countdownRef = useRef<HTMLDivElement>(null);
  const [reservedHeight, setReservedHeight] = useState(0);

  useEffect(() => {
    if (secondsLeft === null) return;
    if (secondsLeft <= 0) {
      setMode("recruiter");
      return;
    }
    const timer = window.setTimeout(
      () =>
        setSecondsLeft((current) => (current === null ? null : current - 1)),
      1000,
    );
    return () => window.clearTimeout(timer);
  }, [secondsLeft, setMode]);

  // Any click, tap or key press means the visitor is choosing for themselves.
  const counting = secondsLeft !== null;
  useEffect(() => {
    if (!counting) return;
    const takeOver = () => {
      // The row sits below the Enter button, so removing it shortens the page
      // and, at the end of a scroll, moves the button before the pointer is
      // released: the tap lands beside it. Keep its height instead, measured
      // now, so cancelling never changes the layout.
      setReservedHeight(
        countdownRef.current?.getBoundingClientRect().height ?? 0,
      );
      setSecondsLeft(null);
      setCancelled(true);
    };
    window.addEventListener("pointerdown", takeOver, true);
    window.addEventListener("keydown", takeOver, true);
    return () => {
      window.removeEventListener("pointerdown", takeOver, true);
      window.removeEventListener("keydown", takeOver, true);
    };
  }, [counting]);

  const selectedContent = MODE_GATEWAY_CONTENT[selectedMode];
  const accent = ACCENT[selectedMode];
  const selectedIndex = GATEWAY_ORDER.indexOf(selectedMode);

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (
      event.key !== "ArrowRight" &&
      event.key !== "ArrowDown" &&
      event.key !== "ArrowLeft" &&
      event.key !== "ArrowUp"
    ) {
      return;
    }

    event.preventDefault();
    const isForward = event.key === "ArrowRight" || event.key === "ArrowDown";
    const nextMode = getNextGatewayMode(selectedMode, isForward ? 1 : -1);
    setSelectedMode(nextMode);
    buttonRefs.current[GATEWAY_ORDER.indexOf(nextMode)]?.focus();
  };

  return (
    // Bottom padding keeps the action clear of the dock pill on small screens.
    // The shell's surface already reserves that clearance, so on a short screen
    // adding it again here only stacks empty space under the panel, and the
    // page then ends with the action scrolled up beneath the sticky header.
    <section
      aria-labelledby="mode-selector-heading"
      className="relative mx-auto w-full max-w-6xl pb-32 sm:pb-36 [@media(max-height:30rem)]:pb-4 sm:[@media(max-height:30rem)]:pb-4"
    >
      <header className="relative mx-auto max-w-3xl text-center">
        <p className="font-mono text-[10px] uppercase tracking-[0.32em] text-observatory-muted">
          Gateway / Select Lens
        </p>
        <h1
          id="mode-selector-heading"
          className="mt-4 text-4xl font-medium tracking-tight text-observatory-ink sm:text-5xl lg:text-6xl"
        >
          Choose your{" "}
          <span className="text-observatory-amber">perspective.</span>
        </h1>
        <p className="mx-auto mt-4 max-w-2xl text-sm leading-6 text-observatory-muted sm:text-base">
          Different visitors seek different depths.
        </p>
      </header>

      <div
        role="radiogroup"
        aria-label="Observatory perspectives"
        className="relative mt-10 grid gap-3 lg:mt-14 lg:grid-cols-[1fr_1.12fr_1fr] lg:gap-5"
      >
        {GATEWAY_ORDER.map((mode, index) => (
          <ModeCard
            key={mode}
            mode={mode}
            selected={selectedMode === mode}
            onSelect={setSelectedMode}
            index={index}
            buttonRef={(element) => {
              buttonRefs.current[index] = element;
            }}
            onKeyDown={handleKeyDown}
          />
        ))}
      </div>

      <section
        aria-labelledby="selected-perspective-heading"
        data-mode={selectedMode}
        className="relative mt-6 rounded-observatory border bg-observatory-panel/90 shadow-[0_12px_50px_rgba(0,0,0,0.28)] transition-colors duration-observatory motion-reduce:transition-none lg:mt-7"
        style={{ borderColor: tint(accent, 55) }}
      >
        {/* Points at the selected card, so the panel reads as its continuation. */}
        <span
          aria-hidden="true"
          data-connector
          className="absolute -top-[7px] hidden h-3.5 w-3.5 -translate-x-1/2 rotate-45 border-l border-t bg-observatory-panel transition-[left] duration-observatory motion-reduce:transition-none lg:block"
          style={{
            left: `${((selectedIndex * 2 + 1) / (GATEWAY_ORDER.length * 2)) * 100}%`,
            borderColor: tint(accent, 55),
          }}
        />
        <div className="flex flex-col gap-5 p-5 sm:flex-row sm:items-center sm:justify-between sm:gap-8 sm:p-6 lg:px-8 lg:py-7">
          <div className="min-w-0">
            <p
              id="selected-perspective-heading"
              className="font-mono text-[10px] uppercase tracking-[0.24em]"
              style={{ color: accent }}
            >
              {selectedContent.contextLabel}
            </p>
            <p className="mt-2 max-w-2xl text-base leading-7 text-observatory-ink sm:text-lg">
              {selectedContent.contextDescription}
            </p>
            <p className="mt-2 text-xs text-observatory-muted">
              You can switch perspective any time from the status bar.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setMode(selectedMode)}
            className="min-h-12 w-full shrink-0 scroll-mb-[calc(var(--shell-bottom,5rem)+0.5rem)] scroll-mt-14 rounded-xl border px-6 py-3 font-mono text-xs font-semibold uppercase tracking-[0.16em] text-observatory-surface transition duration-observatory hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-observatory-panel motion-reduce:transition-none motion-reduce:hover:translate-y-0 sm:w-auto sm:min-w-52"
            style={{ borderColor: accent, backgroundColor: accent }}
          >
            Enter {selectedContent.title}
            <span aria-hidden="true" className="ml-3 text-base">
              →
            </span>
          </button>
        </div>

        {secondsLeft !== null ? (
          <div
            ref={countdownRef}
            data-countdown
            className="relative border-t px-5 py-3 sm:px-6 lg:px-8"
            style={{ borderColor: tint(accent, 30) }}
          >
            <p
              aria-hidden="true"
              className="font-mono text-[11px] uppercase tracking-[0.14em] text-observatory-muted"
            >
              Entering Recruiter mode in{" "}
              <span className="tabular-nums" style={{ color: accent }}>
                {secondsLeft}
              </span>
              s · click or press any key to choose for yourself
            </p>
            <span
              aria-hidden="true"
              className="absolute bottom-0 left-0 h-[2px] w-full origin-left transition-transform duration-[1000ms] ease-linear motion-reduce:transition-none"
              style={{
                backgroundColor: accent,
                transform: `scaleX(${secondsLeft / AUTO_ENTER_SECONDS})`,
              }}
            />
          </div>
        ) : reservedHeight > 0 ? (
          <div
            aria-hidden="true"
            data-countdown-space
            className="flex items-center border-t px-5 font-mono text-[11px] uppercase tracking-[0.14em] text-observatory-muted sm:px-6 lg:px-8"
            style={{ height: reservedHeight, borderColor: tint(accent, 30) }}
          >
            Automatic entry off
          </div>
        ) : null}
        <p className="sr-only" role="status">
          {cancelled
            ? "Automatic entry cancelled. Choose a perspective when you are ready."
            : `Recruiter mode will start automatically in ${AUTO_ENTER_SECONDS} seconds unless you choose a perspective.`}
        </p>
      </section>
    </section>
  );
}
