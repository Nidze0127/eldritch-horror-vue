import { expect, it } from "vitest";
import { executeCommand, keyEncounterCheckpointValid, resolveOtherWorldEncounter } from "../src/index.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { spellContext } from "./spell-fixtures.js";

it("requires the Key checkpoint when its physical discard option survives", () => {
  const { state, content } = keyWorldFixture();
  const key = "artifact_the_silver_key", sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_21";
  state.players[0]!.artifactIds!.push(sword);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword);
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== card)];
  const ctx = { ...spellContext, rollDie: () => 1 };
  const good = (result: ReturnType<typeof executeCommand>) => { if (!result.ok) throw new Error(result.error.code); return result.state; };
  const decline = (s: typeof state) => good(executeCommand(s, "host", { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: [] }, content, ctx));
  const offer = decline(decline(good(resolveOtherWorldEncounter(state, "host", "gate", content, ctx))));
  expect(offer.pendingDecision!.optionIds).toContain(key);
  const altered = structuredClone(offer);
  altered.players[0]!.artifactIds = [sword];
  altered.privateState.deckOrderById.artifacts!.push(key);
  delete altered.pendingLocationEncounter!.silverKeyCheckpointRequired;
  delete altered.privateState.silverKeyEncounter;
  delete altered.privateState.silverKey;
  expect(keyEncounterCheckpointValid(altered, content)).toBe(false);
  const before = structuredClone(altered);
  expect(executeCommand(altered, "host", { type: "RESOLVE_DECISION", decisionId: altered.pendingDecision!.id, selectedOptionIds: [sword] }, content, ctx).ok).toBe(false);
  expect(altered).toEqual(before);
  const ordinary = structuredClone(altered);
  ordinary.pendingDecision!.optionIds = [sword];
  expect(keyEncounterCheckpointValid(ordinary, content)).toBe(true);
});

