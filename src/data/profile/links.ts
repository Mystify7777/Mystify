export interface ProfileLink {
  readonly id: "linkedin" | "github" | "instagram";
  readonly label: string;
  readonly href: string;
  /** Where the owner wrote this link down. */
  readonly source: string;
}

/** Shared by the desktop, Profile and Contact. */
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
  {
    id: "instagram",
    label: "Instagram",
    href: "https://www.instagram.com/primal._.chaos._.x/",
    source: "Owner-confirmed Instagram profile",
  },
]);
