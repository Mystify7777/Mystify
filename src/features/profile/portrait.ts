/**
 * The photo shown in the Profile header. Leave it `null` and the header shows
 * the owner's initials instead. To use a photo, put the file in `public/` and
 * set, for example:
 *
 *   { src: "/images/profile.webp", alt: "Aryan Kumar" }
 */
export interface Portrait {
  src: string;
  alt: string;
}

export const PROFILE_PORTRAIT: Portrait | null = null;
