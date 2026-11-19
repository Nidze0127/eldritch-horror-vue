import { expect, it } from "vitest";
import { baseGameAssets } from "../../content/src/assets.js";
import { executeCommand, keyEncounterCheckpointValid, resolveOtherWorldEncounter } from "../src/index.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { spellContext } from "./spell-fixtures.js";

it("finishes the actual Dreamlands 21 Item discard without a Key checkpoint", () => {
  const { state, content } = keyWorldFixture();
  const key = "artifact_the_silver_key", card = "encounter_other_world_21";
  state.players[0]!.artifactIds = [];
  const item = "asset_arcane_manuscripts"; content.assets = baseGameAssets; state.players[0]!.assetIds = [item];
  state.privateState.deckOrderById.artifacts.push(key);
  delete state.privateState.silverKey;
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== card)];
  const ctx = { ...spellContext, rollDie: () => 1 };
  const start = resolveOtherWorldEncounter(state, "host", "gate", content, ctx);
  if (!start.ok) throw new Error(start.error.code);
  expect(start.state.pendingDecision!.optionIds).toContain(item);
  expect(keyEncounterCheckpointValid(start.state, content)).toBe(true);
  const result = executeCommand(start.state, "host", { type: "RESOLVE_DECISION", decisionId: start.state.pendingDecision!.id, selectedOptionIds: [item] }, content, ctx);
  if (!result.ok) throw new Error(result.error.code);
  expect(result.state.players[0]!.assetIds).not.toContain(item);
  expect(result.state.assetDiscardIds).toContain(item);
  expect(result.state.pendingLocationEncounter).toBeUndefined();
  expect(result.state.otherWorldDiscardIds).toContain(card);
  expect(result.state.activeGateIds).toEqual(["gate"]);
});



it("rejects surviving Key discard evidence before consuming randomness", () => {
  const { state, content } = keyWorldFixture();
  const key = "artifact_the_silver_key", sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_21";
  state.players[0]!.artifactIds!.push(sword);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword);
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== card)];
  state.artifactDiscardIds = state.privateState.deckOrderById.artifacts!;
  state.privateState.deckOrderById.artifacts = [];
  let rolls = 0, shuffles = 0;
  const ctx = { ...spellContext, rollDie: () => { rolls++; return 1; }, shuffle: <T>(items: T[]) => { shuffles++; return [...items]; } };
  const good = (result: ReturnType<typeof executeCommand>) => { if (!result.ok) throw new Error(result.error.code); return result.state; };
  const decline = (s: typeof state) => good(executeCommand(s, "host", { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: [] }, content, ctx));
  const offer = decline(decline(good(resolveOtherWorldEncounter(state, "host", "gate", content, ctx))));
  expect(offer.pendingDecision!.optionIds).toContain(key);
  offer.players[0]!.artifactIds = [sword];
  offer.artifactDiscardIds.push(key);
  delete offer.pendingLocationEncounter!.silverKeyCheckpointRequired;
  delete offer.privateState.silverKeyEncounter;
  delete offer.privateState.silverKey;
  expect(keyEncounterCheckpointValid(offer, content)).toBe(false);
  const before = structuredClone(offer), calls = { rolls, shuffles };
  const result = executeCommand(offer, "host", { type: "RESOLVE_DECISION", decisionId: offer.pendingDecision!.id, selectedOptionIds: [sword] }, content, ctx);
  expect(result.ok).toBe(false);
  expect(offer).toEqual(before);
  expect({ rolls, shuffles }).toEqual(calls);
});


