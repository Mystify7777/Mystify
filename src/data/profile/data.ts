import type { ProfileData } from "@/data/profile/types";

const MC = "Master Context v2";

/**
 * Authored profile content. Every statement is the owner's own wording from
 * Master Context v2, with its section recorded in `source`. Do not add a line
 * here that is not in a source document; add it to the source first.
 *
 * Contributions are listed apart from achievements and carry only what a
 * source states. Do not add counts, dates or impact that no source gives.
 *
 * Deliberately absent: employment history, a skills matrix, dated timelines,
 * and the credentials line (CGPA, SIH) the Evidence Card already carries.
 */
export const profileData: ProfileData = Object.freeze<ProfileData>({
  name: "Aryan Kumar",
  education: {
    degree: "B.Tech Computer Science and Engineering",
    institution: "Bengal College of Engineering and Technology, Durgapur",
    graduating: 2026,
    source: `${MC} · Appendix`,
  },
  engineeringIdentity: {
    name: "Category Integrity",
    status: "candidate",
    distinction:
      "This is not separation of concerns for maintainability. It is separation so that different kinds of truth do not become confused with each other.",
    source: `${MC} §5.1`,
  },
  separations: [
    {
      id: "evidence-conclusion",
      from: "evidence",
      into: "conclusion",
      source: `${MC} §5.1`,
    },
    {
      id: "intent-state",
      from: "intent",
      into: "state",
      source: `${MC} §5.1`,
    },
    {
      id: "ownership-access",
      from: "ownership",
      into: "access",
      source: `${MC} §5.1`,
    },
    {
      id: "observation-knowledge",
      from: "observation",
      into: "verified knowledge",
      source: `${MC} §5.1`,
    },
    {
      id: "analysis-presentation",
      from: "analysis",
      into: "presentation",
      source: `${MC} §5.1`,
    },
  ],
  lessons: [
    {
      id: "cybershield",
      projectIds: ["cybershield"],
      subject: "CyberShield",
      verb: "taught",
      lesson: "remove unnecessary product scope",
      source: `${MC} §5.3`,
    },
    {
      id: "halotask",
      projectIds: ["halotask"],
      subject: "HaloTask Pro",
      verb: "taught",
      lesson: "design for interruption, not ideal conditions",
      source: `${MC} §5.3`,
    },
    {
      id: "stocksphere",
      projectIds: ["stocksphere"],
      subject: "StockSphere",
      verb: "taught",
      lesson: "model ownership before features",
      source: `${MC} §5.3`,
    },
    {
      id: "aquaveda",
      projectIds: ["aquaveda-v0", "aquaveda-v1", "aquaveda-v2"],
      subject: "AquaVeda",
      verb: "taught",
      lesson: "separate kinds of information before implementing them",
      source: `${MC} §5.3`,
    },
    {
      id: "devlens",
      projectIds: ["devlens"],
      subject: "DevLens",
      verb: "teaches",
      lesson: "document architectural decisions before building on them",
      source: `${MC} §5.3`,
    },
  ],
  scopeSteps: [
    {
      id: "application",
      level: "Application level",
      concern: "trust decisions",
      projectIds: ["cybershield"],
      source: `${MC} §5.2`,
    },
    {
      id: "product",
      level: "Product level",
      concern: "user experience under failure",
      projectIds: ["halotask"],
      source: `${MC} §5.2`,
    },
    {
      id: "business",
      level: "Business level",
      concern: "ownership and tenancy",
      projectIds: ["stocksphere"],
      source: `${MC} §5.2`,
    },
    {
      id: "community",
      level: "Community level",
      concern: "coordinated civic action",
      projectIds: ["aquaveda-v0", "aquaveda-v1", "aquaveda-v2"],
      source: `${MC} §5.2`,
    },
    {
      id: "engineering",
      level: "Engineering level",
      concern: "developer understanding",
      projectIds: ["devlens"],
      source: `${MC} §5.2`,
    },
    {
      id: "knowledge",
      level: "Knowledge level",
      concern: "truth before presentation",
      projectIds: ["mystify"],
      source: `${MC} §5.2`,
    },
  ],
  candidates: [
    {
      id: "prototype-architecture-production",
      name: "Prototype → Architecture → Production",
      note: "Seen in AquaVeda (explicit), Mystify (implicit), DevLens (in progress) and CyberShield (feature reduction as maturation). Needs Discovery nodes before it can become a Pattern node.",
      source: `${MC} §5.4`,
    },
  ],
  achievements: [
    {
      id: "leetcode",
      label: "500+ LeetCode problems solved",
      source: `${MC} · Appendix`,
    },
  ],
  contributions: [
    {
      id: "hacktoberfest",
      label: "Hacktoberfest contributor",
      kind: "community-program",
      since: 2023,
      source: `${MC} · Appendix`,
    },
    {
      id: "freecodecamp-cohort",
      label: "freeCodeCamp × NHCarrigan Summer 2026 cohort",
      kind: "community-program",
      since: 2026,
      source: "Owner confirmation · 2026-12-14",
    },
    {
      id: "word-wizards",
      label: "Led Word Wizards, an ongoing cohort project",
      kind: "open-source",
      source: "Owner confirmation · 2026-12-14",
    },
    {
      id: "catalog-service",
      label: "Code contributor · Catalog Service",
      kind: "open-source",
      source: "Owner confirmation · 2026-12-14",
    },
    {
      id: "pulseboard",
      label: "Code contributor · Pulseboard",
      kind: "open-source",
      source: "Owner confirmation · 2026-12-14",
    },
    {
      id: "cohort-pr-reviews",
      label: "Reviewed 50+ pull requests across cohort repositories",
      kind: "open-source",
      source: "Owner confirmation · 2026-12-14",
    },
    {
      id: "cohort-merged-prs",
      label: "22 merged pull requests across three cohort repositories",
      kind: "open-source",
      source: "Naomi's LinkedIn recommendation · cohort contribution summary",
    },
  ],
});
