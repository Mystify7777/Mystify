/**
 * Loads the site's entry point afresh. A full load, not a client-side
 * navigation, is deliberate: every component then starts from storage that
 * has just been cleared, so nothing in memory can carry the old visit over.
 * Dropping the query string and hash also drops a shared `?project=` link.
 *
 * Its own module so a test can replace it instead of navigating jsdom.
 */
export function returnToEntry(): void {
  window.location.assign(window.location.pathname);
}
