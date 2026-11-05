import { expect, it } from "vitest";
import { executeCommand, resolveOtherWorldEncounter } from "../src/index.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { spellContext } from "./spell-fixtures.js";

it("prevents Yuggoth 10 Sanity loss with the Key and Statue", () => {
  const { state, content } = keyWorldFixture();
  const sword = "artifact_sword_of_saint_jerome", statue = "artifact_grotesque_statue", card = "encounter_other_world_10";
  state.players[0]!.artifactIds!.push(sword, statue);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== statue && id !== sword);
  const deck = state.privateState.deckOrderById["encounter:other_world"]!;
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...deck.filter(id => id !== card)];
  const ctx = { ...spellContext, rollDie: () => 1 };
  const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
  const run = (s: typeof state, actor: string, selectedOptionIds: string[]) => executeCommand(JSON.parse(JSON.stringify(s)), actor, { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds }, content, ctx);
  const first = good(resolveOtherWorldEncounter(state, "host", "gate", content, ctx));
  const second = good(run(first, "host", []));
  const reaction = good(run(second, "host", ["skip"]));
  expect(reaction.pendingDecision!.optionIds).toContain(`${statue}:silver-key`);
  expect(run(reaction, "guest", [`${statue}:silver-key`]).ok).toBe(false);
  const corrupt = structuredClone(reaction); corrupt.activeGateIds = [];
  expect(run(corrupt, "host", [`${statue}:silver-key`]).ok).toBe(false);
  const paid = good(run(reaction, "host", [`${statue}:silver-key`]));
  expect(paid.players[0]!.sanity).toBe(state.players[0]!.sanity);
  expect(paid.privateState.silverKey!.discountUsedRound).toBe(1);
  expect(paid.privateState.usedStatueIds).toContain(statue);
  expect(paid.activeGateIds).toEqual(["gate"]);
  expect(paid.otherWorldDiscardIds).toEqual([card]);
  expect(executeCommand(paid, "host", { type: "RESOLVE_DECISION", decisionId: reaction.pendingDecision!.id, selectedOptionIds: [`${statue}:silver-key`] }, content, ctx).ok).toBe(false);
});

function setup() {
  const { state, content } = keyWorldFixture();
  const sword = "artifact_sword_of_saint_jerome", statue = "artifact_grotesque_statue", card = "encounter_other_world_10";
  state.players[0]!.artifactIds!.push(sword, statue);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== statue && id !== sword);
  const deck = state.privateState.deckOrderById["encounter:other_world"]!;
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...deck.filter(id => id !== card)];
  const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
  const run = (s: typeof state, selectedOptionIds: string[], die = 1) => executeCommand(JSON.parse(JSON.stringify(s)), "host", { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds }, content, { ...spellContext, rollDie: () => die });
  const start = (die = 1) => good(resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => die }));
  return { state, content, statue, card, good, run, start };
}

it("pays Yuggoth 10's Clue cost with the Key without consuming the Statue", () => {
  const { state, statue, card, good, run, start } = setup();
  const cost = good(run(start(), []));
  const done = good(run(cost, ["accept-silver-key"]));
  expect(done.players[0]!.sanity).toBe(state.players[0]!.sanity);
  expect(done.privateState.silverKey!.discountUsedRound).toBe(1);
  expect(done.privateState.usedStatueIds ?? []).not.toContain(statue);
  expect(done.activeGateIds).toEqual(["gate"]); expect(done.otherWorldDiscardIds).toEqual([card]);
});

it.each([1, 6])("handles successful Influence and Lore roll %i", (die) => {
  const { state, statue, card, good, run, start } = setup();
  const lore = good(run(start(6), [], die));
  let done = good(run(lore, []));
  if (die === 1) {
    expect(done.pendingDecision!.optionIds).toContain(`${statue}:silver-key`);
    done = good(run(done, [`${statue}:silver-key`]));
    expect(done.players[0]!.sanity).toBe(state.players[0]!.sanity);
    expect(done.activeGateIds).toEqual(["gate"]);
  } else { expect(done.activeGateIds).toEqual([]); expect(done.privateState.deckOrderById.gates).toEqual(["gate"]); }
  expect(done.otherWorldDiscardIds).toEqual([card]);
});

it("rejects altered card content and restored queue before any effect", () => {
  const { state, content, good, run, start } = setup();
  const cost = good(run(start(), []));
  const corrupt = structuredClone(cost);
  corrupt.pendingLocationEncounter!.queue.push({ kind: "effects", effects: [{ kind: "health", amount: 1 }] });
  expect(run(corrupt, ["skip"]).ok).toBe(false);
  content.otherWorldEncounters = content.otherWorldEncounters!.map(c => c.id === "encounter_other_world_10" ? { ...c, sections: { initial: { kind: "effects", effects: [] } } } : c);
  expect(run(cost, ["skip"]).ok).toBe(false);
  let rolls = 0;
  const result = resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => { rolls++; return 1; } });
  expect(result.ok).toBe(false); if (!result.ok) expect(result.error.code).toBe("ENCOUNTER_UNSUPPORTED");
  expect(rolls).toBe(0);
});


it.each(["norman_withers", "trish_scarborough"])("rejects unverified investigator %s before rolling", investigatorId => {
  const { state, content } = setup();
  state.players[0]!.investigatorId = investigatorId;
  let rolls = 0;
  const result = resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => { rolls++; return 1; } });
  expect(result.ok).toBe(false);
  expect(rolls).toBe(0);
});
it.each(["cost", "reaction"])("rejects altered %s checkpoint state", stage => {
  for (const field of ["clue", "sword", "statue", "checkpoint", "gate"]) {
    const { state, statue, good, run, start } = setup();
    const cost = good(run(start(), []));
    const current = stage === "cost" ? cost : good(run(cost, ["skip"]));
    if (field === "clue") current.players[0]!.clues++;
    if (field === "sword" || field === "statue") current.players[0]!.artifactIds = current.players[0]!.artifactIds!.filter(id => id !== (field === "sword" ? "artifact_sword_of_saint_jerome" : statue));
    if (field === "checkpoint") delete current.privateState.silverKeyEncounter;
    if (field === "gate") current.activeGateIds = [];
    const before = structuredClone(current);
    expect(run(current, stage === "cost" ? ["skip"] : [`${statue}:silver-key`]).ok).toBe(false);
    expect(current).toEqual(before);
  }
});

it.each(["cost", "statue", "decline"])("handles physical Clue and %s choice", choice => {
  const { state, content, statue, card, good, run, start } = setup();
  content.clues = [{ id: "clue-0", locationId: "arkham" }];
  state.players[0]!.clues = 1;
  state.privateState.tokenPoolById["held_clues:host"] = ["clue-0"];
  state.privateState.silverKey!.discountUsedRound = 1;
  const cost = good(run(start(), []));
  const next = good(run(cost, [choice === "cost" ? "accept" : "skip"]));
  const done = choice === "cost" ? next : good(run(next, [choice === "statue" ? statue : "skip"]));
  expect(done.players[0]!.sanity).toBe(state.players[0]!.sanity - (choice === "decline" ? 2 : 0));
  expect(done.players[0]!.clues).toBe(choice === "decline" ? 1 : 0);
  if (choice !== "decline") expect(done.privateState.tokenPoolById.clue_discard).toContain("clue-0");
  expect(done.activeGateIds).toEqual(["gate"]);
  expect(done.otherWorldDiscardIds).toEqual([card]);
});

it.each(["peer-trish", "owner-glass", "owner-box", "peer-glass"])("rejects %s before rolling", variant => {
  const { state, content } = setup();
  const peer = state.players[1]!;
  if (variant.startsWith("peer")) { peer.locationId = state.players[0]!.locationId; peer.artifactIds = []; peer.investigatorId = variant === "peer-trish" ? "trish_scarborough" : "mark_harrigan"; }
  const artifact = variant.endsWith("glass") ? "artifact_glass_of_mortlan" : "artifact_gate_box";
  if (variant !== "peer-trish") {
    const holder = variant.startsWith("peer") ? peer : state.players[0]!;
    holder.artifactIds!.push(artifact);
    state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== artifact);
  }
  const before = structuredClone(state); let rolls = 0;
  const result = resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => { rolls++; return 1; } });
  expect(result.ok).toBe(false); if (!result.ok) expect(result.error.code).toBe("ENCOUNTER_UNSUPPORTED");
  expect(rolls).toBe(0); expect(state).toEqual(before);
});
