export interface ProfileLink {
  readonly id: "linkedin" | "github";
  readonly label: string;
  readonly href: string;
}

/**
 * The single list of the engineer's external links. Add, change or remove a
 * link here and nowhere else. The Recruiter contact card still carries its own
 * copy of these two; `profile.test.ts` fails if the copies ever differ.
 */
export const PROFILE_LINKS: readonly ProfileLink[] = Object.freeze([
  {
    id: "linkedin",
    label: "LinkedIn",
    href: "https://www.linkedin.com/in/aryan-kumar-mystify7777",
  },
  { id: "github", label: "GitHub", href: "https://github.com/Mystify7777" },
]);
