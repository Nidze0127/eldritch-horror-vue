# Silver Twilight Ritual acquisition

Actual General12 City grants a Service from Reserve or deck. Service admission requires every reachable immediate effect, so General12 stays closed. Actual silver_twilight_ritual.webp states: when gained, immediately retreat Doom by 1, then discard this card.

Implement this complete prerequisite through the existing Acquire Assets purchase, not a dormant helper. Add exact typed on_gain_retreat_doom_and_discard amount1 to canonical Ritual content and validation. Purchase retreats valid unawakened Doom1..20 by one capped20, emits the existing DOOM_RETREATED only for actual movement, and discards instead of holding. Missing/invalid Doom and awakened state reject atomically. Existing purchase budget, owner choice, action completion and Reserve refill remain. When the initialized Asset deck is empty, recycle after this immediate discard using supplied deterministic shuffle; reject missing/invalid shuffle without state changes. No automatic trigger from Reserve refill or ordinary Reserve discard.

Alternatives: enabling Service rewards now would silently grant unsupported Delivery/Sanctuary; implementing all Services introduces unrelated transfer/Condition choices. Select the complete Ritual acquisition dependency, self-approved under explicit automation authorization. No encounter admission, packages, commands, schema or readiness changes.

Acceptance: content descriptor; normal/capped Doom, discard/event/action behavior; JSON restore, owner/injection/replay rejection; invalid Doom/awakening rollback; empty-deck conservation and shuffle rejection; real two-peer reconnect/private deck/public Doom+discard. Preserve dirty originals through exact already-applied patches.

Self-review: printed behavior and boundaries match live callers; self-approved.
