import type { RegistryId } from "@/data/registry/types";

/**
 * Shared screenshot inventory for project details and the Showcase, keyed by
 * registry ID. See `public/projects/README.md` for provenance and capture notes.
 *
 * Details omit the gallery without a main image. Showcase frames label gaps.
 *
 * Rules:
 * - Real product screens only: no stock imagery, mock-ups or generated art.
 * - A version's screenshot belongs to that version: `aquaveda-v0` shows v0.
 * - A feature screenshot names the case-study capability it supports, by the
 *   capability's exact title, so the caption and the claim stay together.
 */
export interface MediaImage {
  /** Path under /public, e.g. "/projects/halotask/hero.webp". */
  src: string;
  /** Smaller rendition for narrow frames. */
  preview?: string;
  /** What the screen shows, for someone who cannot see it. */
  alt: string;
  /** What to notice. Optional; shown under the frame. */
  caption?: string;
  width: number;
  height: number;
  /** When it was captured (YYYY-MM-DD), so a stale one can be spotted. */
  capturedOn?: string;
}

export interface MediaClip {
  /** The same footage in more than one format, best first. */
  sources: { src: string; type: "video/mp4" | "video/webm" }[];
  /** Shown before play, to reduced-motion and data-saver visitors, always. */
  poster: MediaImage;
  /** The capability this clip demonstrates, by exact title. */
  capability?: string;
}

export interface ProjectMedia {
  /** The main screen can also illustrate a specific case-study capability. */
  hero?: MediaImage & { capability?: string };
  /** Additional views without a matching case-study claim. */
  screens?: MediaImage[];
  /** One per capability it supports, in any order. */
  features?: (MediaImage & { capability: string })[];
  clip?: MediaClip;
}

/** Each reviewed still has a smaller rendition for narrow frames. */
function capture(
  id: RegistryId,
  name: string,
  alt: string,
  caption: string,
  width = 1440,
  height = 810,
  capturedOn = "2026-12-20",
): MediaImage {
  const base = `/projects/${id}/${name}`;
  return {
    src: `${base}.webp`,
    preview: `${base}-640.webp`,
    alt,
    caption,
    width,
    height,
    capturedOn,
  };
}

export const PROJECT_MEDIA: Readonly<
  Partial<Record<RegistryId, ProjectMedia>>
> = {
  "aquaveda-v0": {
    hero: capture(
      "aquaveda-v0",
      "aquaveda-v0-knowledge",
      "AquaVeda v0 Knowledge Hub with a search box and eight category tiles including water reuse and efficient irrigation.",
      "The Knowledge Hub groups guides by water use and conservation technique.",
      1440,
      864,
    ),
    screens: [
      capture(
        "aquaveda-v0",
        "aquaveda-v0-home",
        "AquaVeda v0 landing page with Explore Knowledge and Join Community buttons over a water collection photograph.",
        "The original water wiki offers two starting points, browsing the knowledge base and joining the community.",
      ),
    ],
  },
  "aquaveda-v1": {
    hero: capture(
      "aquaveda-v1",
      "aquaveda-v1-home",
      "AquaVeda v1 Explore map with five color-coded issue markers and filters for severity, status and region.",
      "In this local v1 build, five demo reports appear on a map around Durgapur. Map © OpenStreetMap contributors.",
      1152,
      848,
    ),
  },
  "aquaveda-v2": {
    hero: capture(
      "aquaveda-v2",
      "aquaveda-v2-learn",
      "AquaVeda v2 Learn page with article search, category and topic filters, and a grid of water management articles.",
      "Learn lists 22 articles with filters for categories and individual topics.",
    ),
    features: [
      {
        ...capture(
          "aquaveda-v2",
          "aquaveda-v2-filter",
          "AquaVeda v2 Learn with Water conservation selected and three matching results.",
          "Selecting Water conservation narrows the library to three articles.",
        ),
        capability: "Searchable knowledge library",
      },
    ],
    screens: [
      capture(
        "aquaveda-v2",
        "aquaveda-v2-article",
        "AquaVeda v2 article about Bangladesh’s floating gardens, with the approval date above the introduction.",
        "The article view shows when the piece was approved alongside its byline.",
      ),
      capture(
        "aquaveda-v2",
        "aquaveda-v2-contribute",
        "AquaVeda v2 new knowledge draft with title, category, topics, region and body fields.",
        "Contributors can choose a category and tag a draft with several topics.",
      ),
    ],
  },
  halotask: {
    hero: capture(
      "halotask",
      "halotask-pro-dashboard",
      "HaloTask Pro dashboard filtered to three demo tasks with the Growth Tree beneath the task creation panel.",
      "The active list shows the tags, priorities and time estimates of three sample tasks.",
      1440,
      766,
      "2026-12-21",
    ),
    screens: [
      capture(
        "halotask",
        "halotask-pro-task-detail",
        "HaloTask Pro with Review notes open for editing between two other sample task cards.",
        "The inline editor keeps neighboring tasks visible while a user changes scheduling, tags or subtasks.",
        1184,
        698,
        "2026-12-21",
      ),
    ],
    features: [
      {
        ...capture(
          "halotask",
          "halotask-pro-offline",
          "HaloTask Pro reports three changes stored on this device and a task saved offline, pending sync.",
          "Three changes are saved locally while offline, ready to sync when the connection returns.",
          1312,
          808,
          "2026-12-26",
        ),
        capability: "Offline task queue",
      },
    ],
  },
  cybershield: {
    hero: {
      ...capture(
        "cybershield",
        "cybershield-trustscan-result",
        "CyberShield TrustScan report for example.com with a 75 out of 100 gauge, Caution verdict and medium confidence.",
        "This run reported limited coverage, including a failed TLS check and an unavailable reputation source.",
        1408,
        792,
      ),
      capability: "TrustScan: explainable link checks",
    },
    features: [
      {
        ...capture(
          "cybershield",
          "cybershield-incident-report",
          "CyberShield incident form with classification, severity, anonymity and evidence upload controls.",
          "A reporter can mark a submission as sensitive and attach evidence.",
        ),
        capability: "Incident reporting and follow-up",
      },
    ],
    screens: [
      capture(
        "cybershield",
        "cybershield-scan-input",
        "CyberShield TrustScan assessment form with example.com in the URL field.",
        "The assessment starts with a single website address.",
        960,
        540,
      ),
    ],
  },
  stocksphere: {
    hero: {
      ...capture(
        "stocksphere",
        "stocksphere-inventory-dashboard",
        "StockSphere inventory with two products, their quantities and margins, and a recent transfer into the selected shop.",
        "The selected shop’s stock table sits above a history of transfers and product creation.",
        1360,
        696,
      ),
      capability: "Stock movement history and transfers",
    },
    screens: [
      capture(
        "stocksphere",
        "stocksphere-product-detail",
        "StockSphere Edit Product dialog showing SKU, category, quantity, cost, selling price and low stock limit.",
        "The editor groups pricing and stock thresholds with the product record.",
        960,
        540,
      ),
    ],
  },
  devlens: {
    hero: capture(
      "devlens",
      "devlens-panel",
      "DevLens Playground with its embedded event panel showing console messages, local network requests and a selected log entry.",
      "The panel displays the arguments passed to a console log alongside the event stream.",
      1528,
      859,
    ),
    screens: [
      capture(
        "devlens",
        "devlens-network",
        "DevLens network filter showing three requests and the selected GET response status, duration and content type.",
        "The network filter isolates requests from the playground, including its intentional missing-file example.",
        806,
        518,
      ),
    ],
  },
  shopstock: {
    hero: capture(
      "shopstock",
      "shopstock-dashboard",
      "ShopStock dashboard with a low-stock warning on ink cartridges and recent additions for three sample products.",
      "The dashboard flags the two remaining ink cartridges above the latest stock activity.",
      1408,
      792,
    ),
    screens: [
      capture(
        "shopstock",
        "shopstock-product",
        "ShopStock ink cartridges page showing two units, a Low Stock badge and an opening stock event.",
        "The product page pairs the current quantity with its stock history and adjustment controls.",
        1280,
        720,
      ),
    ],
  },
  "word-wizards": {
    hero: capture(
      "word-wizards",
      "word-wizards-home",
      "Word Wizards landing page with an owl mascot and a learning path from letters and words to conversations.",
      "The homepage introduces three stages of English practice.",
      1472,
      828,
    ),
  },
  mystify: {
    hero: capture(
      "mystify",
      "mystify-mode-selector",
      "Mystify Observatory gateway showing Explorer, Recruiter and Engineer with Recruiter selected.",
      "The mode selector previews the focus of each perspective before entry.",
    ),
  },
  sweety: {
    hero: capture(
      "sweety",
      "sweety-governance",
      "Sweety platform governance page with the doctor application queue and two test accounts with suspension controls.",
      "The administration view lists demo doctors and explains that health data is unavailable here.",
      1200,
      675,
      "2026-12-08",
    ),
  },
};

export const getProjectMedia = (
  id: RegistryId,
  media: Readonly<Partial<Record<RegistryId, ProjectMedia>>> = PROJECT_MEDIA,
): ProjectMedia | undefined => media[id];
