import { expect, it } from "vitest";
import { baseGameAssets } from "../../content/src/assets.js";
import { executeCommand, resolveOtherWorldEncounter, trishWorldCheckpointValid } from "../src/index.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { spellContext } from "./spell-fixtures.js";

it("pays the Sword to close the Underworld 18 Gate without a Silver Key", () => {
  const { state, content } = keyWorldFixture();
  const key = "artifact_the_silver_key", sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_18";
  state.players[0]!.investigatorId = "lily_chen"; state.players[0]!.artifactIds = [sword];
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword).concat(key);
  delete state.privateState.silverKey;
  content.conditions = [{ id: "condition_injury_01", kind: "injury", trait: "injury" }];
  state.privateState.tokenPoolById["condition:injury"] = ["condition_injury_01"];
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== card)];
  const ctx = { ...spellContext, rollDie: () => 1 };
  const offer = resolveOtherWorldEncounter(state, "host", "gate", content, ctx);
  if (!offer.ok) throw new Error(offer.error.code + ": " + offer.error.message);
  expect(offer.state.pendingDecision!.optionIds).toContain(sword);
  const done = executeCommand(JSON.parse(JSON.stringify(offer.state)), "host", { type: "RESOLVE_DECISION", decisionId: offer.state.pendingDecision!.id, selectedOptionIds: [sword] }, content, ctx);
  if (!done.ok) throw new Error(done.error.code + ": " + done.error.message);
  expect(done.state.artifactDiscardIds).toContain(sword);
  expect(done.state.activeGateIds).toEqual([]);
  expect(done.state.privateState.deckOrderById.gates).toContain("gate");
  expect(done.state.otherWorldDiscardIds).toContain(card);
});

it.each([true, false])("resolves both successful Influence branches with Will success %s", willPass => {
  const { state, content } = keyWorldFixture();
  const key = "artifact_the_silver_key", sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_18";
  state.players[0]!.investigatorId = "lily_chen"; state.players[0]!.artifactIds = [sword];
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword).concat(key); delete state.privateState.silverKey;
  content.conditions = [{ id: "condition_injury_01", kind: "injury", trait: "injury" }]; state.privateState.tokenPoolById["condition:injury"] = ["condition_injury_01"];
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== card)];
  let rolls = 0;
  const result = resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => willPass || rolls++ === 0 ? 6 : 1 });
  if (!result.ok) throw new Error(result.error.code);
  expect(result.state.activeGateIds).toEqual(willPass ? [] : ["gate"]);
  expect(result.state.players[0]!.sanity).toBe(state.players[0]!.sanity - (willPass ? 0 : 1));
  expect(result.state.players[0]!.artifactIds).toEqual([sword]); expect(result.state.otherWorldDiscardIds).toContain(card);
});

it("pays an ordinary Item while retaining Sword to close Underworld 18", () => {
  const { state, content } = keyWorldFixture();
  const key = "artifact_the_silver_key", sword = "artifact_sword_of_saint_jerome", item = "asset_arcane_manuscripts", card = "encounter_other_world_18";
  state.players[0]!.investigatorId = "lily_chen"; state.players[0]!.artifactIds = [sword]; state.players[0]!.assetIds = [item]; content.assets = baseGameAssets;
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword).concat(key); delete state.privateState.silverKey;
  content.conditions = [{ id: "condition_injury_01", kind: "injury", trait: "injury" }]; state.privateState.tokenPoolById["condition:injury"] = ["condition_injury_01"];
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== card)];
  const ctx = { ...spellContext, rollDie: () => 1 };
  const offer = resolveOtherWorldEncounter(state, "host", "gate", content, ctx); if (!offer.ok) throw new Error(offer.error.code);
  expect(offer.state.pendingDecision!.optionIds).toEqual(expect.arrayContaining([sword, item]));
  const done = executeCommand(offer.state, "host", { type: "RESOLVE_DECISION", decisionId: offer.state.pendingDecision!.id, selectedOptionIds: [item] }, content, ctx); if (!done.ok) throw new Error(done.error.code);
  expect(done.state.players[0]!.artifactIds).toEqual([sword]); expect(done.state.assetDiscardIds).toContain(item);
  expect(done.state.activeGateIds).toEqual([]); expect(done.state.otherWorldDiscardIds).toContain(card);
});

it.each(["seal", "gate", "queue", "sword", "tree"])("rejects changed %s before a Sword payment", field => {
  const { state, content } = keyWorldFixture();
  const key = "artifact_the_silver_key", sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_18";
  state.players[0]!.investigatorId = "lily_chen"; state.players[0]!.artifactIds = [sword];
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword).concat(key); delete state.privateState.silverKey;
  content.conditions = [{ id: "condition_injury_01", kind: "injury", trait: "injury" }]; state.privateState.tokenPoolById["condition:injury"] = ["condition_injury_01"];
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== card)];
  const ctx = { ...spellContext, rollDie: () => 1 };
  const start = resolveOtherWorldEncounter(state, "host", "gate", content, ctx); if (!start.ok) throw new Error(start.error.code);
  const altered = structuredClone(start.state), rules = structuredClone(content);
  if (field === "seal") { delete altered.privateState.trishWorldEncounter; delete altered.pendingLocationEncounter!.swordWorldCheckpointRequired; }
  if (field === "gate") altered.activeGateIds = [];
  if (field === "queue") altered.pendingLocationEncounter!.queue.push({ kind: "effects", effects: [{ kind: "health", amount: 1 }] });
  if (field === "sword") altered.players[0]!.artifactIds = [];
  if (field === "tree") rules.otherWorldEncounters!.find(c => c.id === card)!.sections.initial = { kind: "effects", effects: [] };
  expect(trishWorldCheckpointValid(altered, rules)).toBe(false);
  const before = structuredClone(altered); let calls = 0;
  const result = executeCommand(altered, "host", { type: "RESOLVE_DECISION", decisionId: altered.pendingDecision!.id, selectedOptionIds: [sword] }, rules, { ...ctx, rollDie: () => { calls++; return 1; }, shuffle: <T>(items: T[]) => { calls++; return items; } });
  expect(result.ok).toBe(false); expect(altered).toEqual(before); expect(calls).toBe(0);
});

it("retains the Sword and pays Health and Injury when the Item cost is declined", () => {
  const { state, content } = keyWorldFixture();
  const key = "artifact_the_silver_key", sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_18";
  state.players[0]!.investigatorId = "lily_chen"; state.players[0]!.artifactIds = [sword];
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword).concat(key); delete state.privateState.silverKey;
  content.conditions = [{ id: "condition_injury_01", kind: "injury", trait: "injury" }]; state.privateState.tokenPoolById["condition:injury"] = ["condition_injury_01"];
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== card)];
  const ctx = { ...spellContext, rollDie: () => 1 };
  const start = resolveOtherWorldEncounter(state, "host", "gate", content, ctx); if (!start.ok) throw new Error(start.error.code);
  const result = executeCommand(start.state, "host", { type: "RESOLVE_DECISION", decisionId: start.state.pendingDecision!.id, selectedOptionIds: ["skip"] }, content, ctx); if (!result.ok) throw new Error(result.error.code);
  expect(result.state.players[0]!.artifactIds).toEqual([sword]);
  expect(result.state.players[0]!.health).toBe(state.players[0]!.health - 1);
  expect(result.state.players[0]!.conditionIds).toContain("condition_injury_01");
  expect(result.state.activeGateIds).toEqual(["gate"]); expect(result.state.otherWorldDiscardIds).toContain(card);
});

it("finishes a lethal refusal without closing the Gate", () => {
  const { state, content } = keyWorldFixture();
  const key = "artifact_the_silver_key", sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_18";
  state.players[0]!.investigatorId = "lily_chen"; state.players[0]!.artifactIds = [sword]; state.players[0]!.health = 1;
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword).concat(key); delete state.privateState.silverKey;
  content.conditions = [{ id: "condition_injury_01", kind: "injury", trait: "injury" }]; state.privateState.tokenPoolById["condition:injury"] = ["condition_injury_01"];
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== card)];
  const ctx = { ...spellContext, rollDie: () => 1 };
  const offer = resolveOtherWorldEncounter(state, "host", "gate", content, ctx); if (!offer.ok) throw new Error(offer.error.code);
  const done = executeCommand(offer.state, "host", { type: "RESOLVE_DECISION", decisionId: offer.state.pendingDecision!.id, selectedOptionIds: ["skip"] }, content, ctx); if (!done.ok) throw new Error(done.error.code);
  expect(done.state.players[0]!.defeated).toBe(true); expect(done.state.activeGateIds).toEqual(["gate"]);
  expect(done.state.otherWorldDiscardIds).toContain(card); expect(done.state.pendingLocationEncounter).toBeUndefined();
});
