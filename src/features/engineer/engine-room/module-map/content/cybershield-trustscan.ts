import type { ModuleMap } from "../types";

/**
 * Links come from `scripts/module-imports.mjs`, run on a checkout of
 * CyberShield at REVISION:
 *
 *   node scripts/module-imports.mjs <checkout> server/src/services/trustscan index.js
 *
 * Descriptions are written from reading each file at that revision.
 * Re-run both before changing the revision.
 */
export const cybershieldTrustscanMap: ModuleMap = {
  projectId: "cybershield",
  scope: "the TrustScan service",
  folder: "server/src/services/trustscan",
  revision: "a599a1a6a23c44d79f9d258b90e2ec5f312169c3",
  modules: [
    {
      id: "trustScanWorker",
      file: "trustScanWorker.js",
      description:
        "Claims queued scan jobs, retries failed ones, and stores the finished report.",
    },
    {
      id: "reportBuilder",
      file: "reportBuilder.js",
      description: "Runs the four checks together and assembles the report.",
    },
    {
      id: "sslSignal",
      file: "sslSignal.js",
      description: "Checks the site's TLS certificate.",
    },
    {
      id: "headerSignal",
      file: "headerSignal.js",
      description: "Checks which browser security headers the site sends.",
    },
    {
      id: "domainSignal",
      file: "domainSignal.js",
      description: "Checks the domain's DNS records and age.",
    },
    {
      id: "reputationSignal",
      file: "reputationSignal.js",
      description: "Asks Google Safe Browsing whether the URL is listed.",
    },
    {
      id: "factorBuilders",
      file: "factorBuilders.js",
      description: "Turns each check's result into a scored factor.",
    },
    {
      id: "scoringService",
      file: "scoringService.js",
      description:
        "Adds the factors to the base score, applies the confidence cap, and picks the verdict.",
    },
    {
      id: "confidenceService",
      file: "confidenceService.js",
      description:
        "Rates confidence High, Medium or Low from how many checks answered.",
    },
    {
      id: "summaryService",
      file: "summaryService.js",
      description: "Writes the plain-language summary sentence.",
    },
    {
      id: "rdapService",
      file: "rdapService.js",
      description: "Looks up how old a domain is, through RDAP.",
    },
    {
      id: "constants",
      file: "constants.js",
      description: "The base score and the verdict bands.",
    },
    {
      id: "urlUtils",
      file: "urlUtils.js",
      description:
        "Validates and normalizes a target, and refuses non-public addresses.",
    },
    {
      id: "networkUtils",
      file: "networkUtils.js",
      description:
        "Timeouts, the limit on outbound requests, and bounded response reads.",
    },
  ],
  links: [
    { from: "domainSignal", to: "networkUtils" },
    { from: "domainSignal", to: "rdapService" },
    { from: "domainSignal", to: "urlUtils" },
    { from: "headerSignal", to: "networkUtils" },
    { from: "headerSignal", to: "urlUtils" },
    { from: "rdapService", to: "urlUtils" },
    { from: "rdapService", to: "networkUtils" },
    ...["domainSignal", "reputationSignal", "headerSignal", "sslSignal"].map(
      (to) => ({
        from: "reportBuilder",
        to,
        via: [
          "server/src/services/trustScanSignals.js",
          "server/src/services/trustscan/index.js",
        ],
      }),
    ),
    { from: "reportBuilder", to: "networkUtils" },
    { from: "reportBuilder", to: "confidenceService" },
    { from: "reportBuilder", to: "factorBuilders" },
    { from: "reportBuilder", to: "scoringService" },
    { from: "reportBuilder", to: "summaryService" },
    { from: "reputationSignal", to: "urlUtils" },
    { from: "reputationSignal", to: "networkUtils" },
    { from: "scoringService", to: "constants" },
    { from: "sslSignal", to: "networkUtils" },
    { from: "sslSignal", to: "urlUtils" },
    { from: "trustScanWorker", to: "constants" },
    { from: "trustScanWorker", to: "reportBuilder" },
  ],
};
