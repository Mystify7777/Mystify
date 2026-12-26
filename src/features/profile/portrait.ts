/**
 * The photo shown in the Profile header. Save it as
 * `public/images/profile.webp` (square, about 400x400). Until that file
 * exists, the header shows the owner's initials.
 */
export interface Portrait {
  src: string;
  alt: string;
}

export const PROFILE_PORTRAIT: Portrait | null =
  process.env.NEXT_PUBLIC_HAS_PORTRAIT === "true"
    ? {
        src: "/images/profile.webp",
        alt: "Aryan Kumar",
      }
    : null;
