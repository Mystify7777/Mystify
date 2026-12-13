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
 * Quick access panels: frosted glass over the observatory backdrop (a faint
 * white wash, a blur, a bright top edge, a cast shadow). From lg up the two
 * outer panels tilt toward the centre one and the centre panel is
 * set back a little, so the three read as a shallow arc with depth. The pose
 * is decoration only: hover and keyboard focus straighten and lift a panel
 * (and brighten its edge); under reduced motion the pose stays but nothing
 * animates. Below lg the panels are flat and stacked.
 */
const MODULE_SHAPE =
  "relative flex flex-col rounded-2xl border border-white/15 bg-gradient-to-b from-white/[0.09] to-white/[0.03] p-6 backdrop-blur-xl [@media(max-height:800px)]:px-5 transition duration-observatory ease-observatory hover:border-observatory-amber/60 focus-within:border-observatory-amber/60 motion-reduce:transition-none [@media(max-height:800px)]:py-4 lg:will-change-transform";
const GLASS_EDGE =
  "shadow-[inset_0_1px_0_rgba(255,255,255,0.18),inset_0_0_32px_rgba(255,255,255,0.03),0_18px_44px_rgba(0,0,0,0.45)]";
// Tilt is 15deg, the centre panel sits back at scale 0.93, hover lifts 18px.
// Written out in full: Tailwind only generates classes it can read in source.
const MODULE_DEPTH = {
  profile: `${GLASS_EDGE} lg:z-10 lg:-mr-0 lg:[transform:rotateY(47deg)] lg:motion-safe:hover:[transform:rotateY(0deg)_translateZ(18px)] lg:motion-safe:focus-within:[transform:rotateY(0deg)_translateZ(18px)]`,
  projects: `${GLASS_EDGE} border-observatory-amber/45 shadow-[inset_0_1px_0_rgba(255,255,255,0.2),0_0_36px_rgba(201,146,74,0.16),0_18px_44px_rgba(0,0,0,0.45)] lg:z-20 lg:[transform:translateZ(-90px)_scale(0.93)] lg:motion-safe:hover:[transform:scale(1)_translateZ(18px)] lg:motion-safe:focus-within:[transform:scale(1)_translateZ(18px)]`,
  contact: `${GLASS_EDGE} lg:z-10 lg:-ml-0 lg:[transform:rotateY(-47deg)] lg:motion-safe:hover:[transform:rotateY(0deg)_translateZ(18px)] lg:motion-safe:focus-within:[transform:rotateY(0deg)_translateZ(18px)]`,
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
        className="mt-4 text-center text-sm font-medium uppercase tracking-[0.14em] text-observatory-amber [@media(max-height:800px)]:mt-2"
      >
        {title}
      </h2>
      <p className="mt-3 text-center text-sm leading-6 text-observatory-ink/80 [@media(max-height:800px)]:mt-2 [@media(max-height:800px)]:text-[13px] [@media(max-height:800px)]:leading-5">
        {summary}
      </p>
      <div className="mt-4 flex-1 border-t border-white/10 pt-4 [@media(max-height:800px)]:mt-3 [@media(max-height:800px)]:pt-3">
        {children}
      </div>
      <div className="mt-5 space-y-2 [@media(max-height:800px)]:mt-3">
        {actions}
      </div>
    </section>
  );
}

/** A short, airy list: amber markers, room to breathe. */
function Points({ children }: { children: ReactNode }) {
  return (
    <ul className="mt-3 space-y-1.5 text-sm leading-5 text-observatory-ink [@media(max-height:800px)]:mt-2 [@media(max-height:800px)]:space-y-1 [@media(max-height:800px)]:text-[13px] [&>li]:flex [&>li]:gap-2 [&>li]:before:mt-[0.45rem] [&>li]:before:h-1.5 [&>li]:before:w-1.5 [&>li]:before:shrink-0 [&>li]:before:rotate-45 [&>li]:before:bg-observatory-amber/70 [&>li]:before:content-['']">
      {children}
    </ul>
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

      <div className="relative mt-4 [@media(max-height:760px)]:mt-3">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-[8%] -inset-y-4 bg-[radial-gradient(ellipse_at_30%_40%,rgba(201,146,74,0.22),transparent_55%),radial-gradient(ellipse_at_75%_60%,rgba(90,120,200,0.16),transparent_55%)] blur-2xl"
        />
        <div className="relative grid gap-4 md:grid-cols-3 lg:gap-1 lg:[perspective:1400px]">
          <Module
            id="profile"
            title="Profile Overview"
            summary="Get to know me: who I am, how I think and how I build."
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
                className="mt-0.5 text-xs leading-5 text-observatory-muted"
              >
                {credential.value}
              </p>
            ))}
            <Points>
              <li>How I work</li>
              <li>What I am working on now</li>
              <li>Open source and recognition</li>
            </Points>
          </Module>

          <Module
            id="projects"
            title="Featured Projects"
            summary="The work worth seeing first. Open any project to see what it is."
            actions={
              <button
                type="button"
                className={ACTION}
                onClick={onBrowseProjects}
              >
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
            summary="Read my resume, or say hello if you have an opportunity in mind."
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
              className={`inline-block rounded text-sm text-observatory-ink underline underline-offset-4 [@media(pointer:coarse)]:py-2 ${FOCUS}`}
            >
              Download Resume
            </a>
            <Points>
              <li>A short contact form</li>
              <li>LinkedIn and GitHub</li>
            </Points>
          </Module>
        </div>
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
