import type { RegistryData } from "@/data/registry/types";

const projects: RegistryData["projects"] = [
  {
    id: "cybershield",
    name: "CyberShield",
    summary:
      "A security analysis platform focused on explainable trust decisions.",
    type: "APPLICATION",
    uiSurface: "Web application",
    status: "COMPLETED",
    completedAt: "2026-08-01T00:00:00Z",
    deployment: {
      platform: "VERCEL",
      environment: "PRODUCTION",
      url: "https://cyber-shield-eight.vercel.app",
    },
    repository: { host: "GITHUB", owner: "Mystify7777", repo: "CyberShield" },
    entryQuestion: "Why should I trust this conclusion?",
    thesis: "Trust decisions should be explainable.",
    engineeringIdentity: "Evidence Aggregation",
    maturity: { flagship: true, recruiter: true },
    technologies: ["React", "Node.js", "Express", "MongoDB"],
  },
  {
    id: "halotask",
    name: "HaloTask Pro",
    summary:
      "A productivity application designed to remain useful through interruption and network failure.",
    type: "APPLICATION",
    uiSurface: "Web application",
    status: "ACTIVE",
    deployment: {
      platform: "VERCEL",
      environment: "PRODUCTION",
      url: "https://halotaskpro.vercel.app",
    },
    repository: { host: "GITHUB", owner: "Mystify7777", repo: "HaloTaskPro" },
    entryQuestion: "What happens when the network disappears?",
    thesis: "Productivity software should survive interruption.",
    engineeringIdentity: "Resilient Execution",
    maturity: { flagship: true, recruiter: true },
    technologies: [
      "React",
      "TypeScript",
      "Node.js",
      "Express",
      "MongoDB",
      "IndexedDB",
    ],
  },
  {
    id: "stocksphere",
    name: "StockSphere",
    summary:
      "An inventory system centered on explicit business ownership boundaries.",
    type: "SYSTEM",
    consumers: ["Inventory operators", "Business users"],
    status: "COMPLETED",
    deployment: {
      platform: "VERCEL",
      environment: "PRODUCTION",
      url: "https://stock-sphere-sable.vercel.app",
    },
    repository: { host: "GITHUB", owner: "Mystify7777", repo: "StockSphere" },
    entryQuestion:
      "How do you prevent one business from seeing another's data?",
    thesis: "Business software succeeds by modeling ownership correctly.",
    engineeringIdentity: "Business Boundaries",
    maturity: { flagship: true },
    technologies: ["Java", "Spring Boot", "MySQL", "Docker"],
  },
  {
    id: "aquaveda-v0",
    name: "AquaVeda",
    summary:
      "The preserved SIH prototype that established the original problem space.",
    type: "APPLICATION",
    uiSurface: "Web application",
    status: "ARCHIVED",
    deployment: {
      platform: "VERCEL",
      environment: "PRODUCTION",
      url: "https://aquaveda.vercel.app",
    },
    repository: { host: "GITHUB", owner: "Mystify7777", repo: "AquaVeda" },
    entryQuestion: "How does information become coordinated action?",
    thesis: "Information should become coordinated action.",
    engineeringIdentity: "Coordinated Systems",
    version: 0,
    predecessor: null,
    successor: "aquaveda-v1",
  },
  {
    id: "aquaveda-v1",
    name: "AquaVeda",
    summary:
      "A complete modular architecture following the original prototype.",
    type: "SYSTEM",
    consumers: ["AquaVeda application modules"],
    status: "COMPLETED",
    repository: { host: "GITHUB", owner: "Mystify7777", repo: "AquaVeda" },
    entryQuestion: "How does information become coordinated action?",
    thesis: "Information should become coordinated action.",
    engineeringIdentity: "Coordinated Systems",
    version: 1,
    predecessor: "aquaveda-v0",
    successor: "aquaveda-v2",
  },
  {
    id: "aquaveda-v2",
    name: "AquaVeda",
    summary:
      "A production-oriented Next.js rebuild of AquaVeda in active development.",
    type: "APPLICATION",
    uiSurface: "Next.js application",
    status: "ACTIVE",
    deployment: {
      platform: "VERCEL",
      environment: "PRODUCTION",
      url: "https://aquaveda-v2-one.vercel.app",
    },
    repository: { host: "GITHUB", owner: "Mystify7777", repo: "aquaveda-v2" },
    entryQuestion: "How does information become coordinated action?",
    thesis: "Information should become coordinated action.",
    engineeringIdentity: "Coordinated Systems",
    version: 2,
    predecessor: "aquaveda-v1",
    successor: null,
    technologies: [
      "Next.js",
      "React",
      "TypeScript",
      "Express",
      "MongoDB",
      "Leaflet",
    ],
  },
  {
    id: "devlens",
    name: "DevLens",
    summary:
      "A developer diagnostics engine designed to make application architecture observable.",
    type: "LIBRARY",
    apiSurface: "Framework-agnostic diagnostics and consumer packages",
    packageManager: "npm",
    status: "ACTIVE",
    repository: { host: "GITHUB", owner: "Mystify7777", repo: "DevLens" },
    entryQuestion: "How do developers understand systems faster?",
    thesis: "Architecture should be observable.",
    engineeringIdentity: "Developer Observability",
    maturity: { inDevelopment: true },
    technologies: ["TypeScript", "React", "Vitest"],
  },
  {
    id: "mystify",
    name: "Mystify Observatory",
    summary:
      "A portfolio operating system presenting engineering work through controlled perspectives.",
    type: "SYSTEM",
    consumers: ["Recruiter", "Explorer", "Engineer"],
    status: "ACTIVE",
    repository: { host: "GITHUB", owner: "Mystify7777", repo: "Mystify" },
    entryQuestion: "Why does this portfolio exist?",
    thesis: "Truth exists before presentation.",
    engineeringIdentity: "Ontological Design",
    technologies: [
      "Next.js",
      "TypeScript",
      "Tailwind CSS",
      "Zustand",
      "Framer Motion",
    ],
  },
  {
    id: "shopstock",
    name: "ShopStock",
    summary:
      "An offline-first digital stock register for small physical shops, designed around reliable local inventory operations and recoverable history.",
    type: "APPLICATION",
    uiSurface: "Mobile-first PWA",
    apiSurface: "Node.js and Express inventory API",
    status: "ACTIVE",
    repository: { host: "GITHUB", owner: "Mystify7777", repo: "shopstock" },
    entryQuestion:
      "How can a small shop keep an accurate stock register without depending on a paper ledger or constant connectivity?",
    thesis:
      "Inventory software should preserve what happened, not merely overwrite what exists.",
    engineeringIdentity: "Event-Sourced Inventory",
    maturity: { inDevelopment: true },
    technologies: [
      "React",
      "Vite",
      "Node.js",
      "Express",
      "MongoDB",
      "IndexedDB",
      "Dexie",
    ],
  },
  {
    id: "sweety",
    name: "Sweety",
    summary:
      "A glucose-tracking and care-coordination application with patient reports, doctor relationships, and administrative governance.",
    type: "APPLICATION",
    uiSurface: "Responsive web application",
    apiSurface: "Express API",
    status: "ACTIVE",
    repository: { host: "GITHUB", owner: "Mystify7777", repo: "sweety" },
    entryQuestion:
      "How can personal health tracking support a structured, consent-based care relationship?",
    thesis:
      "Health data access should follow explicit relationships and accountable authority.",
    engineeringIdentity: "Consent-Based Care",
    maturity: { inDevelopment: true },
    technologies: [
      "React",
      "TypeScript",
      "Vite",
      "Node.js",
      "Express",
      "PostgreSQL",
      "Prisma",
      "Zod",
    ],
  },
  {
    id: "good-finds",
    name: "Good Finds",
    summary:
      "A community-driven product discovery concept that separates canonical products, marketplace listings, and member experiences.",
    type: "APPLICATION",
    status: "PLANNED",
    repository: { host: "GITHUB", owner: "Mystify7777", repo: "good-finds" },
    entryQuestion:
      "How can people make better purchasing decisions from transparent, attributable community experience?",
    thesis:
      "Product recommendations are only useful when their provenance and context remain visible.",
    engineeringIdentity: "Trustworthy Product Discovery",
    maturity: { inDevelopment: true },
  },
  {
    id: "word-wizards",
    name: "Word Wizards",
    summary:
      "A collaborative English-learning application with a structured learner journey, lesson catalogue, and progression through practice.",
    type: "APPLICATION",
    uiSurface: "Next.js web application",
    status: "ACTIVE",
    repository: { host: "GITHUB", owner: "Mystify7777", repo: "word-wizards" },
    entryQuestion:
      "How can learners progress through structured language practice with clear feedback?",
    thesis:
      "Learning experiences should make progression understandable and actionable.",
    engineeringIdentity: "Structured Learning Experiences",
    maturity: { inDevelopment: true },
    technologies: [
      "Next.js",
      "TypeScript",
      "Supabase",
      "Tailwind CSS",
      "Turborepo",
    ],
  },
];

const constraints: RegistryData["constraints"] = [];
const tradeoffs: RegistryData["tradeoffs"] = [];

const observations: RegistryData["observations"] = [];

const patterns: RegistryData["patterns"] = [
  {
    id: "pat-01",
    name: "Category Integrity",
    statement:
      "Different kinds of truth must be kept separate so each can remain honest in its own domain.",
    source: "DERIVED",
    strength: 1,
  },
];

const discoveries: RegistryData["discoveries"] = [];

export const registryData: RegistryData = Object.freeze({
  projects: Object.freeze(projects),
  constraints: Object.freeze(constraints),
  tradeoffs: Object.freeze(tradeoffs),
  observations: Object.freeze(observations),
  patterns: Object.freeze(patterns),
  discoveries: Object.freeze(discoveries),
});
