/**
 * Whether a site's own response headers let this page frame it.
 *
 * A browser tells a page nothing about why a cross-origin frame stayed blank
 * (it even fires `load` for the error page), so the answer comes from the
 * headers the site sends. Two headers decide it:
 *
 * - `Content-Security-Policy: frame-ancestors`, which wins when present, and
 * - `X-Frame-Options`, which older sites still send.
 *
 * The verdict is `null` ("cannot tell") whenever a header is present but not
 * understood, so an unusual policy never hides a site that would have worked.
 */
export type EmbedVerdict =
  | { embeddable: true }
  | { embeddable: false; reason: string }
  | { embeddable: null };

export interface FramingHeaders {
  xFrameOptions: string | null;
  contentSecurityPolicy: string | null;
}

const UNKNOWN: EmbedVerdict = { embeddable: null };

/** Every `frame-ancestors` directive, one per policy the site sent. */
function frameAncestorPolicies(csp: string | null): string[] | null {
  if (!csp) return null;
  const found: string[] = [];
  // A header may carry several comma-separated policies; all must allow it.
  for (const policy of csp.split(",")) {
    for (const directive of policy.split(";")) {
      const [name, ...sources] = directive.trim().split(/\s+/);
      if (name?.toLowerCase() === "frame-ancestors") {
        found.push(sources.join(" "));
      }
    }
  }
  return found.length > 0 ? found : null;
}

/** true / false, or null when the source cannot be read. */
function sourceMatches(source: string, parent: URL, site: URL): boolean | null {
  const lower = source.toLowerCase();
  if (lower === "*") return true;
  if (lower === "'none'") return false;
  if (lower === "'self'") return parent.origin === site.origin;
  if (/^[a-z][a-z0-9+.-]*:$/.test(lower)) return `${parent.protocol}` === lower;

  // A host source: [scheme://]host[:port], with an optional *. wildcard.
  const match = lower.match(
    /^(?:([a-z][a-z0-9+.-]*):\/\/)?(\*\.)?([a-z0-9.-]+|\*)(?::(\d+|\*))?(?:\/.*)?$/,
  );
  if (!match) return null;
  const [, scheme, wildcard, host, port] = match;
  if (scheme && `${scheme}:` !== parent.protocol) return false;
  if (!scheme && parent.protocol !== site.protocol) return false;
  if (host === "*") {
    // A bare "*" host with a port or scheme is still any host.
  } else if (wildcard) {
    if (!parent.hostname.endsWith(`.${host}`)) return false;
  } else if (parent.hostname !== host) {
    return false;
  }
  const parentPort =
    parent.port || (parent.protocol === "https:" ? "443" : "80");
  return !port || port === "*" || port === parentPort;
}

export function evaluateEmbedding(
  headers: FramingHeaders,
  parentOrigin: string,
  siteUrl: string,
): EmbedVerdict {
  let parent: URL;
  let site: URL;
  try {
    parent = new URL(parentOrigin);
    site = new URL(siteUrl);
  } catch {
    return UNKNOWN;
  }

  const policies = frameAncestorPolicies(headers.contentSecurityPolicy);
  if (policies) {
    for (const policy of policies) {
      const sources = policy.split(/\s+/).filter(Boolean);
      const results = sources.map((source) =>
        sourceMatches(source, parent, site),
      );
      if (results.includes(true)) continue;
      if (results.includes(null)) return UNKNOWN;
      return {
        embeddable: false,
        reason: `Content-Security-Policy: frame-ancestors ${policy}`.trim(),
      };
    }
    return { embeddable: true };
  }

  const xfo = headers.xFrameOptions?.trim();
  if (xfo) {
    const values = xfo.split(",").map((value) => value.trim().toUpperCase());
    if (values.some((value) => value.startsWith("ALLOW-FROM"))) return UNKNOWN;
    const blocking = values.filter(
      (value) =>
        value === "DENY" ||
        (value === "SAMEORIGIN" && site.origin !== parent.origin),
    );
    if (blocking.length > 0) {
      return { embeddable: false, reason: `X-Frame-Options: ${blocking[0]}` };
    }
    return values.every((value) => value === "SAMEORIGIN")
      ? { embeddable: true }
      : UNKNOWN;
  }

  // The site sends no framing rule at all.
  return { embeddable: true };
}
