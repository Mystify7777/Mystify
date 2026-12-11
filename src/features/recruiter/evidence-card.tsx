"use client";

import React from "react";
import { motion } from "framer-motion";
import { getRegistryCounts } from "@/data/registry/store";
import {
  CATEGORY_INTEGRITY,
  getRecruiterQuickSignals,
  RECRUITER_CREDENTIALS,
  RECRUITER_IDENTITY,
  RECRUITER_RESUME_PATH,
} from "@/features/recruiter/recruiter-content";

export function RecruiterEvidenceCard() {
  const counts = getRegistryCounts();

  return (
    <motion.section
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="grid gap-5 lg:grid-cols-[1.3fr_0.7fr]"
    >
      <div className="rounded-3xl border border-white/10 bg-observatory-panel p-6 shadow-2xl sm:p-8">
        <p className="font-mono text-xs uppercase tracking-[0.28em] text-observatory-muted">
          Evidence Card
        </p>
        <h1 className="mt-3 text-3xl font-medium tracking-tight sm:text-4xl">
          {RECRUITER_IDENTITY.name}
        </h1>
        <p className="mt-2 text-sm text-observatory-muted">
          {RECRUITER_IDENTITY.role} · {RECRUITER_IDENTITY.institution} ·{" "}
          {RECRUITER_IDENTITY.graduationYear}
        </p>
        <p className="mt-1 font-mono text-xs text-observatory-muted">
          {RECRUITER_CREDENTIALS[1].value}
        </p>

        <div className="mt-6 rounded-2xl border border-observatory-amber/20 bg-observatory-amber/5 p-4">
          <p className="text-sm leading-6 text-observatory-ink sm:text-base">
            {RECRUITER_IDENTITY.thesis}
          </p>
          <p className="mt-4 text-sm leading-6 text-observatory-muted">
            Where something has not been recorded, it is marked as not
            available.
          </p>
        </div>

        <div className="mt-6 rounded-2xl border border-white/10 p-4">
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-observatory-muted">
            {CATEGORY_INTEGRITY.title}
          </p>
          <p className="mt-3 text-sm leading-6 text-observatory-ink">
            A principle I am testing across my projects:
          </p>
          <p className="mt-3 text-base font-medium leading-7 text-observatory-ink">
            &ldquo;{RECRUITER_IDENTITY.engineeringPrinciple}&rdquo;
          </p>
          <p className="mt-3 text-xs leading-5 text-observatory-muted">
            A candidate pattern, not yet backed by recorded observations.
          </p>
        </div>

        <div className="mt-6 flex flex-wrap gap-3">
          <a
            href={RECRUITER_RESUME_PATH}
            download
            className="rounded-xl bg-observatory-amber px-4 py-2 font-mono text-xs text-black transition duration-observatory hover:brightness-110"
          >
            Download Resume
          </a>
        </div>
      </div>

      <div className="rounded-3xl border border-white/10 bg-observatory-panel p-6 shadow-2xl">
        <p className="font-mono text-xs uppercase tracking-[0.2em] text-observatory-muted">
          Quick signals
        </p>
        <div className="mt-5 grid grid-cols-2 gap-3">
          {getRecruiterQuickSignals(counts).map((signal) => (
            <div
              key={signal.label}
              className="min-w-0 rounded-2xl border border-white/10 p-3 sm:p-4"
            >
              <p
                className={
                  typeof signal.value === "number"
                    ? "text-2xl font-medium tracking-tight"
                    : "text-sm leading-8 text-observatory-muted"
                }
              >
                {signal.value}
              </p>
              <p className="mt-1 font-mono text-[11px] uppercase text-observatory-muted sm:tracking-[0.16em]">
                {signal.label}
              </p>
            </div>
          ))}
        </div>
      </div>
    </motion.section>
  );
}
