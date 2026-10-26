# Strange Sightings: missing Ongoing lifecycle

Audit date: 26 October 2026. Historical prerequisite map: the complete lifecycle is now implemented; see [current status](strange-sightings.md) and the implementation ledger. Mythos now has 26 typed texts (25 Events plus green10 Ongoing). The table below records the pre-implementation boundaries, not current missing work.

## Printed behavior and timing
Actual `apps/web/public/cards/mythos/mythos_green_10.webp` says investigators cannot perform Rest actions and its Reckoning discards the card. Author visually checked the front, SHA256 `84a2761fb1af22857048c1b76c8302fea39649e0121e97d152bd2f54c99bbe35`.

Publisher Reference Guide printed p9/p16: resolve printed icons before text, put an Ongoing card in play, retain it until discarded, and process in-play Mythos Reckoning after Monsters/Ancient One and before possessions/Conditions. Its corner reminder is not a Reckoning trigger. The Mythos discard pile never recycles. Existing local publisher PDF: `.superpowers/rally-search/reference.pdf` (reference only, excluded from commits).

## Concrete code boundaries

| Boundary | Current behavior | Necessary complete change |
| --- | --- | --- |
| `packages/content/src/mythos.ts` | green10 has verified kind/icons/front but no effect; 25 typed texts | Exact typed descriptor/schema and tests; promote green10 only with the full lifecycle |
| `packages/engine/src/index.ts`, `GameContent.mythosCards` | Engine content projection does not carry card kind | Carry sufficient verified kind/effect metadata to reject contradictory activation |
| `GameState`, `drawMythosCard`, `advanceMythosIcon` | One current revealed card; private staged deck; no in-play Mythos identity collection | Keep current resolution separate from persistent Ongoing sources; activate only after all three icons and authenticated Lead intent |
| `finishMythosEvent` | Clears current ID/index then opens replacement timing; no physical Mythos discard collection | Ongoing completion must retain its identity and still open replacement timing; choose/document explicit discard representation, not a fictitious existing pile |
| `resolveMythosReckoning` | Preflights unsupported Ancient One/Monster/possession categories; resolves supported Conditions; advances cursor to 2 | Preflight supported Ongoing sources atomically, then dispose green10 at Mythos stage before investigator effects; keep unknown in-play text closed |
| `executeCommand`, REST branch | Checks action repetition, Monsters, Rest Assets; no Ongoing source check | Derive restriction from the actual active source; reject before recovery, action spending or Rest choices |
| `packages/protocol/src/index.ts`, `GameRoomState.ts` | Current-card identity only | Public persistent Ongoing identities, distinct from hidden staged order |
| `GameRoom.toEngineState` / `applyEngineState` | Converts current ID/index | Round-trip persistent source identity across every command, snapshot and socket reconnect |
| `projectStateForPlayer` / `projectPublicState` | Builds isolated public engine snapshots | Preserve retained public identity without sharing mutable arrays or exposing private staged order |
| `apps/web/app/composables/useGameRoom.ts`, `ClientGameState`, `syncState`, returned reactive state | Copies current ID/index into client refs on initial attach, state changes and reconnect | Copy retained identities at each synchronization boundary and expose them to presentation; clear stale identities when attaching a different room |
| web Mythos presentation | Existing current-card presentation | Show retained public front/restriction and removal; do not expose private deck/discard order |

No existing physical Mythos discard field was found in the inspected engine/server/protocol flow. This is different from already implemented Asset, Artifact and encounter discard/recycle lifecycles; do not copy their recycle behavior into Mythos. Full 51-card conservation also includes cards excluded by Ancient One staged setup, so a new validator must not assume every catalog card belongs in the initialized deck.

## Next complete gameplay acceptance contract

Implement green10 as one vertical slice, not a detached Rest primitive. Design/plan the actual state representation first. Tests must cover activation after icons, source uniqueness, wrong owner, active decision/test/defeat, pending icons, replacement-window transition and no duplicate activation. Round/seat changes retain the source. All investigators' REST commands reject atomically without recovery or action consumption while it is in play; Rest-derived recovery choices must never open. Independent recovery is not a Rest action and must remain governed by its own rules.

At the next yellow Reckoning, remove the original green10 source exactly once without clearing or replacing the currently revealed yellow card; preserve its cursor and subsequent Gate spawn/text. Unsupported Reckoning preflight must leave the entire input unchanged. Test Condition ordering with deterministic context observation, restored JSON before/after activation and disposal, malformed/duplicate source state, and exhausted Mythos deck loss without recycling discarded green10. Do not invent a general ordering interface for other Ongoing cards not admitted here.

Real two-peer tests must use authenticated Lead activation, public retained identity on both clients, wrong-owner denial, JSON round-trip, actual reconnect and once-only Reckoning removal; private staged order remains absent. Test isolated public engine snapshots against mutation and initial/reconnect client synchronization, including stale-source clearing on room switch. Browser coverage should demonstrate visible Ongoing restriction and later removal, alongside default/Norman/Spell configurations run strictly in sequence. Preserve conservative possession/awakening boundaries and `needs_review` readiness.

This audit is complete when reviewed and verified. Future green10 gameplay is not implemented or approved merely by this text. The separate yellow19 Search ruling does not block this slice.
