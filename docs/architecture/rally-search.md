# Rally the People trait search

2026-10-26: the sole live Ally trait-search caller now searches its private top-to-bottom Asset deck from the bottom, then the discard if needed, and shuffles the remaining deck even if no Ally is available. Reserved and held cards remain unavailable. A failed search emits no gain and completes the Event normally. Empty/singleton decks require no random indices. Lead authorization, physical ownership, state version, JSON restoration and private order remain authoritative.

Evidence: author inspected yellow05 scan (SHA2567e6ff217c84846da81d529ca2af5e4c499c804fbadb2bc25015bc555ca13b268). Publisher-authored Reference Guide p6 trait gain and p10 Search require bottom-first search and post-search shuffle, including absent results. CDN503 required reading the identical publisher PDF from the University of Waterloo archive; URLs are in the spec. No generic RNG contract, new cards, packages or readiness promotion. Missing deterministic shuffle input throws under the existing context contract without mutating the supplied state.

Tests exercise actual ADVANCE_MYTHOS rather than a new unused primitive. Two real peers cover unavailable and available supply, owner rejection, once-only JSON restoration, conservation and privacy. Historical dirty source originals remain outside the scoped commit: exact own already-applied patches are docs/superpowers/patches/2026-10-26-rally-search-{index,GameRoomTest}.patch. Never apply them twice. They depend on the existing dirty foundation; full checks certify the combined workspace, not a clean checkout missing prerequisites.

Execution and final verification: docs/superpowers/plans/2026-10-26-rally-search.md.

Subsequent complete live-caller lifecycle: Rally also immediately recycles an empty Asset deck before selection and after last-card gain; see rally-recycle.md. Search ordering and absent-result shuffle above remain unchanged.
