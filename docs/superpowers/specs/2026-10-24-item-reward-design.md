# Terminal Item Asset encounter rewards

Self-reviewed and self-approved under explicit automation authorization (2026-10-24). Execute inline in the existing checkout.

## Intent and evidence
Complete General03 City, whose actual `apps/web/public/cards/encounters/general/03.webp` was visually read: Strength; success chooses one Item Asset from reserve or a random Item Asset from deck; failure loses one Health and discards one Item possession. Canonical content already expresses both branches. Existing mixed Item discard and damage prevention handle failure; the missing dependency is Asset acquisition.

The official FFG Reference Guide, Gaining Possessions p6, requires trait search in deck then discard, first matching card, followed by deck shuffle; reserve gain is a player's choice. Reserve p10 requires replacement after removal; Discarding p5 requires immediate empty-deck recycle. Direct official source read: https://images-cdn.fantasyflightgames.com/ffg_content/eldritch-horror/EH01%20Reference%20Guide.pdf. Search p10 specifies bottom-to-top, which in the engine top-at-index0 convention means last matching deck index. Existing lifecycle contract records the same discard rules. No rule invented from title or metadata.

## Approaches
1. Implement every trait and Service on-gain behavior: unnecessarily expands this dependency.
2. Support terminal Item Asset rewards only (chosen). Gain occurs after the final test/effect, so unimplemented abilities on acquired cards cannot affect this encounter. Future commands keep existing applicability guards. Reject any instruction path with effects after acquisition and any immediate on-gain descriptor; never filter a random supply to preferred supported cards.
3. Whitelist a few rewards: rejected because it changes physical search outcomes.

## Contract
Parse only `asset` with trait `item`, source `reserve` or `deck`. Other traits remain closed. Recursively validate terminal placement, including restored queues, before prefix effects/RNG. All physical Asset catalog IDs must occur exactly once across deck, discard, reserve, live and defeated holdings. Missing traits, unknown IDs, duplicate definitions/zones or missing deck reject atomically. Acquisition may retain unsupported future abilities but must not execute or claim those abilities.

Deck source searches first matching Item from the bottom of the deck, then earliest matching discard; never takes reserve or held cards. Shuffle remaining deck after search, including unsuccessful search. Recycle discard immediately whenever deck empties; validate permutations. No eligible card means no gain. Reserve source offers only current matching cards privately to owner; no eligible card means no-op. Revalidate source/ownership/current options on restoration. Gain one physical card, refill only the removed reserve vacancy, recycle if necessary. Never reveal deck order. Existing generic printed-choice UI and RESOLVE_DECISION suffice; ASSET_GAINED gains an encounter source value.

General03 failure reuses existing ordinary Health reaction followed by mixed possession discard; lethal loss stops before selection. Preserve round ledgers, Artifact lifecycle and no-Item semantics. No broader possession, combat, Other World, awakening, readiness or package changes.

## Verification
RED/GREEN engine integration: both success routes, failed branch, no supply, deck/discard priority, terminal boundary, physical corruption before RNG, owner/stale/injected selection, JSON exactly once, shuffle rollback, recycle/refill and defeated holdings. Real two-peer room with private choice, public holdings/reserve, JSON restoration and reconnect. Independent clean-context final reviewer; sequential lint/typecheck/test/build and default/Norman/Spell browser gates. Existing dirty index.ts/GameRoom.test.ts prerequisites stay outside commit; save only exact own already-applied patches and reverse-check.
