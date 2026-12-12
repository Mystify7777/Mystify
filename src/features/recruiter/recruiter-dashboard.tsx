"use client";

import React, { type ReactNode } from "react";
import { profileData } from "@/data/profile/data";
import { getProjects, getRegistryCounts } from "@/data/registry/store";
import { RecruiterCrossProjectSignal } from "@/features/recruiter/cross-project-signal";
import { getRecruiterCardModels } from "@/features/recruiter/flagship-content";
import {
  getRecruiterQuickSignals,
  RECRUITER_CREDENTIALS,
  RECRUITER_IDENTITY,
  RECRUITER_RESUME_PATH,
} from "@/features/recruiter/recruiter-content";

export interface RecruiterDashboardProps {
  /** Every action opens a shared app or window: the dashboard owns no views. */
  onOpenProfile?: () => void;
  onViewProject?: (projectId: string) => void;
  onBrowseProjects?: () => void;
  onContact?: () => void;
}

const FOCUS =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-observatory-amber";
const ACTION = `flex w-full items-center justify-between gap-2 rounded-md border border-observatory-amber/40 px-3 py-2 font-mono text-xs uppercase tracking-[0.12em] text-observatory-amber transition duration-observatory ease-observatory hover:bg-observatory-amber/10 [@media(pointer:coarse)]:min-h-11 ${FOCUS}`;

/**
 * Quick access panels: tight corners, a faint top highlight and a cast shadow.
 * From lg up the two outer panels tilt toward the centre one, like the
 * wireframe's shallow arc. The tilt is decoration only: hover and keyboard
 * focus straighten and lift a panel (and brighten its edge), and under
 * reduced motion the panels keep their pose but nothing animates. Below lg
 * the panels are flat and stacked.
 */
const MODULE_SHAPE =
  "relative flex flex-col rounded-[10px] border bg-gradient-to-b from-observatory-panel to-observatory-panel/90 p-5 transition duration-observatory ease-observatory hover:border-observatory-amber/60 focus-within:border-observatory-amber/60 motion-reduce:transition-none [@media(max-height:800px)]:py-3 lg:will-change-transform";
const MODULE_DEPTH = {
  profile:
    "border-observatory-amber/30 shadow-[inset_0_1px_0_rgba(255,255,255,0.06),0_14px_36px_rgba(0,0,0,0.4)] lg:[transform:rotateY(7deg)] lg:motion-safe:hover:[transform:rotateY(0deg)_translateZ(18px)] lg:motion-safe:focus-within:[transform:rotateY(0deg)_translateZ(18px)] lg:z-10 lg:-mr-2 lg:shadow-[inset_0_1px_0_rgba(255,255,255,0.06),-14px_18px_40px_rgba(0,0,0,0.45)]",
  projects:
    "border-observatory-amber/55 shadow-[inset_0_1px_0_rgba(255,255,255,0.08),0_0_36px_rgba(201,146,74,0.14),0_14px_36px_rgba(0,0,0,0.4)] lg:z-20 lg:motion-safe:hover:[transform:translateZ(18px)] lg:motion-safe:focus-within:[transform:translateZ(18px)]",
  contact:
    "border-observatory-amber/30 shadow-[inset_0_1px_0_rgba(255,255,255,0.06),0_14px_36px_rgba(0,0,0,0.4)] lg:[transform:rotateY(-7deg)] lg:motion-safe:hover:[transform:rotateY(0deg)_translateZ(18px)] lg:motion-safe:focus-within:[transform:rotateY(0deg)_translateZ(18px)] lg:z-10 lg:-ml-2 lg:shadow-[inset_0_1px_0_rgba(255,255,255,0.06),14px_18px_40px_rgba(0,0,0,0.45)]",
} as const;

const ICON_PATHS = {
  profile: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7 8a7 7 0 0 1 14 0",
  projects: "m12 3 9 5-9 5-9-5 9-5Zm-9 10 9 5 9-5",
  contact: "M3 6h18v12H3V6Zm0 1 9 7 9-7",
};

function Module({
  id,
  title,
  summary,
  children,
  actions,
}: {
  id: keyof typeof ICON_PATHS;
  title: string;
  summary: string;
  children: ReactNode;
  actions: ReactNode;
}) {
  const headingId = `recruiter-module-${id}`;

  return (
    <section
      aria-labelledby={headingId}
      data-module={id}
      className={`${MODULE_SHAPE} ${MODULE_DEPTH[id]}`}
    >
      <div
        aria-hidden="true"
        className="mx-auto flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-observatory-amber/40 text-observatory-amber [@media(max-height:760px)]:hidden"
      >
        <svg
          viewBox="0 0 24 24"
          className="h-5 w-5"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinejoin="round"
        >
          <path d={ICON_PATHS[id]} />
        </svg>
      </div>
      <h2
        id={headingId}
        className="mt-3 text-center text-sm font-medium uppercase tracking-[0.14em] text-observatory-amber"
      >
        {title}
      </h2>
      <p className="mt-2 text-center text-xs leading-5 text-observatory-muted">
        {summary}
      </p>
      <div className="mt-3 flex-1 border-t border-white/10 pt-3">
        {children}
      </div>
      <div className="mt-4 space-y-2 [@media(max-height:800px)]:mt-3">
        {actions}
      </div>
    </section>
  );
}

const Arrow = () => <span aria-hidden="true">→</span>;

/** The Recruiter mode surface: orient the reviewer, then offer three routes. */
export function RecruiterDashboard({
  onOpenProfile,
  onViewProject,
  onBrowseProjects,
  onContact,
}: RecruiterDashboardProps) {
  const featured = getRecruiterCardModels(getProjects());
  return (
    <div className="mx-auto w-full max-w-5xl">
      <header className="text-center">
        <h1 className="font-medium uppercase">
          <span className="block text-sm tracking-[0.2em] text-observatory-amber">
            Welcome to
          </span>{" "}
          <span className="mt-1 block text-3xl tracking-wide sm:text-4xl">
            <span className="text-observatory-amber">Recruiter</span> Mode
          </span>
        </h1>
        <p className="mt-2 text-sm text-observatory-muted">
          Optimized for rapid evaluation and guided exploration.
        </p>
      </header>

      <p className="mt-5 flex items-center gap-3 font-mono text-[11px] uppercase tracking-[0.2em] text-observatory-amber [@media(max-height:760px)]:mt-3">
        <span aria-hidden="true" className="h-px flex-1 bg-white/10" />
        Quick access panel
        <span aria-hidden="true" className="h-px flex-1 bg-white/10" />
      </p>

      <div className="mt-4 grid gap-4 md:grid-cols-3 lg:gap-5 lg:[perspective:1400px] [@media(max-height:760px)]:mt-3">
        <Module
          id="profile"
          title="Profile Overview"
          summary="Who I am, and how I approach engineering."
          actions={
            <button type="button" className={ACTION} onClick={onOpenProfile}>
              Open profile <Arrow />
            </button>
          }
        >
          <p className="text-sm font-medium text-observatory-ink">
            {profileData.name} · {RECRUITER_IDENTITY.role}
          </p>
          {RECRUITER_CREDENTIALS.map((credential) => (
            <p
              key={credential.label}
              className="mt-1 text-xs leading-5 text-observatory-muted"
            >
              {credential.value}
            </p>
          ))}
          <ul className="mt-2 list-inside list-disc text-xs leading-5 text-observatory-ink">
            <li>Engineering principles</li>
            <li>Current direction</li>
            <li>Contributions and recognition</li>
          </ul>
        </Module>

        <Module
          id="projects"
          title="Featured Projects"
          summary="The work to look at first."
          actions={
            <button type="button" className={ACTION} onClick={onBrowseProjects}>
              Explore projects <Arrow />
            </button>
          }
        >
          <ul className="space-y-1">
            {featured.map((project) => (
              <li key={project.projectId}>
                <button
                  type="button"
                  data-flagship={project.projectId}
                  aria-label={`View Project: ${project.name}`}
                  onClick={() => onViewProject?.(project.projectId)}
                  className={`block w-full rounded-lg px-2 py-1 text-left transition duration-observatory hover:bg-white/5 [@media(pointer:coarse)]:min-h-11 ${FOCUS}`}
                >
                  <span className="block text-sm leading-5 text-observatory-ink">
                    {project.name}
                  </span>
                  <span className="block text-[11px] leading-4 text-observatory-muted">
                    {project.engineeringIdentity}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </Module>

        <Module
          id="contact"
          title="Resume & Contact"
          summary="Read the resume or get in touch about opportunities."
          actions={
            <>
              <a
                href={RECRUITER_RESUME_PATH}
                target="_blank"
                rel="noopener noreferrer"
                className={ACTION}
              >
                View resume <Arrow />
              </a>
              <button type="button" className={ACTION} onClick={onContact}>
                Start conversation <Arrow />
              </button>
            </>
          }
        >
          <a
            href={RECRUITER_RESUME_PATH}
            download
            className={`inline-block rounded text-xs text-observatory-ink underline underline-offset-4 [@media(pointer:coarse)]:py-2 ${FOCUS}`}
          >
            Download Resume
          </a>
          <p className="mt-2 text-xs leading-5 text-observatory-muted">
            Contact form, LinkedIn and GitHub are one step away.
          </p>
        </Module>
      </div>

      <dl
        aria-label="Registry quick signals"
        className="mt-4 flex flex-wrap justify-center gap-x-5 gap-y-1 font-mono text-[11px] uppercase text-observatory-muted"
      >
        {getRecruiterQuickSignals(getRegistryCounts()).map((signal) => (
          <div key={signal.label} className="flex gap-1.5">
            <dt>{signal.label}</dt>
            <dd className="text-observatory-ink">{signal.value}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-4">
        <RecruiterCrossProjectSignal />
      </div>
    </div>
  );
}
