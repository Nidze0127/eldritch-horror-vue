import { expect, it } from "vitest";
import { executeCommand, resolveOtherWorldEncounter } from "../src/index.js";
import { baseGameInvestigators } from "../../content/src/investigators.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { spellContext } from "./spell-fixtures.js";

it("lets Norman use Sanity with peer Trish consent and the Key for Statue prevention", () => {
  const { state, content } = keyWorldFixture();
  const sword = "artifact_sword_of_saint_jerome", statue = "artifact_grotesque_statue", card = "encounter_other_world_17";
  state.players[0]!.investigatorId = "norman_withers"; content.investigators = { ...content.investigators, norman_withers: baseGameInvestigators.find(i => i.id === "norman_withers")! }; state.players[1]!.investigatorId = "trish_scarborough"; state.players[1]!.locationId = state.players[0]!.locationId;
  state.players[0]!.artifactIds!.push(sword, statue);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword && id !== statue);
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...content.otherWorldEncounterIds!.filter(id => id !== card)];
  content.clues = [{ id: "clue-0", locationId: "arkham" }]; state.players[0]!.clues = 1; state.privateState.tokenPoolById["held_clues:host"] = ["clue-0"];
  const fail = { ...spellContext, rollDie: () => 1 }, success = { ...spellContext, rollDie: () => 6 };
  const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
  const choose = (s: typeof state, options: string[], ctx = success) => good(executeCommand(s, "host", { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: options }, content, ctx));
  const start = good(resolveOtherWorldEncounter(state, "host", "gate", content, fail));
  const consent = choose(start, ["trish-norman:0:1"]);
  expect(consent.pendingDecision!.playerId).toBe("guest");
  expect(consent.privateState.tokenPoolById["held_clues:host"]).toEqual(["clue-0"]);
  const approvedResult = executeCommand(consent, "guest", { type: "RESOLVE_DECISION", decisionId: consent.pendingDecision!.id, selectedOptionIds: ["allow"] }, content, fail);
  expect(executeCommand(consent, "host", { type: "RESOLVE_DECISION", decisionId: consent.pendingDecision!.id, selectedOptionIds: ["allow"] }, content, fail)).toMatchObject({ ok: false, error: { code: "NOT_DECISION_OWNER" } });
  const approved = good(approvedResult);
  const rolled = choose(approved, ["trish-norman:0:1"]);
  expect(rolled.activeTest!.dice.slice(0, 2)).toEqual([6, 6]);
  expect(rolled.players[0]!.sanity).toBe(state.players[0]!.sanity - 1);
  const second = choose(rolled, [], fail);
  const reaction = choose(second, [], fail);
  expect(reaction.pendingDecision!.optionIds).toContain(`${statue}:silver-key`);
  const done = choose(reaction, [`${statue}:silver-key`]);
  expect(done.players[0]!.sanity).toBe(state.players[0]!.sanity - 1);
  expect(done.privateState.silverKey!.discountUsedRound).toBe(1);
  expect(done.privateState.tokenPoolById["held_clues:host"]).toEqual(["clue-0"]);
  expect(done.activeGateIds).toEqual(["gate"]); expect(done.otherWorldDiscardIds).toEqual([card]);
});
it.each(["allow", "decline"])("spends Norman Sanity only after peer %s and owner confirmation", answer => {
 const { state, content } = keyWorldFixture();
 state.players[0]!.investigatorId = "norman_withers"; state.players[0]!.skillImprovements.will = 2;
 content.investigators = { ...content.investigators, norman_withers: baseGameInvestigators.find(i => i.id === "norman_withers")! };
 const sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_17";
 state.players[0]!.artifactIds!.push(sword, "artifact_grotesque_statue"); state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword && id !== "artifact_grotesque_statue");
 state.privateState.deckOrderById["encounter:other_world"] = [card, ...content.otherWorldEncounterIds!.filter(id => id !== card)];
 state.players[1]!.investigatorId = "trish_scarborough"; state.players[1]!.locationId = state.players[0]!.locationId;
 const fail = { ...spellContext, rollDie: () => 1 }, pass = { ...spellContext, rollDie: () => 6 };
 const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
 const choose = (s: typeof state, player: string, options: string[], ctx = fail) => executeCommand(s, player, { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: options }, content, ctx);
 const start = good(resolveOtherWorldEncounter(state, "host", "gate", content, fail)); const consent = good(choose(start, "host", ["trish-norman:0:1"]));
 expect(consent.players[0]!.sanity).toBe(state.players[0]!.sanity); expect(consent.players[0]!.clues).toBe(state.players[0]!.clues); expect(consent.activeTest!.dice).toEqual(start.activeTest!.dice);
 const approved = good(choose(consent, "guest", [answer])); expect(approved.players[0]!.sanity).toBe(state.players[0]!.sanity);
 const option = answer === "allow" ? "trish-norman:0:1" : "norman-sanity:0";
 for (const mutate of [
  (s: typeof state) => { s.activeGateIds = []; },
  (s: typeof state) => { s.players[1]!.locationId = "rome"; },
  (s: typeof state) => { s.players[0]!.artifactIds = s.players[0]!.artifactIds!.filter(id => id !== sword && id !== "artifact_grotesque_statue"); },
  (s: typeof state) => { s.players[0]!.artifactIds = s.players[0]!.artifactIds!.filter(id => id !== "artifact_grotesque_statue"); },
  (s: typeof state) => { delete s.privateState.silverKeyEncounter; },
 ]) {
  const changed = structuredClone(approved); mutate(changed); const before = structuredClone(changed); let rolls = 0;
  expect(choose(changed, "host", [option], { ...fail, rollDie: () => { rolls++; return 1; } }).ok).toBe(false);
  expect(rolls).toBe(0); expect(changed).toEqual(before);
 }
 const rolled = good(choose(approved, "host", [option], pass));
 expect(rolled.players[0]!.sanity).toBe(state.players[0]!.sanity - 1); expect(rolled.activeTest!.dice.slice(0, 2)).toEqual(answer === "allow" ? [6, 6] : [6, 1]);
 expect(rolled.privateState.silverKey!.discountUsedRound).toBeUndefined();
 expect(rolled.pendingDecision!.optionIds.some(id => id.startsWith("norman-sanity:") || id.startsWith("trish-norman:"))).toBe(false);
 const second = good(choose(rolled, "host", [], pass)); const done = good(choose(second, "host", [], pass));
 expect(done.activeGateIds).toEqual([]); expect(done.privateState.deckOrderById.gates).toContain("gate"); expect(done.otherWorldDiscardIds).toEqual([card]);
});

it.each(["available", "exhausted"])("handles Norman's last Sanity with peer Trish when the Key discount is %s", mode => {
  const { state, content } = keyWorldFixture();
  const sword = "artifact_sword_of_saint_jerome", statue = "artifact_grotesque_statue", card = "encounter_other_world_17";
  state.players[0]!.investigatorId = "norman_withers"; state.players[0]!.sanity = 1;
  if (mode === "exhausted") state.privateState.silverKey!.discountUsedRound = state.turnNumber;
  content.investigators = { ...content.investigators, norman_withers: baseGameInvestigators.find(i => i.id === "norman_withers")! };
  state.players[1]!.investigatorId = "trish_scarborough"; state.players[1]!.locationId = state.players[0]!.locationId;
  state.players[0]!.artifactIds!.push(sword, statue);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword && id !== statue);
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...content.otherWorldEncounterIds!.filter(id => id !== card)];
  const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
  const ctx = { ...spellContext, rollDie: () => 1 };
  const choose = (s: typeof state, options: string[]) => good(executeCommand(s, "host", { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: options }, content, ctx));
  const first = good(resolveOtherWorldEncounter(state, "host", "gate", content, { ...ctx, rollDie: () => 6 }));
  expect(first.pendingDecision!.optionIds.some(id => id.startsWith("trish-norman:") || id.startsWith("norman-sanity:"))).toBe(false);
  if (mode === "available") expect(first.pendingDecision!.optionIds).toContain("trish-key:0:1");
  const lore = choose(first, []); const reaction = choose(lore, []);
  if (mode === "available") {
    expect(reaction.pendingDecision!.optionIds).not.toContain(`${statue}:norman`);
    expect(reaction.pendingDecision!.optionIds).toContain(`${statue}:silver-key`);
    const done = choose(reaction, [`${statue}:silver-key`]);
    expect(done.players[0]!.sanity).toBe(1); expect(done.players[0]!.defeated).not.toBe(true);
    expect(done.privateState.silverKey!.discountUsedRound).toBe(state.turnNumber);
    expect(done.privateState.tokenPoolById["held_clues:host"] ?? []).toEqual([]);
    expect(done.activeGateIds).toEqual(["gate"]); expect(done.otherWorldDiscardIds).toEqual([card]);
  } else {
    expect(reaction.players[0]!.defeated).toBe(true);
    expect(reaction.privateState.usedStatueIds ?? []).not.toContain(statue);
    expect(reaction.activeGateIds).toContain("gate"); expect(reaction.otherWorldDiscardIds).toEqual([card]);
  }
});
