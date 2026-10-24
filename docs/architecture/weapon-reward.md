# Terminal Weapon Asset rewards

Actual General05 City scan confirms Influence success: gain one random Weapon Asset from deck; failure: gain Detained. Existing condition behavior is reused. The parser accepts weapon/deck only; Item reserve/deck behavior is unchanged. Regional terminal Weapon nodes are mechanically accepted but their sections/readiness are not promoted here.

The existing pure Asset search accepts an explicit item|weapon trait, default Item for previous callers. It checks exact physical supply across all zones, searches deck bottom-to-top then earliest matching discard, shuffles remaining deck, immediately recycles empty deck, and excludes reserve/live/defeated holdings. No future-ability filtering or activation is introduced. Immediate on-gain effects remain rejected before prefix effects/dice. Restored queues enforce terminal acquisition and ownership. Other World/nonterminal rewards and unsupported traits remain closed. No new packages/protocol/Schema.

Evidence: apps/web/public/cards/encounters/general/05.webp, canonical encounter_general_05 City. Existing Search/Reserve rules and lifecycle contract documented in item-reward.md apply unchanged. Tests: weapon-reward.test.ts and real two-peer WeaponReward.test.ts (JSON restore, actual reconnect, owner-only reroll, injected option and replay rejection, public gain/private deck). Execution ledger: docs/superpowers/plans/2026-10-24-weapon-reward.md.

Dirty index.ts/GameRoom.test.ts foundations stay outside commit. Exact own deltas are ALREADY-APPLIED zero-context patches in docs/superpowers/patches/2026-10-24-weapon-reward-*.patch; never apply twice. Checks validate combined workspace, not a clean checkout without prerequisite patches.
