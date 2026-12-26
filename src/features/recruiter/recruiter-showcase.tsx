"use client";

import React from "react";
import { profileData } from "@/data/profile/data";
import { enterFullscreen } from "@/features/observatory-boot/fullscreen";
import { PROJECT_MEDIA } from "@/features/projects/project-media";
import type { FlagshipCardModel } from "@/features/recruiter/flagship-content";
import {
  RECRUITER_CREDENTIALS,
  RECRUITER_IDENTITY,
  RECRUITER_RESUME_PATH,
} from "@/features/recruiter/recruiter-content";
import type { RecruiterDashboardProps } from "@/features/recruiter/recruiter-dashboard";

const FOCUS =
  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-observatory-amber";
const BUTTON = `rounded-lg border border-[#c9924a]/70 px-5 py-2.5 text-sm ${FOCUS}`;
const QUIET = `${BUTTON} bg-[#0e0b07] text-[#ecc27c] hover:bg-[#1a130a]`;

/** Leans a tile a few degrees toward a mouse pointer. */
function tilt(event: React.PointerEvent<HTMLElement>) {
  if (event.pointerType !== "mouse") return;
  const tile = event.currentTarget;
  const box = tile.getBoundingClientRect();
  const x = (event.clientX - box.left) / box.width - 0.5;
  const y = (event.clientY - box.top) / box.height - 0.5;
  tile.style.setProperty("--rx", `${(-y * 8).toFixed(1)}deg`);
  tile.style.setProperty("--ry", `${(x * 8).toFixed(1)}deg`);
}

function level(event: React.PointerEvent<HTMLElement>) {
  event.currentTarget.style.removeProperty("--rx");
  event.currentTarget.style.removeProperty("--ry");
}

/** The wide-screen Recruiter surface: who, then the work, then how to reach. */
export function RecruiterShowcase({
  featured,
  onOpenProfile,
  onViewProject,
  onContact,
  onDismiss,
}: RecruiterDashboardProps & { featured: FlagshipCardModel[] }) {
  return (
    <div className="mx-auto w-full max-w-5xl">
      <header className="flex items-end justify-between gap-8">
        <div>
          <h1 className="text-[2.625rem] leading-none font-semibold tracking-tight text-observatory-ink">
            {profileData.name}
          </h1>
          <p className="mt-2 text-lg text-observatory-ink">
            I break things down, then build them back better.
          </p>
          <p className="mt-1 text-xl text-[#ecc27c]">
            {RECRUITER_IDENTITY.role}
          </p>
          {RECRUITER_CREDENTIALS.map((credential) => (
            <p
              key={credential.label}
              className="mt-1 text-sm text-observatory-muted"
            >
              {credential.value}
            </p>
          ))}
        </div>
        <div>
          {onDismiss ? (
            <p className="mb-3 text-right">
              <button type="button" className={QUIET} onClick={onDismiss}>
                Dismiss quick access (Esc)
              </button>
            </p>
          ) : null}
          <div className="flex flex-wrap justify-end gap-2">
            <a
              href={RECRUITER_RESUME_PATH}
              target="_blank"
              rel="noopener noreferrer"
              className={`${BUTTON} bg-observatory-amber font-semibold text-observatory-surface hover:brightness-110`}
            >
              View resume
            </a>
            <button type="button" className={QUIET} onClick={onContact}>
              Start conversation
            </button>
            <button type="button" className={QUIET} onClick={onOpenProfile}>
              Open profile
            </button>
          </div>
          <p className="mt-2 flex justify-end gap-5">
            <a
              href={RECRUITER_RESUME_PATH}
              download
              className={`rounded text-xs text-observatory-muted underline underline-offset-4 ${FOCUS}`}
            >
              Download resume
            </a>
            <button
              type="button"
              onClick={enterFullscreen}
              className={`rounded text-xs text-observatory-muted underline underline-offset-4 ${FOCUS}`}
            >
              View full screen
            </button>
          </p>
        </div>
      </header>

      <h2 className="sr-only">Featured projects</h2>
      <ul className="mt-4 [@media(max-height:699px)]:mt-2 grid grid-cols-4 gap-4 [perspective:900px]">
        {featured.map((project) => {
          const image = PROJECT_MEDIA[project.projectId]?.hero;
          const describedBy = `showcase-${project.projectId}`;
          return (
            <li
              key={project.projectId}
              onPointerMove={tilt}
              onPointerLeave={level}
              className="group relative aspect-[9/10] min-h-60 [@media(max-height:699px)]:aspect-auto overflow-hidden rounded-2xl border border-[#c9924a]/35 bg-[#0d0b08] transition duration-200 [transform:rotateX(var(--rx,0deg))_rotateY(var(--ry,0deg))] focus-within:border-[#ecc27c] hover:border-[#ecc27c] hover:shadow-[0_0_30px_rgba(201,146,74,0.3)] motion-reduce:transform-none motion-reduce:transition-none"
            >
              {image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={image.preview ?? image.src}
                  alt=""
                  className="absolute inset-0 h-full w-full object-cover transition-transform duration-300 group-focus-within:scale-105 group-hover:scale-105 motion-reduce:transform-none motion-reduce:transition-none"
                />
              ) : null}
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black via-black/95 via-80% to-black/0 p-4 pt-8">
                <button
                  type="button"
                  data-flagship={project.projectId}
                  aria-label={`View Project: ${project.name}`}
                  aria-describedby={describedBy}
                  onClick={() => onViewProject?.(project.projectId)}
                  className="text-left text-lg font-medium text-white after:absolute after:inset-0 after:rounded-2xl focus-visible:outline-none focus-visible:after:outline focus-visible:after:outline-2 focus-visible:after:-outline-offset-4 focus-visible:after:outline-observatory-amber"
                >
                  {project.name}
                </button>
                {project.stack ? (
                  <p className="mt-1 text-xs leading-5 text-[#ecc27c]">
                    {project.stack}
                  </p>
                ) : null}
                <p
                  id={describedBy}
                  className="max-h-0 overflow-hidden text-sm leading-5 text-[#e6e0d4] opacity-0 transition-all duration-300 group-focus-within:mt-2 group-focus-within:max-h-32 group-focus-within:opacity-100 group-hover:mt-2 group-hover:max-h-32 group-hover:opacity-100 motion-reduce:transition-none [@media(hover:none)]:mt-2 [@media(hover:none)]:max-h-32 [@media(hover:none)]:opacity-100"
                >
                  {project.product}
                </p>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
