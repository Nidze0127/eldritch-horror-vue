# Reserve refill recycling

Self-reviewed and self-approved under the standing automation authorization.

The green15 front was visually inspected: discard Reserve on entry, prohibit placement, discard itself at Reckoning then place the top four Assets. Before implementing it, the live Reserve refill dependency must obey physical Asset recycling. Existing index refill stops at an empty deck even with discard available; Service completion only recycles before a draw, missing immediate recycling when the final draw fills the Reserve. Encounter Item replacement already recycles before and after its single replacement and stays unchanged.

Implement the smallest complete prerequisite: existing purchase, buy-nothing discard, replacement investigator and Service completion refills recycle an empty Asset deck before drawing and immediately after taking its last card, even if Reserve has reached four. Use the existing exact-permutation recycle helper. Take only enough top cards to fill four, never trigger on-gain effects for cards placed into Reserve. Exhausted deck and discard means a smaller Reserve. Deterministic failure must reject the entire command, leaving the original decision, cost and physical cards unchanged. Preserve legacy absent-deck fixtures.

Publisher Reference Guide printed p5 Discarding (previously sourced local publisher PDF .superpowers/rally-search/reference.pdf) requires immediate empty-deck recycling; printed p10 Reserve requires replacing gained/discarded cards (after the Acquire Assets action resolves); existing four-card refill call timing is preserved here. No new cards, dependencies, protocol, UI, readiness or generic RNG framework. Green15 remains unsupported until its complete lifecycle is implemented separately. Preserve pre-dirty foundations, no push/merge/publication/schedule changes.

Acceptance: live purchase pre/post exhaustion, multi-draw crossing discard, buy-nothing discard, Service post-last-card completion, JSON restored retry/owner checks, conservation, no on-gain side effects and real two-peer synchronization/private deck order. Existing default/Norman/Spell browser suites remain serial.
