import type { RegistryId } from "@/data/registry/types";

/**
 * The Observatory Index contract.
 *
 * Two kinds of data, kept apart on purpose:
 *
 * - The WORLD (this file's `IndexWorld`): static content. Sectors, nodes and
 *   connections. It says what exists and what is related, and never changes
 *   while the app runs.
 * - The SESSION (`DiscoveryState`, `VisitorSignal`): what this visitor has
 *   done. It changes, it is the visitor's, and it never edits the world.
 *
 * The world holds references to registry records and apps, not copies of
 * them. A node's name and summary are read from the record when needed (see
 * `describeNode`), so there is one source of truth for every project.
 */

/** The one tool whose investigations the Index records. */
export const ENGINE_ROOM_NODE = "feature:engine-room" as const;

export type SectorId = string;
export type NodeId = string;

/**
 * Observatory ontology, Doc 1 §1.8. An extensible set, so a new type needs no
 * migration of existing sectors.
 */
export type SectorType =
  "ARCHIVE" | "SIGNAL" | "ENGINE" | "RESEARCH" | "UNKNOWN";

/** A place in the Index. Normalized 0..1 coordinates, origin top left. */
export interface Position {
  readonly x: number;
  readonly y: number;
}

/**
 * A named area of the Index. It groups nodes and gives entities somewhere to
 * be associated with. It does NOT own discovery state, visibility, entity
 * locations or observation history (Doc 1 §1.8): those live elsewhere.
 */
export interface Sector {
  readonly id: SectorId;
  readonly name: string;
  readonly summary?: string;
  readonly type: SectorType;
  /**
   * Only OPEN sectors exist in this version. Observatory ontology Doc 1 also
   * allows SEALED and RESTRICTED, and the earlier Index design described a
   * visible but inaccessible Unknown Sector. That is deferred, not forgotten:
   * the type admits only what the model can honour, so widen it, and give the
   * new states their own fields, when a sector needs one.
   */
  readonly accessibility: "OPEN";
  /** Where the sector's name sits, as a hint to the renderer. */
  readonly anchor: Position;
}

/** What a node stands for. A reference, never a copy. */
export type NodeRef =
  | { readonly kind: "project"; readonly projectId: RegistryId }
  | { readonly kind: "feature"; readonly appId: string };

/** An inspectable location. */
export interface IndexNode {
  readonly id: NodeId;
  readonly sectorId: SectorId;
  readonly ref: NodeRef;
  readonly position: Position;
}

/**
 * A relationship between two nodes. A connection grants reachability, not
 * meaning (Constitution Part VII), so every one carries the fact it rests on,
 * and the kind decides which fact that is: the types do not allow a
 * technology link that cites an investigation.
 */
interface ConnectionBase {
  readonly id: string;
  /** For "version", the earlier record. Otherwise the order carries no meaning. */
  readonly from: NodeId;
  readonly to: NodeId;
}

export type Connection =
  /** The registry's predecessor/successor link. */
  | (ConnectionBase & {
      readonly kind: "version";
      readonly basis: { readonly type: "registry-version" };
    })
  /** At least `MIN_SHARED_TECHNOLOGIES` listed technologies in common. */
  | (ConnectionBase & {
      readonly kind: "technology";
      readonly basis: {
        readonly type: "shared-technologies";
        readonly technologies: readonly string[];
      };
    })
  /** An Engine Room investigation of a project, from its own registry. */
  | (ConnectionBase & {
      readonly kind: "investigates";
      readonly from: typeof ENGINE_ROOM_NODE;
      readonly basis: {
        readonly type: "investigation";
        readonly investigationId: string;
      };
    });

export type ConnectionKind = Connection["kind"];
export type ConnectionBasis = Connection["basis"];

export interface IndexWorld {
  readonly sectors: readonly Sector[];
  readonly nodes: readonly IndexNode[];
  readonly connections: readonly Connection[];
}

/* ---------------------------- session contract ---------------------------- */

/**
 * What the Entity System and the discovery UI may react to. Only events a
 * browser can observe reliably belong here.
 */
export type VisitorSignalKind =
  | "inspect" // the visitor opened a node's details
  | "catalogue" // the visitor chose to record a node as known
  | "revisit" // the visitor inspected a node they had inspected before
  | "dwell"; // the visitor stayed on a node, with `durationMs`

export interface VisitorSignal {
  readonly kind: VisitorSignalKind;
  readonly nodeId: NodeId;
  /** Milliseconds since the epoch, from the visitor's own clock. */
  readonly at: number;
  /** Only for "dwell". */
  readonly durationMs?: number;
}

/**
 * Which nodes this visitor has catalogued. Plain data, so it can be kept in
 * the browser and cleared by the visitor. It refers to nodes by ID and holds
 * nothing from the world, so a changed world cannot corrupt it.
 */
export interface DiscoveryState {
  readonly version: 1;
  readonly catalogued: readonly NodeId[];
  /** Ids of the approved discoveries the visitor has opened, oldest first. */
  readonly opened: readonly string[];
}

export const EMPTY_DISCOVERY: DiscoveryState = Object.freeze({
  version: 1,
  catalogued: Object.freeze([]) as readonly NodeId[],
  opened: Object.freeze([]) as readonly string[],
});
