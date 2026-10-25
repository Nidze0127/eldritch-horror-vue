# Arrests Made in Murder Case!

Self-reviewed and self-approved under the automation's explicit authorization. Source: actual local mythos_yellow_15.webp, visually inspected before design.

Implement the printed Event after all icons: each living investigator in Lead order on a City space with a Weapon possession tests Influence. Success does nothing. Failure discards one Weapon possession, then gains Detained. Mark Harrigan may refuse only Detained, after the compulsory discard. Existing Detained/same-kind and unavailable-supply semantics apply.

Approaches: synthetic Encounter reuse would invent encounter timing; a separate dice implementation would duplicate modifiers/rerolls. Chosen: reuse the ordinary skill-test runner and Buying Information's applicability/restoration validator through a narrow shared Influence-test configuration, with a private card/seat/stage/physical Weapon checkpoint. The existing unsupported possession and investigator test boundaries stay explicit, including Artifact Weapons; never filter them out to skip an investigator. No Artifact whitelist or printed effect implementation is added.

Requirements: owner-only decisions and rerolls, original card and completed icon binding, exact physical Weapon choices, normal Asset/Artifact discard recycling without Reserve refill, JSON/reconnect and once-only completion, atomic command/RNG rollback. Validate Detained supply and original test ownership before effects. Public projections contain no private checkpoint or Condition copies.

Non-goals: Reckoning/Detained reverse expansion, unsupported investigator abilities, casting, awakening, new dependencies or UI. Existing generic single-choice/test UI suffices. Checks certify the combined dirty workspace; historical index.ts/server-test foundations remain outside the commit, exact own applied deltas are stored as reverse-checkable patches.
