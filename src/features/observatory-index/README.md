# Observatory Index: world model and contract (#124)

The typed model behind the spatial Index. It has no UI. #125 draws it, #126 adds discovery state and inspection on top of it, and #127 and the entity issues read from it.

## Two kinds of data, kept apart

|                                        | Lives in                                       | Changes?         | Owner                                          |
| -------------------------------------- | ---------------------------------------------- | ---------------- | ---------------------------------------------- |
| **World**: sectors, nodes, connections | `types.ts` (`IndexWorld`), built by `world.ts` | Never at runtime | This module                                    |
| **Session**: what this visitor did     | `types.ts` (`DiscoveryState`, `VisitorSignal`) | Yes              | #126 (state, storage), #127 (signal consumers) |

The session refers to the world by node ID and copies nothing from it. The world never reads the session.

## What the world holds

- **Nodes** stand for a registry project (`kind: "project"`) or an Observatory app (`kind: "feature"`). They hold a **reference**, never a copy of a name or summary: read those with `describeNode(node)`. This is what stops the Index becoming a second project registry.
- **Connections** each carry the fact they rest on (`basis`). There are three kinds, and no connection is added without one:
  - `version`: the registry's predecessor/successor link.
  - `technology`: two or more listed technologies in common. Derived with the same code the Explorer uses (`buildRelated`), so the two can never disagree.
  - `investigates`: an Engine Room investigation, read from its registry (`INVESTIGATIONS`), so a new investigation adds its connection by itself.
- **Sectors** group nodes. Project sectors follow the registry `type` (Applications, Systems, Libraries, Experiments), plus Engineering for the tools. Only sectors that hold something are in the world. A sector does not own discovery state, visibility, entity locations or observation history (Observatory ontology Doc 1 §1.8).

## IDs

`project:<registry id>`, `feature:<app id>`, and connection IDs `version:<from>:<to>`, `technology:<a>:<b>` (a before b), `investigates:<from>:<to>`. Sector IDs are plain words. IDs are stable: other state keeps them.

## Using it

```ts
import {
  getWorld,
  neighbours,
  describeNode,
  validateWorld,
} from "@/features/observatory-index";
```

`getWorld()` is built once. `neighbours`, `connectionsOf`, `nodesInSector`, `nodeForProject` and `getNode` are plain selectors. `validateWorld` returns every problem it finds as a list; the tests assert it is empty.

## For the issues that build on this

- **#125 (render):** positions are normalized 0..1 hints in `authored.ts`. Sector `anchor` is where the sector's name goes. Touch and mobile need their own composition; the same nodes and connections serve both.
- **#126 (discovery):** store `DiscoveryState` in the browser. Emit `VisitorSignal`s only for events the browser can observe. The reducer and the meaning of "dwell" are yours to define.
- **#127 (entities):** sector affinity is a relationship the Entity System holds (Doc 1: `ASSOCIATED_WITH` with an affinity), keyed by sector ID. It does not belong on `Sector`.

## Adding content

- A new registry project needs a node position in `authored.ts` (`POSITIONS`). `validateWorld` fails until it has one, and a project type with no sector fails to compile.
- A new tool node goes in `FEATURE_NODES` with a position.
- A new kind of connection needs a real fact behind it. Add it to `ConnectionBasis` and say what the fact is.

## Open for the owner

- Sector taxonomy: by registry type is a neutral start. The wireframe's labelled areas, or a different grouping, would change `SECTORS` and `SECTOR_FOR_PROJECT_TYPE` only.
- Whether other tools (Lab, Credentials, Terminal's connections) belong as nodes, and what ties them to the rest.
- Engineering stories as their own node kind, once one exists beyond the Engine Room investigation.
