import { expect, it } from "vitest";
import { executeCommand, resolveOtherWorldEncounter } from "../src/index.js";
import { baseGameInvestigators } from "../../content/src/investigators.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { holdSpell, spellContext } from "./spell-fixtures.js";

it("lets Norman spend a newly gained physical Clue on Lore and close the original Gate", () => {
  const { state, content } = keyWorldFixture();
  state.players[0]!.investigatorId = "norman_withers";
  content.investigators = { ...content.investigators, norman_withers: baseGameInvestigators.find(i => i.id === "norman_withers")! };
  holdSpell(state, "spell_feed_the_mind_01");
  const sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_19";
  state.players[0]!.artifactIds!.push(sword);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword);
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...content.otherWorldEncounterIds!.filter(id => id !== card)];
  content.conditions = [{ id: "condition_paranoia_01", kind: "paranoia", trait: "madness" }];
  state.privateState.tokenPoolById["condition:paranoia"] = ["condition_paranoia_01"];
  content.clues = [{ id: "clue-0", locationId: "arkham" }, { id: "clue-1", locationId: "arkham" }];
  state.privateState.tokenPoolById.clues = ["clue-0", "clue-1"];
  const choose = (s: typeof state, ids: string[], die: number) => executeCommand(structuredClone(s), "host", { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: ids }, content, { ...spellContext, rollDie: () => die });
  const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
  const start = good(resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => 6 }));
  const lore = good(choose(start, [], 1));
  expect(lore.privateState.tokenPoolById["held_clues:host"]).toHaveLength(2);
  const rerolled = good(choose(lore, ["die-0"], 6));
  expect(rerolled.privateState.tokenPoolById["held_clues:host"]).toHaveLength(1);
  expect(rerolled.privateState.tokenPoolById.clue_discard).toHaveLength(1);
  const done = good(choose(rerolled, [], 6));
  expect(done.activeGateIds).toEqual([]);
  expect(done.privateState.deckOrderById.gates).toContain("gate");
  expect(done.otherWorldDiscardIds).toEqual([card]);
});

function setup() {
  const { state, content } = keyWorldFixture();
  state.players[0]!.investigatorId = "norman_withers";
  content.investigators = { ...content.investigators, norman_withers: baseGameInvestigators.find(i => i.id === "norman_withers")! };
  holdSpell(state, "spell_feed_the_mind_01");
  const ids = ["artifact_sword_of_saint_jerome", "artifact_grotesque_statue"];
  state.players[0]!.artifactIds!.push(...ids);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => !ids.includes(id));
  const card = "encounter_other_world_19";
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...content.otherWorldEncounterIds!.filter(id => id !== card)];
  content.conditions = [{ id: "condition_paranoia_01", kind: "paranoia", trait: "madness" }];
  state.privateState.tokenPoolById["condition:paranoia"] = ["condition_paranoia_01"];
  content.clues = [{ id: "clue-0", locationId: "arkham" }, { id: "clue-1", locationId: "arkham" }];
  state.privateState.tokenPoolById.clues = ["clue-0", "clue-1"];
  return { state, content };
}
const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };

it.each(["norman-sanity:0", "silver-key-discount:0"])("uses %s on the second test without consuming gained Clues", option => {
  const { state, content } = setup();
  const choose = (s: typeof state, ids: string[], die: number) => good(executeCommand(structuredClone(s), "host", { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: ids }, content, { ...spellContext, rollDie: () => die }));
  const start = good(resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => 6 }));
  const lore = choose(start, [], 1);
  expect(lore.privateState.tokenPoolById["held_clues:host"]).toHaveLength(2);
  const rolled = choose(lore, [option], 6);
  expect(rolled.privateState.tokenPoolById["held_clues:host"]).toHaveLength(2);
  expect(rolled.players[0]!.sanity).toBe(state.players[0]!.sanity - (option.startsWith("norman") ? 1 : 0));
  expect(rolled.privateState.silverKey!.discountUsedRound).toBe(option.startsWith("silver") ? 1 : undefined);
  const done = choose(rolled, [], 6);
  expect(done.activeGateIds).toEqual([]);
  expect(done.otherWorldDiscardIds).toEqual(["encounter_other_world_19"]);
});

it.each(["accept", "skip"])("resolves failed Influence choice %s and preserves the Gate", choice => {
  const { state, content } = setup();
  const ctx = { ...spellContext, rollDie: () => 1 };
  const choose = (s: typeof state, ids: string[]) => good(executeCommand(structuredClone(s), "host", { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: ids }, content, ctx));
  const start = good(resolveOtherWorldEncounter(state, "host", "gate", content, ctx));
  const offer = choose(start, []);
  const next = choose(offer, [choice]);
  const done = choice === "skip" ? choose(next, ["artifact_grotesque_statue:norman"]) : next;
  expect(!!done.players[0]!.delayed).toBe(choice === "accept");
  expect(done.players[0]!.sanity).toBe(state.players[0]!.sanity - (choice === "skip" ? 1 : 0));
  expect((done.players[0]!.conditionIds ?? []).includes("condition_paranoia_01")).toBe(choice === "skip");
  expect(done.activeGateIds).toEqual(["gate"]);
  expect(done.otherWorldDiscardIds).toEqual(["encounter_other_world_19"]);
});

it.each(["gate", "checkpoint", "sword", "clues", "queue"])("rejects altered %s before spending a newly gained Clue", field => {
  const { state, content } = setup();
  const ctx = { ...spellContext, rollDie: () => 6 };
  const start = good(resolveOtherWorldEncounter(state, "host", "gate", content, ctx));
  const lore = good(executeCommand(start, "host", { type: "RESOLVE_DECISION", decisionId: start.pendingDecision!.id, selectedOptionIds: [] }, content, { ...ctx, rollDie: () => 1 }));
  const changed = structuredClone(lore);
  if (field === "gate") changed.activeGateIds = [];
  if (field === "checkpoint") delete changed.privateState.silverKeyEncounter;
  if (field === "sword") changed.players[0]!.artifactIds = changed.players[0]!.artifactIds!.filter(id => id !== "artifact_sword_of_saint_jerome");
  if (field === "clues") changed.privateState.tokenPoolById["held_clues:host"] = [];
  if (field === "queue") changed.pendingLocationEncounter!.queue = [];
  const before = structuredClone(changed); let rolls = 0;
  expect(executeCommand(changed, "host", { type: "RESOLVE_DECISION", decisionId: changed.pendingDecision!.id, selectedOptionIds: ["die-0"] }, content, { ...ctx, rollDie: () => { rolls++; return 6; } }).ok).toBe(false);
  expect(rolls).toBe(0); expect(changed).toEqual(before);
});

it.each([false, true])("retains Gate and resolves failed Lore with Statue=%s", useStatue => {
  const { state, content } = setup();
  if (!useStatue) { state.players[0]!.artifactIds = state.players[0]!.artifactIds!.filter(id => id !== "artifact_grotesque_statue"); state.privateState.deckOrderById.artifacts!.push("artifact_grotesque_statue"); }
  const choose = (s: typeof state, ids: string[], die: number) => good(executeCommand(structuredClone(s), "host", { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: ids }, content, { ...spellContext, rollDie: () => die }));
  const start = good(resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => 6 }));
  const lore = choose(start, [], 1); const next = choose(lore, [], 1);
  const done = useStatue ? choose(next, ["artifact_grotesque_statue:silver-key"], 1) : next;
  expect(done.players[0]!.sanity).toBe(state.players[0]!.sanity - (useStatue ? 0 : 1));
  expect(done.privateState.tokenPoolById["held_clues:host"]!.slice().sort()).toEqual(["clue-0", "clue-1"]);
  expect(done.activeGateIds).toEqual(["gate"]); expect(done.otherWorldDiscardIds).toEqual(["encounter_other_world_19"]);
  expect(done.privateState.silverKeyEncounter).toBeUndefined();
});

it("rejects Norman with a colocated Trish before drawing or rolling", () => {
  const { state, content } = setup(); state.players[1]!.investigatorId = "trish_scarborough"; state.players[1]!.locationId = state.players[0]!.locationId;
  const before = structuredClone(state); let rolls = 0;
  expect(resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => { rolls++; return 6; } }).ok).toBe(false);
  expect(state).toEqual(before); expect(rolls).toBe(0);
});
