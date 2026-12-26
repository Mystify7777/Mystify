import React from "react";

// Small inline line icons, so the chrome needs no icon dependency.
const PATHS = {
  grid: "M5 5h2v2H5zM11 5h2v2h-2zM17 5h2v2h-2zM5 11h2v2H5zM11 11h2v2h-2zM17 11h2v2h-2zM5 17h2v2H5zM11 17h2v2h-2zM17 17h2v2h-2z",
  profile: "M12 11a4 4 0 100-8 4 4 0 000 8zM5 21c0-4 3-6 7-6s7 2 7 6",
  projects: "M3 7h6l2 2h10v10H3z",
  engine: "M12 3l8 4.5v9L12 21l-8-4.5v-9zM4 7.5l8 4.5 8-4.5M12 12v9",
  terminal: "M3 5h18v14H3zM7 9l3 3-3 3M13 15h4",
  lab: "M9 3h6M10 3v6l-5 10h14L14 9V3M7.5 15h9",
  credentials: "M12 14a5 5 0 100-10 5 5 0 000 10zM9 13l-2 8 5-3 5 3-2-8",
  assistant: "M5 8h14v11H5zM12 4v4M9 13h.01M15 13h.01M9 16h6",
  trash: "M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13",
  window: "M4 5h16v14H4zM4 9h16",
  lock: "M6 11h12v9H6zM9 11V8a3 3 0 016 0v3",
  map: "M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15M15 6v15",
  journey: "M4 19c5 0 3-7 8-7s3-7 8-7M4 19h.01M20 5h.01",
  search: "M11 18a7 7 0 100-14 7 7 0 000 14zM20 20l-4-4",
} as const;

export type IconName = keyof typeof PATHS;

export function Icon({ name }: { name: IconName }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="h-4 w-4 fill-none stroke-current"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={PATHS[name]} />
    </svg>
  );
}
