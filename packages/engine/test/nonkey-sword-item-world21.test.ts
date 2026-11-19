import { expect, it } from "vitest";
import { baseGameAssets } from "../../content/src/assets.js";
import { executeCommand, resolveOtherWorldEncounter } from "../src/index.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { spellContext } from "./spell-fixtures.js";

it("allows a Sword owner to discard an ordinary Item after failing Dreamlands 21", () => {
  const { state, content } = keyWorldFixture();
  const key = "artifact_the_silver_key", sword = "artifact_sword_of_saint_jerome", item = "asset_arcane_manuscripts", card = "encounter_other_world_21";
  state.players[0]!.investigatorId = "lily_chen";
  state.players[0]!.artifactIds = [sword]; state.players[0]!.assetIds = [item]; content.assets = baseGameAssets;
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword).concat(key);
  delete state.privateState.silverKey;
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== card)];
  const ctx = { ...spellContext, rollDie: () => 1 };
  const start = resolveOtherWorldEncounter(state, "host", "gate", content, ctx);
  if (!start.ok) throw new Error(start.error.code + ": " + start.error.message);
  expect(start.state.pendingDecision!.optionIds).toEqual(expect.arrayContaining([sword, item]));
  const done = executeCommand(JSON.parse(JSON.stringify(start.state)), "host", { type: "RESOLVE_DECISION", decisionId: start.state.pendingDecision!.id, selectedOptionIds: [item] }, content, ctx);
  if (!done.ok) throw new Error(done.error.code + ": " + done.error.message);
  expect(done.state.players[0]!.artifactIds).toEqual([sword]);
  expect(done.state.players[0]!.assetIds).not.toContain(item);
  expect(done.state.assetDiscardIds).toContain(item);
  expect(done.state.activeGateIds).toEqual(["gate"]);
  expect(done.state.otherWorldDiscardIds).toContain(card);
  expect(done.state.pendingLocationEncounter).toBeUndefined();
});
