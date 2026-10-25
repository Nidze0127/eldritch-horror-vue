# Sanctuary Acquire Assets

Sanctuary's printed on-gain ability is executable for Acquire Assets purchases. The scan was viewed directly: optional discard of one held Condition, then unconditional Sanctuary discard. The descriptor is accepted only with the exact canonical physical Service definition. General12 Service encounters remain closed pending an encounter gain continuation. Delivery Service purchases are now implemented separately; see delivery-gain.md.

Purchases containing Sanctuary enter a server-private paid gain queue. Bank Loan Debt is drawn first, selected Reserve cards are removed and Reserve refilled once, then gains execute in selection order. Sanctuary pauses before subsequent gains; no Conditions means no empty decision. The queue accounts for pending physical Assets in conservation and retains owner, turn/actions, active source, decision ID and front-to-physical Condition bindings through explicit private cloning/JSON restore. The action completes once after all gains. Other purchases retain their existing path.

Acceptance and decline validate the same exact source, supply, lifecycle and complete bound held Conditions. Public options/events use fronts, never physical Condition copies or reverse data. Discard returns the held physical Condition to its kind pool without executing reverse effects. Acquisition while already Detained remains forbidden by existing action rules; the test matrix for live purchases therefore excludes that unreachable starting state.

The generic encounter-choice panel shows Condition fronts and a Keep Conditions button. Existing runtime-validated RESOLVE_DECISION authorization applies. Real-room tests cover two clients, owner reconnect, JSON restoration, guest rejection and stale replay. Dedicated Playwright fixtures cover acceptance and decline after reload. The fixture is not imported by production.

Verification covers the combined dirty workspace. Historical prerequisite patches in docs/superpowers/patches are already applied. Current index.ts and GameRoom.test.ts foundations are not part of this commit; only exact current-iteration deltas are stored as applied patches. Do not apply twice.
