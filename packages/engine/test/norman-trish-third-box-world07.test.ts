import { baseGameInvestigators } from "../../content/src/investigators.js";
import { expect, it } from "vitest";
import { executeCommand, resolveOtherWorldEncounter } from "../src/index.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { baseGameAssets } from "../../content/src/assets.js";
import { holdSpell, spellContext } from "./spell-fixtures.js";
it("requires peer Trish consent with a third investigator holding Gate Box", () => {
  const { state, content } = keyWorldFixture(); state.players[0]!.investigatorId = "norman_withers"; content.investigators = { ...content.investigators, norman_withers: baseGameInvestigators.find(i => i.id === "norman_withers")! }; content.conditions = [{ id: "condition_hallucinations_01", kind: "hallucinations", trait: "madness" }]; state.privateState.tokenPoolById["condition:hallucinations"] = ["condition_hallucinations_01"];
  const box = "artifact_gate_box", sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_07";
  state.players[0]!.artifactIds!.push(sword);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword && id !== box);
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...content.otherWorldEncounterIds!.filter(id => id !== card)];
  content.assets = baseGameAssets; state.players[1]!.assetIds = ["asset_45_automatic"];
  state.players[1]!.investigatorId = "trish_scarborough";
  const third = structuredClone(state.players[1]!); third.id = "third"; third.investigatorId = "mark_harrigan"; third.assetIds = []; third.artifactIds = [box]; state.players.push(third);
  state.players[1]!.locationId = state.players[0]!.locationId; third.locationId = state.players[0]!.locationId;
  const ctx = { ...spellContext, rollDie: () => 1 };
  const choice = resolveOtherWorldEncounter(state, "host", "gate", content, ctx);
  if (!choice.ok) throw new Error(choice.error.code);
  const request = executeCommand(choice.state, "host", { type: "RESOLVE_DECISION", decisionId: choice.state.pendingDecision!.id, selectedOptionIds: ["trish-key:0:1"] }, content, ctx);
  if (!request.ok) throw new Error(request.error.code);
  expect(request.state.pendingDecision!.playerId).toBe("guest");
  expect(request.state.activeTest!.dice).toEqual(choice.state.activeTest!.dice);
  expect(executeCommand(request.state, "host", { type: "RESOLVE_DECISION", decisionId: request.state.pendingDecision!.id, selectedOptionIds: ["allow"] }, content, ctx)).toMatchObject({ ok: false, error: { code: "NOT_DECISION_OWNER" } });
});

it.each([["allow", "key"], ["decline", "key"], ["allow", "clue"], ["decline", "clue"], ["allow", "norman"], ["decline", "norman"]]) ("continues after %s using %s with third-party Box", (answer, payment) => {
  const { state, content } = keyWorldFixture();
  const sword = "artifact_sword_of_saint_jerome", box = "artifact_gate_box", card = "encounter_other_world_07";
  state.players[0]!.investigatorId = "norman_withers"; state.players[0]!.skillImprovements.will = 2;
  content.investigators = { ...content.investigators, norman_withers: baseGameInvestigators.find(i => i.id === "norman_withers")! };
  holdSpell(state, "spell_feed_the_mind_01"); state.players[0]!.artifactIds!.push(sword);
  state.players[1]!.investigatorId = "trish_scarborough"; state.players[1]!.locationId = state.players[0]!.locationId;
  const third = structuredClone(state.players[1]!); third.id = "third"; third.investigatorId = "mark_harrigan"; third.artifactIds = [box]; third.assetIds = []; state.players.push(third);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword && id !== box);
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...content.otherWorldEncounterIds!.filter(id => id !== card)];
  content.conditions = [{ id: "condition_hallucinations_01", kind: "hallucinations", trait: "madness" }]; state.privateState.tokenPoolById["condition:hallucinations"] = ["condition_hallucinations_01"];
  content.clues = [{ id: "clue-0", locationId: "arkham" }]; state.players[0]!.clues = 1; state.privateState.tokenPoolById["held_clues:host"] = ["clue-0"];
  const fail = { ...spellContext, rollDie: () => 1 }, pass = { ...spellContext, rollDie: () => 6 };
  const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
  const choose = (s: typeof state, player: string, options: string[], ctx = fail) => executeCommand(JSON.parse(JSON.stringify(s)), player, { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: options }, content, ctx);
  const start = good(resolveOtherWorldEncounter(state, "host", "gate", content, fail));
  expect(start.activeTest!.dicePool).toBe(content.investigators.norman_withers!.skills.will + 2 + 1);
  const trishOption = `trish-${payment}:0:1`;
  const singleOption = payment === "key" ? "silver-key-discount:0" : payment === "clue" ? "die-0" : "norman-sanity:0";
  const request = good(choose(start, "host", [trishOption]));
  for (const mutate of [
    (s: typeof state) => { s.players[2]!.locationId = "rome"; },
    (s: typeof state) => { s.players[2]!.artifactIds = []; },
    (s: typeof state) => { s.players[2]!.defeated = true; },
    (s: typeof state) => { s.players[0]!.artifactIds!.push(box); },
    (s: typeof state) => { s.activeGateIds = []; },
    (s: typeof state) => { delete s.privateState.silverKeyEncounter; },
  ]) { const changed = structuredClone(request); mutate(changed); const before = structuredClone(changed); let rolls = 0; expect(executeCommand(changed, "guest", { type: "RESOLVE_DECISION", decisionId: changed.pendingDecision!.id, selectedOptionIds: [answer] }, content, { ...fail, rollDie: () => { rolls++; return 1; } }).ok).toBe(false); expect(changed).toEqual(before); expect(rolls).toBe(0); }
  const approved = good(choose(request, "guest", [answer]));
  const roll = good(choose(approved, "host", [answer === "allow" ? trishOption : singleOption], pass));
  expect(roll.privateState.silverKey!.discountUsedRound).toBe(payment === "key" ? 1 : undefined); expect(roll.players[0]!.clues).toBe(payment === "clue" ? 0 : 1);
  expect(roll.players[0]!.sanity).toBe(state.players[0]!.sanity - (payment === "norman" ? 1 : 0));
  if (payment === "clue") expect(roll.privateState.tokenPoolById.clue_discard).toContain("clue-0");
  expect(roll.activeTest!.dice.slice(0, 2)).toEqual(answer === "allow" ? [6, 6] : [6, 1]);
  const strength = good(choose(roll, "host", [], pass)); expect(strength.activeTest!.dicePool).toBe(content.investigators.norman_withers!.skills.strength + 1);
  const done = good(choose(strength, "host", [], pass));
  expect(done.activeGateIds).toEqual([]); expect(done.privateState.deckOrderById.gates).toContain("gate"); expect(done.otherWorldDiscardIds).toEqual([card]); expect(done.players[2]!.clues).toBe(0);
});

it("keeps third-holder Box with Norman Statue unsupported", () => {
  const { state, content } = keyWorldFixture(); state.players[0]!.investigatorId = "norman_withers"; content.investigators = { ...content.investigators, norman_withers: baseGameInvestigators.find(i => i.id === "norman_withers")! }; content.conditions = [{ id: "condition_hallucinations_01", kind: "hallucinations", trait: "madness" }]; state.privateState.tokenPoolById["condition:hallucinations"] = ["condition_hallucinations_01"];
  const box = "artifact_gate_box", sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_07";
  state.players[0]!.artifactIds!.push(sword, "artifact_grotesque_statue");
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword && id !== box && id !== "artifact_grotesque_statue");
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...content.otherWorldEncounterIds!.filter(id => id !== card)];
  content.assets = baseGameAssets; state.players[1]!.assetIds = ["asset_45_automatic"];
  state.players[1]!.investigatorId = "trish_scarborough";
  const third = structuredClone(state.players[1]!); third.id = "third"; third.investigatorId = "mark_harrigan"; third.assetIds = []; third.artifactIds = [box]; state.players.push(third);
  state.players[1]!.locationId = state.players[0]!.locationId; third.locationId = state.players[0]!.locationId;
  const before = structuredClone(state); let rolls = 0;
  const result = resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => { rolls++; return 1; } });
  expect(result.ok).toBe(false); expect(state).toEqual(before); expect(rolls).toBe(0);
});

it.each([[1, 1], [6, 1]] as const)("keeps Gate open after failed test %i/%i", (will, strength) => {
  const { state, content } = keyWorldFixture(); state.players[0]!.investigatorId = "norman_withers"; content.investigators = { ...content.investigators, norman_withers: baseGameInvestigators.find(i => i.id === "norman_withers")! }; content.conditions = [{ id: "condition_hallucinations_01", kind: "hallucinations", trait: "madness" }]; state.privateState.tokenPoolById["condition:hallucinations"] = ["condition_hallucinations_01"];
  const box = "artifact_gate_box", sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_07";
  state.players[0]!.artifactIds!.push(sword);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword && id !== box);
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...content.otherWorldEncounterIds!.filter(id => id !== card)];
  content.assets = baseGameAssets; state.players[1]!.assetIds = ["asset_45_automatic"];
  state.players[1]!.investigatorId = "trish_scarborough";
  const third = structuredClone(state.players[1]!); third.id = "third"; third.investigatorId = "mark_harrigan"; third.assetIds = []; third.artifactIds = [box]; state.players.push(third);
  state.players[1]!.locationId = state.players[0]!.locationId; third.locationId = state.players[0]!.locationId;
  const start = resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => will });
  if (!start.ok) throw new Error(start.error.code);
  let result = executeCommand(start.state, "host", { type: "RESOLVE_DECISION", decisionId: start.state.pendingDecision!.id, selectedOptionIds: [] }, content, { ...spellContext, rollDie: () => strength });
  if (!result.ok) throw new Error(result.error.code);
  while (result.state.pendingDecision) { const current = result.state; result = executeCommand(current, "host", { type: "RESOLVE_DECISION", decisionId: current.pendingDecision!.id, selectedOptionIds: current.pendingDecision!.optionIds.includes("accept") ? ["accept"] : [] }, content, spellContext); if (!result.ok) throw new Error(result.error.code); }
  expect(result.state.activeGateIds).toEqual(["gate"]); expect(result.state.otherWorldDiscardIds).toEqual([card]); expect(result.state.players[0]!.delayed).toBe(true);
  expect((result.state.players[0]!.conditionIds ?? []).includes("condition_hallucinations_01")).toBe(will === 1);
  expect(result.state.players[0]!.health).toBe(state.players[0]!.health - (will === 6 ? 2 : 0));
});
