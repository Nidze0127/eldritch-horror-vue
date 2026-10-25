# Agency Quarantine purchase rejection design

25 October 2026. Baseline c2adb6f with historical dirty engine/server prerequisites.

Intent: prevent charging for the unsupported Agency Quarantine printed ability. The Agency damage audit confirms both direct and mixed purchase paths currently retain an inert Service. This slice rejects its selection, not implements its ability.

Approaches: hiding the card from Reserve would change physical content and discard choices; rejecting only inside the paid queue would allow Bank Loan RNG before rejection. Choose a canonical-ID rejection at the shared acquire_assets_purchase boundary immediately after extracting Asset selections, before all payment/RNG/Reserve/queue changes. Keep ordinary unselected Agency in Reserve and permit discard-without-purchase. Do not create a generic whitelist or empty descriptor.

Contract: selected asset_agency_quarantine returns ASSET_CONTENT_MISSING with an explicit unsupported-ability message. Input state and RNG remain unchanged, purchase decision remains usable for another selection. Direct/mixed order, optional Bank Loan, JSON restoration and owner reconnect must preserve this behavior; guests remain unauthorized. Supported selection and zero-purchase discard remain usable. No new protocol, packages, UI, damage rules, Mystery hooks or Service readiness claims.

Self-review and autonomous approval: the user explicitly authorizes self-approval and inline execution. All scope follows the previous audit's concrete next step; this is a narrow complete live fix. No unresolved rule interpretation. Approved.
