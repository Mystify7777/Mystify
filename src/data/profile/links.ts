export interface ProfileLink {
  readonly id: "linkedin" | "github";
  readonly label: string;
  readonly href: string;
  /** Where the owner wrote this link down. */
  readonly source: string;
}

/**
 * The single list of the engineer's external links. Add, change or remove a
 * link here and nowhere else. The Recruiter contact card still carries its own
 * copy of these two; `profile.test.ts` fails if the copies ever differ.
 *
 * Deliberately absent: the resume (the Evidence Card already carries its
 * button), an email address (the contact card is form-only by design) and a
 * portfolio URL (the source still lists it as TBD).
 */
export const PROFILE_LINKS: readonly ProfileLink[] = Object.freeze([
  {
    id: "linkedin",
    label: "LinkedIn",
    href: "https://www.linkedin.com/in/aryan-kumar-mystify7777",
    source: "Master Context v2 · Appendix; owner-confirmed 2026-12-14",
  },
  {
    id: "github",
    label: "GitHub",
    href: "https://github.com/Mystify7777",
    source: "Master Context v2 · Appendix",
  },
]);
