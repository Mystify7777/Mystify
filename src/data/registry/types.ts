export type RegistryId = string;

export type ProjectType =
  "APPLICATION" | "SYSTEM" | "LIBRARY" | "EXPERIMENTAL_PLATFORM";

export type ProjectStatus =
  "PLANNED" | "ACTIVE" | "DORMANT" | "COMPLETED" | "ARCHIVED";

export type ProjectCategory =
  | "FLAGSHIP"
  | "APPLICATION"
  | "SYSTEM"
  | "LIBRARY"
  | "EXPERIMENT"
  | "EVOLUTION"
  | "LEGACY";

export type DeploymentPlatform =
  "RENDER" | "VERCEL" | "NETLIFY" | "SELF_HOSTED" | "NONE";

export type DeploymentEnvironment = "PRODUCTION" | "STAGING" | "DEVELOPMENT";

export type RepositoryHost = "GITHUB" | "GITLAB" | "PRIVATE" | "NONE";

/**
 * What is actually known about a project's public deployment. A recorded URL
 * is not proof the site is up: only VERIFIED_LIVE means someone checked.
 */
export type DeploymentStatus =
  | "VERIFIED_LIVE"
  | "URL_RECORDED"
  | "NOT_DEPLOYED"
  | "NOT_APPLICABLE"
  | "UNKNOWN";

export type ProjectLinkType =
  "DEMO" | "DOCUMENTATION" | "CASE_STUDY" | "WRITEUP" | "OTHER";

export interface ProjectDeployment {
  platform: DeploymentPlatform;
  url?: string;
  environment: DeploymentEnvironment;
  serviceType?: "WEB_SERVICE" | "STATIC_SITE" | "BACKGROUND_WORKER";
  region?: string;
  coldStart?: boolean;
  projectId?: string;
  teamId?: string;
  host?: string;
  infrastructure?: string;
}

export interface ProjectRepository {
  host: RepositoryHost;
  owner?: string;
  repo?: string;
  projectId?: string;
  visibilityReason?: string;
}

export interface ProjectLink {
  type: ProjectLinkType;
  url: string;
  label?: string;
}

export interface ProjectMaturity {
  flagship?: boolean;
  /** Locked portfolio tier "Featured" (Master Context 4.1). */
  featured?: boolean;
  /** Locked portfolio tier "Active Development" (Master Context 4.1). */
  inDevelopment?: boolean;
  recruiter?: boolean;
  engineer?: boolean;
  explorer?: boolean;
}

export interface ProjectRecord {
  id: RegistryId;
  name: string;
  category?: ProjectCategory;
  status: ProjectStatus;
  thesis?: string;
  signal?: string;
  summary: string;
  capability?: string;
  engineeringIdentity?: string;
  maturity?: ProjectMaturity;
  deployment?: ProjectDeployment;
  deploymentStatus?: DeploymentStatus;
  technologies?: string[];
  links?: ProjectLink[];
  version?: number;
  predecessor?: RegistryId | null;
  successor?: RegistryId | null;

  // Existing presentation and implementation metadata retained during migration.
  type: ProjectType;
  uiSurface?: string;
  consumers?: string[];
  apiSurface?: string;
  packageManager?: string;
  investigationScope?: string;
  lastActivityAt?: string;
  dormantSince?: string;
  revivalCondition?: string;
  completedAt?: string;
  archivedAt?: string;
  archiveReason?: string;
  repository?: ProjectRepository;
  entryQuestion?: string;
}

export type ConstraintType =
  "PLATFORM" | "TIME" | "KNOWLEDGE" | "LEGAL" | "RESOURCE" | "TECHNICAL";

export type ConstraintSeverity = "LOW" | "MODERATE" | "HIGH" | "CRITICAL";
export type ConstraintNature = "PERMANENT" | "TEMPORARY";

export interface ConstraintRecord {
  id: RegistryId;
  project?: RegistryId;
  constraint?: string;
  impact?: string;
  response?: string;
  status?: string;
  review?: string;
  cost?: string;
  severity?: ConstraintSeverity;
  nature?: ConstraintNature;
  evidenceBasis?: EvidenceBasis[];

  // Legacy presentation fields retained until their consumers are migrated.
  name: string;
  summary: string;
  type: ConstraintType;
  platform?: string;
  deadline?: string;
  skillArea?: string;
  jurisdiction?: string;
  limit?: string;
}

/**
 * What kind of source stands behind a record, so a reader can tell a stated
 * decision from a checked fact. A record may carry more than one. Absent means
 * not recorded; it is never inferred from the text.
 */
export type EvidenceBasis =
  | "AUTHORED_DECISION"
  | "VERIFIED_IMPLEMENTATION"
  | "OBSERVED_RESULT"
  | "INTENDED_ARCHITECTURE"
  | "SIMULATION";

export type TradeoffValueType =
  | "PERFORMANCE"
  | "SIMPLICITY"
  | "COST"
  | "FLEXIBILITY"
  | "MAINTAINABILITY"
  | "RELIABILITY";

export type TradeoffStatus =
  "ACCEPTED" | "REVISITING" | "SUPERSEDED" | "VALIDATED";

export interface TradeoffExchange {
  gained: TradeoffValueType;
  sacrificed: TradeoffValueType;
}

export interface TradeoffRecord {
  id: RegistryId;
  project?: RegistryId;
  decision?: string;
  alternatives?: string[];
  reason?: string;
  exchange?: TradeoffExchange;
  cost?: string;
  status?: TradeoffStatus;
  evidenceBasis?: EvidenceBasis[];

  // Legacy presentation fields retained until their consumers are migrated.
  name: string;
  summary: string;
  rationale?: string;
}

export type PatternSource = "DERIVED" | "MANUAL";
export type PatternOrigin = "EMERGENT" | "INTENTIONAL";
export type PatternStrength =
  "EMERGING" | "DEVELOPING" | "STRONG" | "DEFINITIVE";
export type PatternStatus = "CANDIDATE" | "CONFIRMED" | "FEATURED";

export interface PatternDerivation {
  observations?: RegistryId[];
  tradeoffs?: RegistryId[];
}

export interface PatternRecord {
  id: RegistryId;
  name: string;
  source: PatternSource;
  origin?: PatternOrigin;
  thesis?: string;
  description?: string;
  derivedFrom?: PatternDerivation;
  projects?: RegistryId[];
  strength: number | PatternStrength;
  status?: PatternStatus;

  // Legacy presentation field retained during migration.
  statement?: string;
}

export interface NodeReference {
  type: string;
  id: RegistryId;
}

export type ObservationType = string;
export type ObservationObserverType = "INSPECTOR" | "ENTITY" | "ENGINE";
export type ObservationCollectionMethod =
  "MANUAL" | "TRIGGERED" | "AMBIENT" | "SYSTEM_AUDIT" | "DERIVED";

export interface ObservationObserver {
  type: ObservationObserverType;
  id: RegistryId;
}

export interface ObservationGenerator extends ObservationObserver {
  operation?: string;
}

export interface ObservationProvenance {
  origin: string;
  collectionMethod: ObservationCollectionMethod;
  generatedBy: ObservationGenerator;
}

export interface ObservationRecord {
  id: RegistryId;
  project?: RegistryId;
  observation?: string;
  occurred?: string;
  context?: string;
  evidence?: string[];
  candidateDiscovery?: string;

  // Legacy runtime-observation model retained until consumers are migrated.
  type: ObservationType;
  primarySubject: NodeReference;
  observer: ObservationObserver;
  timestamp: string;
  scope: string;
  provenance?: ObservationProvenance;
  metadata?: Record<string, unknown>;
}

export type DiscoveryStatus =
  "evolving" | "mature" | "challenged" | "retracted";

export interface DiscoveryRecord {
  id: RegistryId;
  type: string;
  confidence: number;
  status: DiscoveryStatus;
  summary?: string;
  reveals?: RegistryId[];
  supportedBy?: RegistryId[];
  notes?: string;
}

export interface RegistryData {
  projects: readonly ProjectRecord[];
  constraints: readonly ConstraintRecord[];
  tradeoffs: readonly TradeoffRecord[];
  observations: readonly ObservationRecord[];
  patterns: readonly PatternRecord[];
  discoveries: readonly DiscoveryRecord[];
}
