import { expect, it } from "vitest";
import { executeCommand, resolveOtherWorldEncounter } from "../src/index.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { spellContext } from "./spell-fixtures.js";

it("lets peer Trish approve a physical Clue reroll before the Key pays for Statue protection in Yuggoth 10", () => {
  const { state, content } = keyWorldFixture();
  const sword = "artifact_sword_of_saint_jerome", statue = "artifact_grotesque_statue", card = "encounter_other_world_10";
  state.players[0]!.artifactIds!.push(sword, statue);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword && id !== statue);
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...content.otherWorldEncounterIds!.filter(id => id !== card)];
  state.players[1]!.investigatorId = "trish_scarborough"; state.players[1]!.locationId = state.players[0]!.locationId;
  content.clues = [{ id: "clue-0", locationId: "arkham" }]; state.players[0]!.clues = 1; state.privateState.tokenPoolById["held_clues:host"] = ["clue-0"];
  const ctx = { ...spellContext, rollDie: () => 1 };
  const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
  const choose = (s: typeof state, actor: string, options: string[]) => executeCommand(s, actor, { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: options }, content, ctx);
  const first = good(resolveOtherWorldEncounter(state, "host", "gate", content, ctx));
  const consent = good(choose(first, "host", ["trish-clue:0:1"]));
  expect(consent.pendingDecision!.playerId).toBe("guest");
  expect(choose(consent, "host", ["allow"]).ok).toBe(false);
  const approved = good(choose(JSON.parse(JSON.stringify(consent)), "guest", ["allow"]));
  const rolled = good(choose(approved, "host", ["trish-clue:0:1"]));
  expect(rolled.privateState.tokenPoolById.clue_discard).toContain("clue-0");
  const cost = good(choose(rolled, "host", []));
  const reaction = good(choose(cost, "host", ["skip"]));
  expect(reaction.pendingDecision!.optionIds).toContain(`${statue}:silver-key`);
  const done = good(choose(reaction, "host", [`${statue}:silver-key`]));
  expect(done.players[0]!.sanity).toBe(state.players[0]!.sanity);
  expect(done.privateState.usedStatueIds).toContain(statue);
  expect(done.activeGateIds).toEqual(["gate"]);
  expect(done.otherWorldDiscardIds).toEqual([card]);
});

it.each(["consent", "reaction"])("rejects altered bindings at the %s decision", stage => {
  for (const field of ["gate", "clue", "sword", "statue", "peer", "checkpoint"]) {
    const { state, content } = keyWorldFixture();
    const sword = "artifact_sword_of_saint_jerome", statue = "artifact_grotesque_statue", card = "encounter_other_world_10";
    state.players[0]!.artifactIds!.push(sword, statue);
    state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword && id !== statue);
    state.privateState.deckOrderById["encounter:other_world"] = [card, ...content.otherWorldEncounterIds!.filter(id => id !== card)];
    state.players[1]!.investigatorId = "trish_scarborough"; state.players[1]!.locationId = state.players[0]!.locationId;
    content.clues = [{ id: "clue-0", locationId: "arkham" }]; state.players[0]!.clues = 1; state.privateState.tokenPoolById["held_clues:host"] = ["clue-0"];
    const ctx = { ...spellContext, rollDie: () => 1 };
    const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
    const choose = (s: typeof state, actor: string, options: string[]) => executeCommand(s, actor, { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: options }, content, ctx);
    const consent = good(choose(good(resolveOtherWorldEncounter(state, "host", "gate", content, ctx)), "host", ["trish-clue:0:1"]));
    let current = consent;
    if (stage === "reaction") {
      const approved = good(choose(current, "guest", ["allow"]));
      const rolled = good(choose(approved, "host", ["trish-clue:0:1"]));
      current = good(choose(good(choose(rolled, "host", [])), "host", ["skip"]));
    }
    if (field === "gate") current.activeGateIds = [];
    if (field === "clue") current.players[0]!.clues++;
    if (field === "sword" || field === "statue") current.players[0]!.artifactIds = current.players[0]!.artifactIds!.filter(id => id !== (field === "sword" ? sword : statue));
    if (field === "peer") current.players[1]!.locationId = "rome";
    if (field === "checkpoint") delete current.privateState.silverKeyEncounter;
    const before = structuredClone(current);
    expect(choose(current, stage === "consent" ? "guest" : "host", [stage === "consent" ? "allow" : `${statue}:silver-key`]).ok).toBe(false);
    expect(current).toEqual(before);
  }
});

it("closes and conserves the Gate after peer Trish approves two rerolled dice and both tests succeed", () => {
  const { state, content } = keyWorldFixture();
  const sword = "artifact_sword_of_saint_jerome", statue = "artifact_grotesque_statue", card = "encounter_other_world_10";
  state.players[0]!.artifactIds!.push(sword, statue);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword && id !== statue);
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...content.otherWorldEncounterIds!.filter(id => id !== card)];
  state.players[1]!.investigatorId = "trish_scarborough"; state.players[1]!.locationId = state.players[0]!.locationId;
  content.clues = [{ id: "clue-0", locationId: "arkham" }]; state.players[0]!.clues = 1; state.privateState.tokenPoolById["held_clues:host"] = ["clue-0"];
  const fail = { ...spellContext, rollDie: () => 1 }, success = { ...spellContext, rollDie: () => 6 };
  const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
  const choose = (s: typeof state, actor: string, options: string[], ctx = fail) => executeCommand(s, actor, { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: options }, content, ctx);
  const first = good(resolveOtherWorldEncounter(state, "host", "gate", content, fail));
  const consent = good(choose(first, "host", ["trish-clue:0:1"]));
  const approved = good(choose(consent, "guest", ["allow"]));
  const rolled = good(choose(approved, "host", ["trish-clue:0:1"], success));
  expect(rolled.activeTest!.dice.slice(0, 2)).toEqual([6, 6]);
  const second = good(choose(rolled, "host", [], success));
  const done = good(choose(second, "host", [], success));
  expect(done.activeGateIds).toEqual([]);
  expect(done.privateState.deckOrderById.gates).toEqual(["gate"]);
  expect(done.otherWorldDiscardIds).toEqual([card]);
  expect(done.privateState.tokenPoolById.clue_discard).toEqual(["clue-0"]);
});
