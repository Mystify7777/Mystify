/**
 * Whether the browser lets the page go full screen and it is not already.
 * iPhone Safari, for one, reports false, so the question is simply skipped.
 */
export function canOfferFullscreen(): boolean {
  if (typeof document === "undefined") return false;
  return document.fullscreenEnabled === true && !document.fullscreenElement;
}

/**
 * Must be called from the click that accepted the offer: browsers refuse
 * full screen without a user gesture. A refusal is not an error to the visitor;
 * they simply carry on in the normal view.
 */
export function enterFullscreen(): void {
  try {
    void document.documentElement.requestFullscreen().catch(() => undefined);
  } catch {
    // Older engines may throw synchronously; same outcome.
  }
}
