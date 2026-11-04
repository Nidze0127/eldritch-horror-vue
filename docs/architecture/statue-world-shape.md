# Silver Key and Statue Other World instruction shape

The Statue admission guard compares the complete original Other World instruction tree to the corresponding scan-verified tree, before draw and on continuation. This rejects unknown or missing fields rather than silently dropping them while parsing. Object key order is irrelevant; array order remains significant. The existing Silver Key checkpoint, physical Clue and Gate checks remain in force. This does not admit additional cards or establish general saved-state provenance.

The source delta is recorded as an **already-applied** patch in `docs/superpowers/patches/2026-11-04-statue-world-shape-index.patch`; do not apply it again. The patch depends on the existing modified `packages/engine/src/index.ts` foundation. Verification covers the combined working tree, not this commit alone.

The engine regression exercises altered content before drawing and after JSON restoration. Existing two-client room scenarios exercise the canonical server content, owner-only choices and reconnect; they do not inject altered server content. Independent review found no actionable defects and checked all 20 expected trees against content. The official rulebook describes discarding the encountered Gate when closed: https://images-cdn.fantasyflightgames.com/ffg_content/eldritch-horror/EH01%20Rulebook.pdf .
