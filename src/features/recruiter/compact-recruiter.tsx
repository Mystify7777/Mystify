"use client";

import React from "react";
import { credentials } from "@/data/certifications/data";
import { profileData } from "@/data/profile/data";
import { getProject, getProjects } from "@/data/registry/store";
import { getCaseStudy } from "@/features/projects/case-studies";
import { getRecruiterCardModels } from "./flagship-content";
import { RECRUITER_IDENTITY, RECRUITER_RESUME_PATH } from "./recruiter-content";
import type { RecruiterDashboardProps } from "./recruiter-dashboard";

const competition = credentials.find(
  (item) => item.id === "sih-2024" && item.verification.state === "verified",
);
const highlights: Record<string, string> = {
  "aquaveda-v2": "I led the product and technical rebuild of v2.",
  halotask:
    "I built the offline queue that syncs task changes when connectivity returns.",
  cybershield: "I led development of the reporting and link-checking platform.",
  stocksphere:
    "I built the Spring Boot and React platform with separate inventory for each shop.",
};
const control =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-medium focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-observatory-amber";
const quiet =
  control +
  " border border-observatory-amber/40 text-observatory-amber hover:bg-observatory-amber/10";

export function CompactRecruiter({
  onOpenProfile,
  onViewProject,
  onBrowseProjects,
  onContact,
  onDismiss,
  onRestore,
  expanded,
  restoreRef,
}: RecruiterDashboardProps & {
  onRestore: () => void;
  expanded: boolean;
  restoreRef: React.RefObject<HTMLButtonElement | null>;
}) {
  const cards = getRecruiterCardModels(getProjects());
  return (
    <section
      aria-label="Recruiter overview"
      className="mx-auto max-w-3xl space-y-5 pb-[calc(5rem+env(safe-area-inset-bottom,0px))] [overflow-wrap:anywhere]"
    >
      <header className="rounded-2xl border border-observatory-amber/25 bg-gradient-to-br from-[#271f16] via-[#151310] to-observatory-panel p-4 shadow-xl">
        <p className="font-mono text-xs uppercase tracking-widest text-observatory-amber">
          {RECRUITER_IDENTITY.role}
        </p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight">
          {profileData.name}
        </h1>
        <p className="mt-1 text-sm text-observatory-muted">
          {competition && [competition.name, competition.outcome].join(" · ")}
        </p>
        <div className="mt-4 grid grid-cols-[repeat(auto-fit,minmax(min(100%,6.5rem),1fr))] gap-2">
          <a
            href={RECRUITER_RESUME_PATH}
            download
            className={control + " bg-observatory-amber text-black"}
          >
            Résumé PDF
          </a>
          <button type="button" className={quiet} onClick={onContact}>
            Contact
          </button>
        </div>
        <div className="mt-1 flex flex-wrap justify-between text-observatory-muted">
          <a
            href="/resume.txt"
            className={control + " underline underline-offset-4"}
          >
            Text résumé
          </a>
          <button type="button" className={control} onClick={onOpenProfile}>
            Open profile
          </button>
        </div>
      </header>
      {expanded ? (
        <div>
          <div className="mb-2 flex flex-wrap items-center justify-between">
            <h2 className="text-lg font-semibold">Featured work</h2>
            <button
              type="button"
              aria-label="Close quick access"
              className={control + " text-observatory-muted"}
              onClick={onDismiss}
            >
              Hide overview
            </button>
          </div>
          <ol className="grid gap-3 md:grid-cols-2">
            {cards.map((card) => {
              const proof = getCaseStudy(card.projectId)?.proof;
              return (
                <li
                  key={card.projectId}
                  className="flex flex-col rounded-xl border border-white/15 bg-observatory-panel/95 px-4 shadow-lg"
                >
                  <button
                    type="button"
                    data-flagship={card.projectId}
                    aria-label={"View Project: " + card.name}
                    className="flex-1 py-4 text-left focus-visible:outline-observatory-amber"
                    onClick={() => onViewProject?.(card.projectId)}
                  >
                    <span className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-lg font-semibold">{card.name}</span>
                      {getProject(card.projectId)?.deploymentStatus ===
                        "VERIFIED_LIVE" && (
                        <span className="text-xs text-emerald-300">
                          Verified live
                        </span>
                      )}
                    </span>
                    <span className="mt-2 block text-sm leading-5 text-observatory-muted">
                      {card.product}
                    </span>
                    <span className="mt-2 block text-sm">
                      {highlights[card.projectId] ?? card.role}
                    </span>
                  </button>
                  {proof && (
                    <a
                      className="flex min-h-11 items-center justify-between gap-3 border-t border-white/10 py-3 text-sm text-observatory-amber"
                      href={proof.url}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {proof.label}
                      <span aria-hidden="true">↗</span>
                      <span className="sr-only"> (opens in a new tab)</span>
                    </a>
                  )}
                </li>
              );
            })}
          </ol>
        </div>
      ) : (
        <button
          type="button"
          ref={restoreRef}
          className={quiet}
          onClick={onRestore}
        >
          Open quick access
        </button>
      )}
      <button
        type="button"
        className={quiet + " w-full"}
        onClick={onBrowseProjects}
      >
        Browse all projects
      </button>
    </section>
  );
}
