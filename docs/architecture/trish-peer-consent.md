# Trish peer consent boundary

The Reference Guide, page 13, assigns Trish the choice to allow another investigator on her space to reroll two dice: https://images-cdn.fantasyflightgames.com/ffg_content/eldritch-horror/EH01%20Reference%20Guide.pdf. The owner-only decision introduced in a270cef could not obtain that choice from a separate player.

Until a serializable and authenticated consent continuation exists, Other World encounters reject a live peer Trish before drawing, including at zero Clues. Restored peer-Trish decisions are also blocked, including decline, rather than silently advancing. Self-Trish with the Key remains supported. This is a conservative restriction and does not implement consent or recover old encounters. Existing checkpoint provenance limitations remain.

This iteration depends on the existing dirty index and room test foundations. The exact deltas in `docs/superpowers/patches/2026-11-05-trish-consent-{index,room}.patch` are **already applied**; never apply them again. Verification covers the combined workspace, not the scoped commit alone. The legacy JSON fixture was produced by the pre-guard implementation and exercises its valid checkpoint.
