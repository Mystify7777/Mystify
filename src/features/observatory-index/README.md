# Observatory Index: world model and contract (#124)

The typed model behind the spatial Index. It has no UI. #125 draws it, #126 adds discovery state and inspection on top of it, and #127 and the entity issues read from it.

## Two kinds of data, kept apart

|                                        | Lives in                                       | Changes?                                                            | Owner                                          |
| -------------------------------------- | ---------------------------------------------- | ------------------------------------------------------------------- | ---------------------------------------------- |
| **World**: sectors, nodes, connections | `types.ts` (`IndexWorld`), built by `world.ts` | Never at runtime. Frozen all the way down, nested objects included. | This module                                    |
| **Session**: what this visitor did     | `types.ts` (`DiscoveryState`, `VisitorSignal`) | Yes                                                                 | #126 (state, storage), #127 (signal consumers) |

The session refers to the world by node ID and copies nothing from it. The world never reads the session.

## What the world holds

- **Nodes** stand for a registry project (`kind: "project"`) or an Observatory app (`kind: "feature"`). They hold a **reference**, never a copy of a name or summary: read those with `describeNode(node)`. This is what stops the Index becoming a second project registry.
- **Connections** each carry the fact they rest on (`basis`), and the type of the connection decides which fact that is, so a technology link cannot cite an investigation. There are three kinds, and no connection is added without one:
  - `version`: the registry's predecessor/successor link.
  - `technology`: two or more listed technologies in common. Derived with the same code the Explorer uses (`buildRelated`), so the two can never disagree.
  - `investigates`: an Engine Room investigation, read from its registry (`INVESTIGATIONS`), so a new investigation adds its connection by itself.
- **Sectors** group nodes. Project sectors follow the registry `type` (Applications, Systems, Libraries, Experiments), plus Engineering for the tools. Only sectors that hold something are in the world. A sector does not own discovery state, visibility, entity locations or observation history (Observatory ontology Doc 1 §1.8).

## IDs

`project:<registry id>`, `feature:<app id>`, and connection IDs `version:<from>:<to>`, `technology:<a>:<b>` (a before b), `investigates:<from>:<to>`. Sector IDs are plain words. IDs are stable: other state keeps them.

## How this relates to the earlier Index design

The earlier locked description of the Index is a spatial hierarchy (the Engine Room at the Core, with Identity, Application and Knowledge sectors around it, and an Unknown Sector that is visible but cannot be entered) and says the Index is not an app drawer. The current brief takes precedence: wireframes are references rather than contracts, and a relationship map should grow progressively where it helps discovery.

So this is a **first practical version**, not the old hierarchy. Sectors follow the registry's project `type`, which gives real content without inventing sector lore. Restoring the old hierarchy later would change `SECTORS` and `SECTOR_FOR_PROJECT_TYPE` only.

**Only OPEN sectors exist yet.** The ontology (Doc 1 §1.8) also allows SEALED and RESTRICTED, and the old design wanted an inaccessible Unknown Sector. That is deferred: the `accessibility` type admits only `"OPEN"`, so the model never implies a state it cannot represent. A later issue widens it and gives each new state its own fields.

## Using it

```ts
import {
  getWorld,
  neighbours,
  describeNode,
  validateWorld,
} from "@/features/observatory-index";
```

`getWorld()` is built once. `neighbours`, `connectionsOf`, `nodesInSector`, `nodeForProject` and `getNode` are plain selectors. `buildWorld(sources)` reads only the `WorldSources` it is given (projects, app IDs, investigations), so a test can build a world from a small made-up registry.

`validateWorld(world, sources)` checks a world against those sources and returns every problem it finds as a list; the tests assert it is empty for the real world. It catches a malformed world as well as one the builder would produce: unknown or duplicate IDs, a node in a sector that does not suit its type, a tool whose app does not exist, a sector with nothing in it, a connection whose kind and basis disagree, a version link the registry does not state, a technology link whose technologies are not shared by both projects (or number fewer than two), an investigation link the Engine Room does not have, an investigation claimed by any other tool, and a technology listed twice. It also reports what is **missing**: a project or tool without its node, and any connection the sources imply that the world leaves out. The expected connections are derived by the same function the builder uses, so the two cannot disagree.

## For the issues that build on this

- **#125 (render):** positions are normalized 0..1 hints in `authored.ts`. Sector `anchor` is where the sector's name goes. Touch and mobile need their own composition; the same nodes and connections serve both.
- **#126 (discovery):** store `DiscoveryState` in the browser. Emit `VisitorSignal`s only for events the browser can observe. The reducer and the meaning of "dwell" are yours to define.
- **#127 (entities):** sector affinity is a relationship the Entity System holds (Doc 1: `ASSOCIATED_WITH` with an affinity), keyed by sector ID. It does not belong on `Sector`.

## Adding content

- A new registry project needs a node position in `authored.ts` (`POSITIONS`). `validateWorld` fails until it has one, and a project type with no sector fails to compile.
- A new tool node goes in `FEATURE_NODES` with a position, **and only when it has a relationship to show**. A node earns its place by adding to the topology, not by being an app: the Index shows relationships, and the dock and palette already launch apps. The Engine Room is a node because it has investigations of projects. The Terminal is not, because it has no connection to anything; Lab, Credentials and the Guide are not yet either. The Lab becomes a node once it holds experiments that connect to projects, and engineering stories can join as their own kind once real ones exist.
- A new kind of connection needs a real fact behind it. Add it to `ConnectionBasis` and say what the fact is.

## Open for the owner

- Sector taxonomy: by registry type is a neutral start. A different grouping, or the old hierarchy, changes `SECTORS` and `SECTOR_FOR_PROJECT_TYPE` only.
- Sealed and restricted sectors (see above), if they are part of the intended experience.
- When Lab experiments, or engineering stories beyond the Engine Room investigations, should become nodes.
