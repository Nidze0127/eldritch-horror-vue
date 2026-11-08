import { baseGameInvestigators } from "../../content/src/investigators.js";
import { holdSpell } from "./spell-fixtures.js";
import { expect, it } from "vitest";
import { executeCommand, resolveOtherWorldEncounter } from "../src/index.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { spellContext } from "./spell-fixtures.js";

it("allows the Statue with Sword to prevent the failed Lore loss on Other World 17", () => {
  const { state, content } = keyWorldFixture();
  const statue = "artifact_grotesque_statue", sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_17";
  state.players[0]!.artifactIds!.push(statue, sword);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== statue && id !== sword);
  const deck = state.privateState.deckOrderById["encounter:other_world"]!;
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...deck.filter(id => id !== card)];
  const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
  const run = (s: typeof state, selectedOptionIds: string[], die: number) => executeCommand(JSON.parse(JSON.stringify(s)), "host", { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds }, content, { ...spellContext, rollDie: () => die });
  const initial = good(resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => 6 }));
  const lore = good(run(initial, [], 1));
  const reaction = good(run(lore, [], 1));
  expect(reaction.pendingDecision!.optionIds).toContain(`${statue}:silver-key`);
  const foreign = executeCommand(JSON.parse(JSON.stringify(reaction)), "guest", { type: "RESOLVE_DECISION", decisionId: reaction.pendingDecision!.id, selectedOptionIds: [`${statue}:silver-key`] }, content, { ...spellContext, rollDie: () => 1 });
  expect(foreign.ok).toBe(false);
  for (const field of ["sword", "statue", "seal", "gate"]) {
    const bad = structuredClone(reaction);
    if (field === "sword" || field === "statue") bad.players[0]!.artifactIds = bad.players[0]!.artifactIds!.filter(id => id !== (field === "sword" ? sword : statue));
    if (field === "seal") delete bad.privateState.silverKeyEncounter;
    if (field === "gate") bad.activeGateIds = [];
    const before = structuredClone(bad);
    expect(run(bad, [`${statue}:silver-key`], 1).ok).toBe(false);
    expect(bad).toEqual(before);
  }
  const done = good(run(reaction, [`${statue}:silver-key`], 1));
  expect(done.privateState.silverKey!.discountUsedRound).toBe(1);
  expect(done.privateState.usedStatueIds).toContain(statue);
  expect(executeCommand(done, "host", { type: "RESOLVE_DECISION", decisionId: reaction.pendingDecision!.id, selectedOptionIds: [`${statue}:silver-key`] }, content, spellContext).ok).toBe(false);
  expect(done.players[0]!.sanity).toBe(state.players[0]!.sanity);
  expect(done.activeGateIds).toEqual(["gate"]);
  expect(done.otherWorldDiscardIds).toEqual([card]);
});

it.each(["pass-close", "fail-close", "health", "tamper"])("resolves Lost Carcosa 17 with Sword and Statue %s safely", branch => {
  const { state, content } = keyWorldFixture();
  const statue = "artifact_grotesque_statue", sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_17";
  state.players[0]!.artifactIds!.push(statue, sword);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== statue && id !== sword);
  const deck = state.privateState.deckOrderById["encounter:other_world"]!;
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...deck.filter(id => id !== card)];
  const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
  const run = (s: typeof state, die: number) => executeCommand(JSON.parse(JSON.stringify(s)), "host", { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: [] }, content, { ...spellContext, rollDie: () => die });
  const first = good(resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => branch === "pass-close" || branch === "tamper" ? 6 : 1 }));
  const lore = good(run(first, branch === "health" ? 1 : 6));
  if (branch === "tamper") {
    lore.pendingLocationEncounter!.queue.push({ kind: "effects", effects: [{ kind: "health", amount: 1 }] });
    expect(run(lore, 6).ok).toBe(false);
    content.otherWorldEncounters = content.otherWorldEncounters!.map(c => c.id === card ? { ...c, sections: { initial: { kind: "effects", effects: [] } } } : c);
    let rolls = 0;
    expect(resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => { rolls++; return 1; } }).ok).toBe(false);
    expect(rolls).toBe(0);
    return;
  }
  const done = good(run(lore, 1));
  expect(done.otherWorldDiscardIds).toEqual([card]);
  if (branch === "health") {
    expect(done.players[0]!.health).toBe(state.players[0]!.health - 2);
    expect(done.pendingDecision).toBeUndefined();
    expect(done.activeGateIds).toEqual(["gate"]);
    expect(done.privateState.usedStatueIds ?? []).not.toContain(statue);
  } else {
    expect(done.activeGateIds).toEqual([]);
    expect(done.privateState.deckOrderById.gates).toContain("gate");
  }
});

it.each(["die-0", "silver-key-discount:0", "silver-key-reroll:0"])("with Statue uses %s and rejects corrupted checkpoint before RNG", payment => {
  const { state, content } = keyWorldFixture();
  const statue = "artifact_grotesque_statue", sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_17";
  state.players[0]!.artifactIds!.push(sword, statue);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword && id !== statue);
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== card)];
  content.clues = [{ id: "clue-0", locationId: "arkham" }]; state.players[0]!.clues = 1; state.privateState.tokenPoolById["held_clues:host"] = ["clue-0"];
  const start = resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => 1 });
  if (!start.ok) throw new Error(start.error.code);
  const command = { type: "RESOLVE_DECISION" as const, decisionId: start.state.pendingDecision!.id, selectedOptionIds: [payment] };
  for (const field of ["gate", "sword", "statue", "clue", "queue", "seal"]) {
    const bad = structuredClone(start.state);
    if (field === "gate") bad.activeGateIds = [];
    if (field === "sword") bad.players[0]!.artifactIds = bad.players[0]!.artifactIds!.filter(id => id !== sword);
    if (field === "statue") bad.players[0]!.artifactIds = bad.players[0]!.artifactIds!.filter(id => id !== statue);
    if (field === "clue") bad.privateState.tokenPoolById["held_clues:host"] = [];
    if (field === "queue") bad.pendingLocationEncounter!.queue = [];
    if (field === "seal") delete bad.privateState.silverKeyEncounter;
    const before = structuredClone(bad); let rolls = 0;
    expect(executeCommand(bad, "host", command, content, { ...spellContext, rollDie: () => { rolls++; return 6; } }).ok).toBe(false);
    expect(bad).toEqual(before); expect(rolls).toBe(0);
  }
  expect(executeCommand(start.state, "guest", command, content, spellContext).ok).toBe(false);
  const paid = executeCommand(JSON.parse(JSON.stringify(start.state)), "host", command, content, { ...spellContext, rollDie: () => 6 });
  if (!paid.ok) throw new Error(paid.error.code);
  expect(paid.state.players[0]!.clues).toBe(payment === "die-0" ? 0 : 1);
  expect(paid.state.privateState.tokenPoolById.clue_discard ?? []).toEqual(payment === "die-0" ? ["clue-0"] : []);
  expect(paid.state.privateState.silverKey!.discountUsedRound).toBe(payment === "silver-key-discount:0" ? 1 : undefined);
});


it.each(["duplicate-statue", "peer-trish", "self-trish", "norman", "foreign", "duplicate-sword", "altered-tree"])("rejects unsupported %s with Statue before RNG", variant => {
  const { state, content } = keyWorldFixture();
  const statue = "artifact_grotesque_statue", sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_17";
  state.players[0]!.artifactIds!.push(sword, statue);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword && id !== statue);
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== card)];
  if (variant === "duplicate-statue") state.privateState.deckOrderById.artifacts!.push(statue);
  if (variant === "peer-trish") { state.players[1]!.investigatorId = "trish_scarborough"; state.players[1]!.locationId = state.players[0]!.locationId; }
  if (variant === "self-trish") state.players[0]!.investigatorId = "trish_scarborough";
  if (variant === "norman") { state.players[0]!.investigatorId = "norman_withers"; content.investigators = { ...content.investigators, norman_withers: baseGameInvestigators.find(i => i.id === "norman_withers")! }; holdSpell(state, "spell_feed_the_mind_01"); }
  if (variant === "foreign") { state.players[1]!.locationId = state.players[0]!.locationId; state.players[1]!.artifactIds = ["artifact_ruby_of_rlyeh"]; state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== "artifact_ruby_of_rlyeh"); }
  if (variant === "duplicate-sword") state.privateState.deckOrderById.artifacts!.push(sword);
  if (variant === "altered-tree") content.otherWorldEncounters = content.otherWorldEncounters!.map(c => c.id === card ? JSON.parse(JSON.stringify(c).replace('"amount":-2', '"amount":-1')) : c);
  const before = structuredClone(state); let rolls = 0;
  const result = resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => { rolls++; return 6; } });
  expect(result.ok).toBe(false); if (!result.ok) expect(result.error.code).toBe(variant === "duplicate-sword" || variant === "duplicate-statue" ? "ENCOUNTER_CONTENT_MISSING" : "ENCOUNTER_UNSUPPORTED");
  expect(state).toEqual(before); expect(rolls).toBe(0);
});

it("spends the physical Clue at the Statue reaction after the Key discount was used", () => {
  const { state, content } = keyWorldFixture();
  const statue = "artifact_grotesque_statue", sword = "artifact_sword_of_saint_jerome", card = "encounter_other_world_17";
  state.players[0]!.artifactIds!.push(statue, sword);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== statue && id !== sword);
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(id => id !== card)];
  content.clues = [{ id: "clue-0", locationId: "arkham" }]; state.players[0]!.clues = 1; state.privateState.tokenPoolById["held_clues:host"] = ["clue-0"];
  state.privateState.silverKey!.discountUsedRound = state.turnNumber;
  const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
  const run = (s: typeof state, selectedOptionIds: string[], die: number) => executeCommand(JSON.parse(JSON.stringify(s)), "host", { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds }, content, { ...spellContext, rollDie: () => die });
  const first = good(resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => 6 }));
  const lore = good(run(first, [], 1)); const reaction = good(run(lore, [], 1));
  expect(reaction.pendingDecision!.optionIds).toContain(statue);
  const bad = structuredClone(reaction); bad.privateState.tokenPoolById["held_clues:host"] = [];
  const before = structuredClone(bad); expect(run(bad, [statue], 1).ok).toBe(false); expect(bad).toEqual(before);
  const done = good(run(reaction, [statue], 1));
  expect(done.players[0]!.clues).toBe(0); expect(done.privateState.tokenPoolById.clue_discard).toContain("clue-0");
  expect(done.players[0]!.sanity).toBe(state.players[0]!.sanity);
  expect(executeCommand(done, "host", { type: "RESOLVE_DECISION", decisionId: reaction.pendingDecision!.id, selectedOptionIds: [statue] }, content, spellContext).ok).toBe(false);
});
