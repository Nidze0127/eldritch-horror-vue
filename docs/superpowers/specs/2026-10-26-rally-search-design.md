# Rally the People Asset search design

2026-10-26. Small complete live-caller correction; self-reviewed and self-approved under the user's explicit delegation.

## Intent and evidence
Rally the People (yellow05) grants the Lead one random Ally from the deck. Author visually inspected apps/web/public/cards/mythos/mythos_yellow_05.webp (SHA256 7e6ff217c84846da81d529ca2af5e4c499c804fbadb2bc25015bc555ca13b268). Reference Guide printed p6 specifies trait search deck then discard, followed by shuffle; p10 Search specifies bottom-first and shuffle after searching. Publisher CDN returned503; the identical 11,466,477-byte publisher-authored PDF was read from University of Waterloo's archive, not a secondary transcription: https://cs.uwaterloo.ca/~dtompkin/archive/dtlib/expansions/Eldritch%20Horror%20~%20Reference%20Guide.pdf . Official source remains https://images-cdn.fantasyflightgames.com/filer_public/39/c1/39c182c1-6b0d-46c4-b5eb-dd6886b4c798/eh01_reference_guide1.pdf . No claim of a new designer ruling.

## Goals and constraints
Existing sole gainAllyAssetFromDeck caller remains authoritative ADVANCE_MYTHOS. Search bottom-to-top in its private top-to-bottom Asset deck; only if absent search discard. Shuffle remaining deck even with no eligible Ally. Reserve and held cards never supply a trait search. No gain event on unavailable supply. Preserve physical identities, original input, Lead authorization, JSON restoration, Event completion and private deck order. Empty/singleton shuffle requires no random indices. Missing deterministic RNG must leave input unchanged; no new generic RNG validation contract is introduced.

## Approaches
Selected: correct search direction and move existing shuffle before no-result return inside this sole live helper. An empty-only fix would retain the demonstrated bottom-search error. A generic search framework or wider inventory/RNG overhaul is unnecessary and out of scope. Existing discard ordering is unchanged because Search specifies bottom for deck only.

## Non-goals
No new cards, icons, services, packages, API/network commands, readiness promotion, yellow19 ruling, worktree, push, merge, publication or schedule changes. Historical dirty foundations remain outside the scoped commit; exact own already-applied patches only for dirty originals. Tests certify combined workspace.

## Acceptance
Deterministic caller regressions prove absent-Ally shuffle, bottom-first selection, fallback, singleton/empty, missing RNG atomic input, wrong owner before RNG, and once-only restored completion. Two real peers prove authorized restored no-gain search, physical conservation and private order. Existing successful-gain fixture changes to bottom-first expectation. One independent clean-context reviewer; sequential lint/typecheck/test/build and serial default/Norman/Spell browsers.
