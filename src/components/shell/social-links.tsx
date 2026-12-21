import React from "react";
import { PROFILE_LINKS, type ProfileLink } from "@/data/profile/links";

export function SocialIcon({ id }: { id: ProfileLink["id"] }) {
  return (
    <svg
      width="19"
      height="19"
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      focusable="false"
    >
      {id === "instagram" ? (
        <>
          <rect
            x="2.5"
            y="2.5"
            width="19"
            height="19"
            rx="5.5"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          />
          <circle
            cx="12"
            cy="12"
            r="4.5"
            stroke="currentColor"
            strokeWidth="2"
            fill="none"
          />
          <circle cx="17.7" cy="6.3" r="1.25" />
        </>
      ) : id === "linkedin" ? (
        <>
          <circle cx="4.4" cy="4.5" r="2.2" />
          <path d="M2.5 8.2h3.8V22H2.5zM9 8.2h3.7v1.9c.8-1.5 2.2-2.3 4.2-2.3 3.7 0 5.1 2.3 5.1 6V22h-4v-7.5c0-2.1-.6-3.2-2.3-3.2-1.9 0-2.7 1.4-2.7 3.4V22H9z" />
        </>
      ) : (
        <path d="M12 1.2a11 11 0 0 0-3.48 21.44c.55.1.75-.24.75-.53v-2.06c-3.06.66-3.7-1.3-3.7-1.3-.5-1.28-1.23-1.62-1.23-1.62-1-.69.08-.68.08-.68 1.1.08 1.68 1.13 1.68 1.13.98 1.68 2.58 1.19 3.21.91.1-.71.38-1.19.7-1.46-2.44-.28-5.01-1.22-5.01-5.44 0-1.2.43-2.18 1.13-2.95-.11-.28-.49-1.4.11-2.91 0 0 .92-.3 3.03 1.12a10.5 10.5 0 0 1 5.5 0c2.1-1.42 3.02-1.12 3.02-1.12.6 1.51.22 2.63.11 2.91.71.77 1.13 1.75 1.13 2.95 0 4.23-2.57 5.16-5.02 5.43.4.34.75 1.01.75 2.04v3.05c0 .3.2.64.76.53A11 11 0 0 0 12 1.2Z" />
      )}
    </svg>
  );
}

export function SocialLinks() {
  return (
    <div
      role="group"
      aria-label="Social profiles"
      className="inline-flex self-center rounded-xl border border-white/10 bg-observatory-panel/80"
    >
      {PROFILE_LINKS.map(({ id, label, href }) => (
        <a
          key={id}
          title={label}
          aria-label={label}
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className="grid h-11 w-11 place-items-center rounded-xl text-observatory-ink/80 hover:bg-white/10 hover:text-observatory-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-observatory-amber"
        >
          <SocialIcon id={id} />
        </a>
      ))}
    </div>
  );
}
