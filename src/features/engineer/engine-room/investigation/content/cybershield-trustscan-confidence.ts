import { getProject } from "@/data/registry/store";
import type { RegistryId } from "@/data/registry/types";
import type { Investigation, InvestigationStep, ModelFrame } from "../types";

const PROJECT_ID: RegistryId = "cybershield";

// The repository comes from the registry record, never a second copy, so the
// investigation and the portfolio cannot name different repositories.
const registryRepository = getProject(PROJECT_ID)?.repository;
if (registryRepository?.host !== "GITHUB") {
  throw new Error(
    `${PROJECT_ID} needs a GitHub repository in the registry to source this investigation.`,
  );
}
const REPOSITORY = `https://github.com/${registryRepository.owner}/${registryRepository.repo}`;

/** Claims were read from CyberShield at REVISION. Update the revision only after re-checking them. */
const REVISION = "a599a1a6a23c44d79f9d258b90e2ec5f312169c3";
const REPO = `${REPOSITORY}/blob/${REVISION}/server`;
const STORY_URL =
  "https://github.com/Mystify7777/stories/blob/8e5c2107860b141e0ab0b097d6c5aec685f1ac45/stories/cybershield/04-a-score-is-not-a-verdict-from-the-universe.md";

const service = (file: string) => ({
  label: `server/src/services/trustscan/${file}`,
  href: `${REPO}/src/services/trustscan/${file}`,
});
const test = (file: string) => ({
  label: `server/tests/trustscan/${file}`,
  href: `${REPO}/tests/trustscan/${file}`,
});

const steps: InvestigationStep[] = [
  {
    id: "checks",
    name: "Run four checks",
    basis: "Verified in source",
    claim:
      "TLS, security headers, domain and reputation each run as their own check, in parallel, inside one scan timeout.",
    detail: [
      "Each check is timed and recorded as an evidence event.",
      "By default a scan is stopped after 12 seconds and two scans run at a time. Both come from settings that can be changed.",
    ],
    evidence: [service("reportBuilder.js"), service("networkUtils.js")],
  },
  {
    id: "reasons",
    name: "Report why",
    basis: "Verified in source",
    claim:
      "A check that could not finish says so with a reason, instead of returning a finding.",
    detail: [
      "The TLS, headers, domain and reputation checks return a reason: success, timeout, network_error, or a more specific one.",
      "Without a configured Google Safe Browsing key, the reputation check returns service_unavailable.",
      "A domain that does not exist returns nxdomain: a finding, but not a success.",
    ],
    evidence: [
      service("sslSignal.js"),
      service("headerSignal.js"),
      service("domainSignal.js"),
      service("reputationSignal.js"),
    ],
  },
  {
    id: "factors",
    name: "Score each signal",
    basis: "Verified in source",
    claim:
      "A check that could not complete adds nothing to the score. It is neither a penalty nor a bonus.",
    detail: [
      "TLS and headers add 0 on a timeout or network error. Reputation adds 0 when unavailable. A domain lookup that fails or is blocked by its environment adds 0.",
      "Findings still count. A flagged reputation is −60, and a domain that does not exist is up to −40.",
    ],
    evidence: [
      service("factorBuilders.js"),
      service("domainSignal.js"),
      service("reputationSignal.js"),
    ],
  },
  {
    id: "total",
    name: "Add up",
    basis: "Verified in source",
    claim:
      "The score starts at 70, adds every factor's impact and is clamped to 0–100.",
    detail: [
      "The verdict is the first band the score fits: up to 30 Dangerous, 55 Risky, 75 Caution, 89 Safe, then Strong.",
    ],
    evidence: [
      service("scoringService.js"),
      service("constants.js"),
      test("scoringService.test.js"),
    ],
  },
  {
    id: "cap",
    name: "Cap by confidence",
    basis: "Verified in source",
    claim:
      "Confidence limits how high the score can go: High up to 100, Medium up to 89, Low up to 75.",
    detail: [
      "High needs all four checks to succeed. Medium needs at least three, with no more than one degraded. Otherwise Low.",
      "Any reason other than success counts as degraded, including nxdomain.",
      "The cap only lowers a score. A bad finding is not softened by it.",
    ],
    evidence: [
      service("scoringService.js"),
      service("domainSignal.js"),
      test("scoringService.test.js"),
    ],
  },
  {
    id: "words",
    name: "Say what it knows",
    basis: "Verified in source",
    claim:
      "The summary sentence says what was unavailable, and the report keeps each check's reason.",
    detail: [
      "An unavailable reputation check reads “public reputation feeds were unavailable”. A clean one reads “found no known public listings”.",
      "The report stores the confidence level, the factor list, the evidence timeline and each check's reason.",
    ],
    evidence: [service("summaryService.js"), service("reportBuilder.js")],
  },
];

interface Case {
  id: string;
  name: string;
  /** As computed by the pinned factor builders. */
  factors: { key: string; label: string; impact: number; reason: string }[];
  raw: number;
  confidence: "High" | "Medium" | "Low";
  cap: number;
  score: number;
  verdict: string;
  note: string;
}

/**
 * Every number below was produced by calling the pinned scoringService,
 * confidenceService and factorBuilders with illustrative signal results: a
 * valid certificate, strong headers, an old domain, and a reputation check
 * that either answered or did not. None comes from a real scan.
 */
const cases: Case[] = [
  {
    id: "all-answered",
    name: "All four answered",
    factors: [
      {
        key: "ssl",
        label: "Transport security",
        impact: 15,
        reason: "success",
      },
      {
        key: "headers",
        label: "Browser protections",
        impact: 10,
        reason: "success",
      },
      { key: "dns", label: "Domain", impact: 15, reason: "success" },
      {
        key: "reputation",
        label: "Reputation (no matches)",
        impact: 0,
        reason: "success",
      },
    ],
    raw: 110,
    confidence: "High",
    cap: 100,
    score: 100,
    verdict: "STRONG",
    note: "Full coverage is the only way to reach the top band.",
  },
  {
    id: "reputation-down",
    name: "Reputation unavailable",
    factors: [
      {
        key: "ssl",
        label: "Transport security",
        impact: 15,
        reason: "success",
      },
      {
        key: "headers",
        label: "Browser protections",
        impact: 10,
        reason: "success",
      },
      { key: "dns", label: "Domain", impact: 15, reason: "success" },
      {
        key: "reputation",
        label: "Reputation",
        impact: 0,
        reason: "service_unavailable",
      },
    ],
    raw: 110,
    confidence: "Medium",
    cap: 89,
    score: 89,
    verdict: "SAFE",
    note: "The raw total matches “All four answered”. Only the missing answer changed the result: Strong became Safe.",
  },
  {
    id: "two-down",
    name: "TLS and reputation unavailable",
    factors: [
      { key: "ssl", label: "Transport security", impact: 0, reason: "timeout" },
      {
        key: "headers",
        label: "Browser protections",
        impact: 10,
        reason: "success",
      },
      { key: "dns", label: "Domain", impact: 15, reason: "success" },
      {
        key: "reputation",
        label: "Reputation",
        impact: 0,
        reason: "service_unavailable",
      },
    ],
    raw: 95,
    confidence: "Low",
    cap: 75,
    score: 75,
    verdict: "CAUTION",
    note: "Two degraded checks mean Low confidence, so a raw total of 95 is held at 75.",
  },
  {
    id: "flagged",
    name: "Reputation flagged",
    factors: [
      {
        key: "ssl",
        label: "Transport security",
        impact: 15,
        reason: "success",
      },
      {
        key: "headers",
        label: "Browser protections",
        impact: 10,
        reason: "success",
      },
      { key: "dns", label: "Domain", impact: 15, reason: "success" },
      {
        key: "reputation",
        label: "Reputation (flagged)",
        impact: -60,
        reason: "success",
      },
    ],
    raw: 50,
    confidence: "High",
    cap: 100,
    score: 50,
    verdict: "RISKY",
    note: "The cap does not soften bad news. High confidence leaves the score where the factors put it.",
  },
];

const frame = (item: Case): ModelFrame => ({
  id: item.id,
  title: item.name,
  facts: [
    { label: "Raw total", value: `70 + impacts = ${item.raw}` },
    { label: "Confidence", value: `${item.confidence} (cap ${item.cap})` },
    { label: "Score", value: String(item.score) },
    { label: "Verdict", value: item.verdict },
  ],
  lists: [
    {
      label: "Factor impacts",
      emptyText: "No factors.",
      items: item.factors.map((factor) => ({
        id: factor.key,
        text: `${factor.label}: ${factor.impact > 0 ? "+" : factor.impact < 0 ? "−" : ""}${Math.abs(factor.impact)} (${factor.reason})`,
        state: factor.reason,
      })),
    },
  ],
  note: item.note,
});

export const cybershieldTrustscanConfidence: Investigation = {
  id: "cybershield-trustscan-confidence",
  projectId: PROJECT_ID,
  title: "A score that knows what it doesn't know",
  question:
    "TrustScan cannot always reach every signal. What stops missing evidence from becoming a reassuring score?",
  views: { walkthrough: "From checks to score", model: "Missing evidence" },
  source: {
    repository: REPOSITORY,
    revision: REVISION,
    revisionNote:
      "the revision these claims were re-read against; the story reviewed an older one, and the scoring, confidence and summary files are unchanged between the two",
    story: {
      label:
        "CyberShield, chapter 4: A Score Is Not a Verdict from the Universe",
      href: STORY_URL,
    },
  },
  steps,
  model: {
    caption:
      "Pick a case. The inputs are illustrative; the results were computed by calling the real scoring and confidence code. No scan is running.",
    scenarios: cases.map((item) => ({
      id: item.id,
      name: item.name,
      frames: [frame(item)],
    })),
    lesson:
      "A score is a decision aid, not a verdict. “No known public listings” is not “safe”, and “unavailable” is not “clean”. The cap keeps incomplete evidence from becoming the most reassuring number.",
  },
  verification: {
    ranOn: "18 December 2026",
    lines: [
      "TrustScan server tests at the pinned revision: 81 passed in 11 files.",
      "The four modeled cases were produced by calling the pinned scoring, confidence and factor-builder code with illustrative signal results. The confidence label and the cap agreed in all four.",
    ],
  },
  limits: [
    "The weights, caps and verdict bands are policy choices, not measurements. They do not establish that a site is safe or malicious.",
    "Confidence is derived in two places: scoringService.js for the cap and confidenceService.js for the label. Each has its own tests. This investigation does not claim anything keeps them in step.",
    "The modeled inputs are illustrative. They were not captured from a real scan.",
    "Whether a Google Safe Browsing key is configured in the deployed service was not checked.",
    "No deployed service was exercised for this investigation.",
  ],
};
