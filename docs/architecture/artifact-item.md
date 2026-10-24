# Held Artifacts during Item Asset discards

Cthulhu03 City and06 Wilderness printed scans require discarding Item Assets, not Item possessions. Assets and Artifacts are distinct card types (FFG Reference Guide pp9,12); Ruby/Statue being Items does not make them Assets.

Exact supported physically unique Ruby and Statue may now remain held while ordinary Location/Research instructions discard one/two Item Assets or offer an optional single Item Asset cost. The existing choices enumerate only Asset cards with the Item trait. Artifacts and Allies cannot pay; with no Item Assets mandatory discard removes nothing and optional cost is skipped. JSON/ownership, conservation and source checks remain. Artifact round usage and printed Statue prevention are preserved; later reactions see Asset sources actually remaining after discard. Nested ambush Item discard remains closed.

No Artifact discard lifecycle, public discard zone, protocol, new command or generalized Item-possession handling was added. Previous status documents calling held-Artifact Item Asset discard unsupported are superseded by this narrow correction. Actual Artifact discard remains separate work only when a real supported instruction requires it.

The initial mixed lifecycle proposal was withdrawn after author/reviewer checked actual encounter wording; its green checks are not evidence for final behavior. Corrected evidence and exact patch provenance are recorded in docs/superpowers/plans/2026-10-24-artifact-item.md. Existing dirty index.ts is unchanged; dirty GameRoom.test.ts contains only the current registration delta saved as an already-applied zero-context patch. Never apply twice.
