# Terminal Weapon Asset rewards

Self-approved 2026-10-24 under explicit automation authorization after self-review.

General05 City scan (apps/web/public/cards/encounters/general/05.webp) says Influence success gains one random Weapon Asset from deck; failure gains Detained. Extend the existing terminal Item reward implementation to accept weapon/deck only. Existing exact physical supply validation, bottom-to-top deck then discard search, post-search shuffle, immediate recycle and rollback apply unchanged. No filtering for future ability support; no activation of acquired abilities. Other World and nonterminal acquisition remain closed. Weapon reserve is not a supported printed requirement.

Approaches: duplicate Weapon search would repeat conservation logic; generalizing all traits would admit unverified rules. Chosen: optional item|weapon trait parameter on existing pure gain helper and narrowly accepted parser, with Item default preserving callers. Reserve remains Item-only. No packages/protocol/Schema changes. Existing dirty index foundation stays outside commit; save exact own already-applied patch.

Acceptance: actual General05 success/failure, deck/discard/no supply, held/defeated exclusion, unsupported on-gain Weapon, malformed/duplicate physical state, restored queue, terminal restriction, rollback; real two-peer owner/reconnect validation. Existing regional canonical terminal Weapon nodes mechanically admitted without promoting unviewed sections/readiness.
