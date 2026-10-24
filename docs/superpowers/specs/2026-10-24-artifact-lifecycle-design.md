# Live Artifact lifecycle and mixed Item discard

Self-reviewed and self-approved under the automation's explicit authorization, 2026-10-24.

Intent: complete the genuine General08 City / General12 Sea Item-possession instruction with mixed Asset/Artifact holdings. Author viewed both actual encounter fronts and Statue front. Rules and exhaustive caller contract: `docs/architecture/artifact-lifecycle-contract.md`.

Approaches: a guard removal alone loses physical cards; a generic possession system expands unsupported rules. Choose a focused physical Artifact lifecycle shared by existing acquisition and identity callers plus these two existing encounters. Keep Item Asset payments Asset-only and Other World/unsupported held Artifacts closed.

Public `artifactDiscardIds` is optional for old snapshots (absent means empty). Deck stays private. All acquisition inventories include discard and defeated holdings. A single-sided Artifact enters faceup discard; while deck is nonempty it remains there. Empty deck immediately recycles discard with validated server shuffle. Named searches prefer deck, then discard, and shuffle remaining deck. Source is captured before transfer: Statue grants five available physical Clues only when gained from deck, including after recycle, never directly from discard. No gain from living/defeated holdings. No shuffle or mutation during offer preflight. Invalid supply/shuffle fails atomically.

General08/12 failure offers exactly owned Item Assets plus supported Item Artifacts, validates source/owner on restoration, and moves the selected card to its proper pile. Existing prefix recovery and rerolls occur once. Removing Statue makes its prevention unavailable; discard/reacquisition never resets physical once-round ledgers. All uniqueness callers count discard. Exact Artifact descriptors remain required. No new dependencies, network commands or unrelated rule coverage.

Verification: RED/GREEN lifecycle/source/corruption/mixed selection tests, Puzzle Box and all identity regressions, two actual peers with public pile/hidden deck and owner reconnect; independent fresh reviewer; sequential lint/typecheck/test/build and default/Norman/Spell Playwright. Preserve dirty foundations as exact already-applied patches with reverse checks; scoped local commit only.
