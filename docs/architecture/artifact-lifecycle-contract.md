# Artifact discard and acquisition source contract

Status2026-10-24: source/caller contract only. No Artifact discard pile or live Artifact discard is implemented. [General Item possession](item-possession.md) remains restricted to investigators without Artifacts. Item Asset instructions remain distinct; all24 Cthulhu sections and existing Statue/Ruby behavior remain complete within their existing domain.

## Rules and source provenance

[Official Reference Guide](https://images-cdn.fantasyflightgames.com/filer_public/39/c1/39c182c1-6b0d-46c4-b5eb-dd6886b4c798/eh01_reference_guide1.pdf), Discarding p5: single-sided cards use a faceup discard pile; immediately recycle that pile when its deck is empty. Named searches include discard after searching the deck; Gaining Possessions p6 requires the post-search deck shuffle. Cards held by living or defeated investigators are unavailable to searches, although both holdings remain part of physical conservation.

Author viewed `apps/web/public/cards/artifacts/grotesque_statue.webp` directly. Its first ability is conditional on acquisition from the deck, matching `on_gain_from_deck_clues` amount5 in `packages/content/src/artifacts.ts`. This qualification matters once discard exists. The following are distinct transitions inferred from that printed qualification and the Reference Guide, rather than an extra printed ruling:

| Transition | Statue acquisition consequence |
| --- | --- |
| Named search finds Statue in nonempty deck | Five available physical Clues; post-search shuffle |
| Named search finds Statue directly in discard while deck remains nonempty | No deck-only five-Clue reward; post-search deck shuffle |
| Empty deck recycles discard, then Statue is gained from the new deck | Five available physical Clues |
| Random top draw gains Statue | Five available physical Clues; recycle remaining discard immediately if deck empties |
| Named search finds Statue held elsewhere, including defeated sheet | No gain or reward; preserve existing unsuccessful-search shuffle behavior |

Capture the source before moving the card. Testing only `artifactId === statueId` after acquisition would incorrectly reward a direct discard search. Never award Clues merely for recycling or discarding Statue. A gain that empties a nonempty deck must also recycle remaining discards before command completion. Discard into an already empty deck must recycle immediately. Do not defer recycling until another draw, or shuffle discards into a nonempty deck.

## Current callers that must change together

| Current code | Required lifecycle integration |
| --- | --- |
| `packages/engine/src/index.ts`: `GameState`, `createLobby`, `executeCommand`, START_GAME | Optional public discard list with legacy absent-as-empty support, copy/reset without aliasing; catalog and zones conserve every ID |
| `validateNamedArtifactGain`, `gainNamedArtifact` | Full deck/discard/living/defeated inventory; source-sensitive Statue preflight and reward; named search into discard; preserve atomic failure and pure offer preflight |
| `validatePuzzleBoxTest`, `finishRestTest` | Top draw from normalized deck; immediate recycle after last draw; restored test validates current supply; no unsupported top-card bypass |
| `validateTomeAction`, USE_ARTIFACT_ABILITY | Include discard in physical uniqueness checks; retain exact printed effect checks and round usage |
| `packages/engine/src/statue.ts`: `uniqueStatue` | Include discard in identity checks; holding plus discard is corrupt, not two copies |
| `packages/engine/src/encounter-assets.ts`: `supportsEncounterArtifacts`, Item enumeration/conservation and `preventionSourceIsValid` | Mixed Item Asset/Artifact selection only for genuine Item-possession instructions; retain strict supported holdings and nested boundaries; a discarded prevention source cannot be resumed |
| `packages/engine/src/spell-test-assets.ts`: `validateSpellTestApplicability` | Include discard in its physical identity expression without admitting unsupported Spell/Artifact combinations |
| `index.ts`: encounter queue and RESOLVE_DECISION Item branches | Validate exact owner/source, restore semantics and mixed Item options before effects; dispatch Asset and Artifact to different physical piles |
| `apps/server/src/rooms/schema/GameRoomState.ts`, `GameRoom.toEngineState`/`applyEngineState` | Public faceup discard roundtrip and actual peer/reconnect projection; private deck remains absent from clients |

`projectPublicState` already spreads public state after removing private fields. A new public field therefore needs deliberate copy behavior and leak tests, not an assumption that adding a Schema field alone is sufficient. `usedArtifactActionIds` and private `usedStatueIds` are per-round physical-source ledgers; discard/reacquisition must retain them. Existing round-reset sites are the only place to reset use. RESOLVE_DEFEAT preserves Artifacts on a defeated sheet; replacing an investigator does not make those Artifacts searchable. New discard support must not reinterpret that sheet as discard or activate unsupported devouring/recovery/awakening rules.

## Next complete implementation slice

Implement the public physical lifecycle and mixed Item selection together through already executable General08 City/12 Sea. A public pile alone is insufficient, as is a guard removal without physical destination, acquisition and validation integration. Keep unsupported Other World and broader possession rules closed.

Required RED/GREEN cases: nonempty-deck discard without shuffle; discard into empty deck; final top draw and final named deck gain recycle; named discard gain with no Statue bonus; recycled-deck Statue gain with bonus; unavailable held/defeated reward; two physical-zone duplicates; malformed catalog/missing card; pure optional preflight without RNG; invalid shuffle atomically preserving prior state; restored mixed choice and foreign/stale source rejection; Item Asset instructions never offering Artifacts; no Item no-op; preventions no longer available after discard; same-round Ruby/Statue reacquisition retains usage and next round resets; actual two-peer public pile/hidden deck plus JSON/reconnect exactly once.

Before implementation write a fresh self-approved gameplay spec/plan and revisit the printed General08/12 scans. This review did not add software tests or promote family readiness. Verification and commit provenance: `docs/superpowers/plans/2026-10-24-artifact-lifecycle-contract.md`.
