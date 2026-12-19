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
const ACTION = `flex w-full items-center justify-between gap-2 rounded-lg border border-[#c9924a]/70 bg-[#0e0b07] px-4 py-2.5 font-mono text-xs font-medium uppercase tracking-[0.14em] text-[#ecc27c] shadow-[inset_0_0_16px_rgba(201,146,74,0.14)] transition duration-observatory ease-observatory hover:border-[#ecc27c] hover:bg-[#1a130a] hover:text-[#f6d9a3] hover:shadow-[inset_0_0_18px_rgba(201,146,74,0.28),0_0_18px_rgba(201,146,74,0.25)] [@media(pointer:coarse)]:min-h-11 ${FOCUS}`;

/**
 * Quick access panels: a deep, warm-black surface with a soft gloss at the
 * top, edged by a one-pixel gold line that is brightest at the top-left and
 * fades toward the far corner (a gradient ring drawn by `before:`, masked to
 * the border only). A faint gold glow sits around it. Matte rather than
 * frosted: the backdrop only shows through a little. From lg up the outer
 * panels tilt toward the centre one and the centre panel sits back a touch;
 * hover and keyboard focus straighten and lift a panel and brighten its edge.
 * Under reduced motion the pose stays but nothing animates. Below lg the
 * panels are flat and stacked.
 */
const MODULE_SHAPE =
  // The gold hairline is a gradient painted behind a solid surface that stops
  // at the padding box, so only the 1px border shows it.
  "relative flex flex-col rounded-[20px] border border-transparent [background:linear-gradient(180deg,#1b1610_0%,#0d0b08_45%,#090807_100%)_padding-box,linear-gradient(135deg,rgba(255,255,255,0.95),rgba(226,214,190,0.5)_14%,rgba(201,146,74,0.3)_38%,rgba(201,146,74,0.14)_62%,rgba(201,146,74,0.6))_border-box] p-6 transition duration-observatory ease-observatory motion-reduce:transition-none [@media(max-height:800px)]:px-5 [@media(max-height:800px)]:py-4 lg:will-change-transform " +
  // the soft gloss along the top
  "after:pointer-events-none after:absolute after:inset-x-0 after:top-0 after:h-1/3 after:rounded-t-[19px] after:bg-gradient-to-b after:from-white/[0.06] after:to-transparent after:content-['']";
const GLASS_EDGE =
  "shadow-[0_0_30px_rgba(201,146,74,0.09),0_22px_48px_rgba(0,0,0,0.55)] hover:shadow-[0_0_38px_rgba(201,146,74,0.22),0_22px_48px_rgba(0,0,0,0.55)] focus-within:shadow-[0_0_38px_rgba(201,146,74,0.22),0_22px_48px_rgba(0,0,0,0.55)]";
// The outer panels pivot on their inner edge (origin-right / origin-left), so
// that edge stays flush against the centre panel and no gap opens as they
// tilt. The centre panel sits slightly back. Hover and focus straighten and
// lift a panel. Written out in full: Tailwind only generates classes it can
// read in source.
const MODULE_DEPTH = {
  profile: `${GLASS_EDGE} lg:z-10 lg:origin-right lg:[transform:rotateY(36deg)] lg:motion-safe:hover:[transform:rotateY(0deg)_translateZ(18px)] lg:motion-safe:focus-within:[transform:rotateY(0deg)_translateZ(18px)]`,
  projects: `${GLASS_EDGE} shadow-[0_0_42px_rgba(201,146,74,0.2),0_22px_48px_rgba(0,0,0,0.55)] lg:z-20 lg:[transform:translateZ(-40px)_scale(0.98)] lg:motion-safe:hover:[transform:scale(1)_translateZ(18px)] lg:motion-safe:focus-within:[transform:scale(1)_translateZ(18px)]`,
  contact: `${GLASS_EDGE} lg:z-10 lg:origin-left lg:[transform:rotateY(-36deg)] lg:motion-safe:hover:[transform:rotateY(0deg)_translateZ(18px)] lg:motion-safe:focus-within:[transform:rotateY(0deg)_translateZ(18px)]`,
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
        className="mx-auto flex h-14 w-14 shrink-0 items-center justify-center rounded-full border border-[#c9924a]/60 text-[#e2b56c] shadow-[0_0_18px_rgba(201,146,74,0.18),inset_0_0_14px_rgba(201,146,74,0.12)] [@media(max-height:760px)]:h-11 [@media(max-height:760px)]:w-11"
      >
        <svg
          viewBox="0 0 24 24"
          className="h-6 w-6"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.25"
          strokeLinejoin="round"
        >
          <path d={ICON_PATHS[id]} />
        </svg>
      </div>
      <h2
        id={headingId}
        className="mt-5 text-center text-[15px] font-medium uppercase tracking-[0.16em] text-[#e2b56c] [@media(max-height:800px)]:mt-3"
      >
        {title}
      </h2>
      <p className="mt-3 text-center text-sm leading-6 text-[#cfc7b8] [@media(max-height:800px)]:mt-2 [@media(max-height:800px)]:text-[13px] [@media(max-height:800px)]:leading-5">
        {summary}
      </p>
      <div className="mt-4 flex-1 pt-4 [@media(max-height:800px)]:mt-3 [@media(max-height:800px)]:pt-3">
        <div
          aria-hidden="true"
          className="-mt-4 mb-4 h-px bg-gradient-to-r from-transparent via-[#c9924a]/45 to-transparent [@media(max-height:800px)]:mb-3"
        />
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
    <ul className="mt-3 space-y-1.5 text-sm leading-5 text-observatory-ink [@media(max-height:800px)]:mt-2 [@media(max-height:800px)]:space-y-1 [@media(max-height:800px)]:text-[13px] [&>li]:flex [&>li]:gap-2 [&>li]:before:mt-[0.45rem] [&>li]:before:h-1.5 [&>li]:before:w-1.5 [&>li]:before:shrink-0 [&>li]:before:rotate-45 [&>li]:before:bg-[#d4a35c] [&>li]:before:content-['']">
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
    <div className="mx-auto w-full max-w-4xl lg:pt-12">
      <h1 className="sr-only">Recruiter mode: quick access</h1>

      <div className="relative mt-2">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-[8%] -inset-y-4 bg-[radial-gradient(ellipse_at_30%_40%,rgba(201,146,74,0.22),transparent_55%),radial-gradient(ellipse_at_75%_60%,rgba(90,120,200,0.16),transparent_55%)] blur-2xl"
        />
        <div className="relative grid gap-4 lg:grid-cols-[1fr_1.5fr_1fr] lg:gap-1 lg:[perspective:1400px]">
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
                    aria-describedby={`flagship-${project.projectId}-detail`}
                    onClick={() => onViewProject?.(project.projectId)}
                    className={`block w-full rounded-lg px-2 py-1.5 text-left transition duration-observatory hover:bg-white/5 [@media(pointer:coarse)]:min-h-11 ${FOCUS}`}
                  >
                    <span className="block text-sm leading-5 text-observatory-ink">
                      {project.name}
                    </span>
                    <span className="block text-[11px] leading-4 text-observatory-muted">
                      {project.engineeringIdentity}
                    </span>
                    <span
                      id={`flagship-${project.projectId}-detail`}
                      className="mt-0.5 block space-y-0.5"
                    >
                      <span className="line-clamp-2 block text-xs leading-[1.15rem] text-[#cfc7b8]">
                        {project.product}
                      </span>
                      {project.role ? (
                        <span
                          data-role
                          className="line-clamp-2 block text-[11px] leading-4 text-observatory-muted"
                        >
                          <span className="mr-1.5 font-mono text-[9px] uppercase tracking-[0.14em]">
                            My role
                          </span>
                          {project.role}
                        </span>
                      ) : null}
                      {project.stack ? (
                        <span
                          data-stack
                          className="block truncate font-mono text-[10px] leading-4 text-observatory-muted/80"
                        >
                          {project.stack}
                        </span>
                      ) : null}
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
