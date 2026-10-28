import { describe, expect, it } from "vitest";
import { baseGameArtifacts } from "../../content/src/artifacts.js";
import { baseGameOtherWorldEncounterRules } from "../../content/src/other-world-encounter-rules.js";
import { executeCommand, resolveOtherWorldEncounter, type CommandResult, type GameContent, type GameState } from "../src/index.js";
import { spellContent, spellContext, spellState } from "./spell-fixtures.js";
const key = "artifact_the_silver_key", card = "encounter_other_world_02";
export function keyWorldFixture() {
  const content: GameContent = { ...spellContent, assets: [], artifacts: baseGameArtifacts, clues: [],
    gates: [{ id: "gate", locationId: "arkham", omenSymbol: "eclipse" }],
    otherWorldEncounterIds: baseGameOtherWorldEncounterRules.map(c => c.id), otherWorldEncounters: baseGameOtherWorldEncounterRules };
  const state = spellState(); state.phase = "encounter"; state.turnNumber = 1;
  state.players[0]!.investigatorId = "mark_harrigan"; state.players[0]!.artifactIds = [key];
  state.activeGateIds = ["gate"]; state.discardedGateIds = [];
  state.privateState.silverKey = { schemaVersion: 1, round: 1 };
  state.privateState.deckOrderById.artifacts = baseGameArtifacts.filter(c => c.id !== key).map(c => c.id);
  state.privateState.deckOrderById.gates = [];
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...content.otherWorldEncounterIds!.filter(id => id !== card)];
  state.privateState.tokenPoolById["held_clues:host"] = []; state.privateState.tokenPoolById["held_clues:guest"] = []; state.privateState.tokenPoolById.clues = []; return { state, content };
}
function good(r: CommandResult) { if (!r.ok) throw new Error(`${r.error.code}: ${r.error.message}`); return r; }
function choose(s: GameState, content: GameContent, option?: string, owner = "host", die = 1) {
  return executeCommand(JSON.parse(JSON.stringify(s)), owner, { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: option ? [option] : [] }, content, { ...spellContext, rollDie: () => die });
}
describe("Silver Key Other World", () => {
  it("offers independent free and discount rerolls with zero Clues, renewing only the free reroll on the next test", () => {
    const { state, content } = keyWorldFixture();
    const first = good(resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => 1 })).state;
    expect(first.pendingDecision?.optionIds).toContain("silver-key-reroll:0");
    expect(first.pendingDecision?.optionIds).toContain("silver-key-discount:0");
    const free = good(choose(first, content, "silver-key-reroll:0")).state;
    expect(free.pendingDecision?.optionIds).not.toContain("silver-key-reroll:0");
    expect(free.privateState.silverKey?.discountUsedRound).toBeUndefined();
    expect(choose(free, content, "silver-key-reroll:0").ok).toBe(false);
    const discount = good(choose(free, content, "silver-key-discount:0", "host", 6)).state;
    expect(discount.privateState.silverKey?.discountUsedRound).toBe(1);
    const second = discount;
    expect(second.activeGateIds).toEqual([]); expect(second.privateState.deckOrderById.gates).toEqual(["gate"]);
    expect(second.pendingDecision?.optionIds).toContain("silver-key-reroll:0");
    expect(second.pendingDecision?.optionIds).not.toContain("silver-key-discount:0");
    const done = good(choose(second, content, "silver-key-reroll:0")).state;
    expect(done.pendingLocationEncounter).toBeUndefined(); expect(done.otherWorldDiscardIds).toEqual([card]);
    expect(done.privateState.deckOrderById["encounter:other_world"]).not.toContain(card);
    expect(done.privateState.silverKeyEncounter).toBeUndefined();
  });
  it.each(["dice", "gate", "queue", "usage", "seal", "test", "source", "free-use"])("rejects corrupted %s after JSON restoration without RNG", field => {
    const { state, content } = keyWorldFixture();
    const pending = good(resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => 1 })).state;
    const s = JSON.parse(JSON.stringify(pending)) as GameState;
    if (field === "free-use") s.activeTest!.silverKeyRerollUsed = true;
    if (field === "dice") s.activeTest!.dice[0] = 6;
    if (field === "gate") s.activeGateIds = [];
    if (field === "queue") s.pendingLocationEncounter!.queue = [];
    if (field === "usage") s.privateState.silverKey!.discountUsedRound = 1;
    if (field === "seal") delete s.privateState.silverKeyEncounter;
    if (field === "test") { delete s.activeTest; delete s.privateState.silverKeyEncounter; }
    if (field === "source") { s.players[0]!.artifactIds = []; s.privateState.deckOrderById.artifacts!.push(key); delete s.privateState.silverKey; delete s.privateState.silverKeyEncounter; }
    const snapshot = structuredClone(s); let rolls = 0;
    expect(executeCommand(s, "host", { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: [] }, content, { ...spellContext, rollDie: () => { rolls++; return 6; } }).ok).toBe(false);
    expect(rolls).toBe(0); expect(s).toEqual(snapshot);
  });
  it("declines without spending usage, rejects peers, and consumes a real Clue independently", () => {
    const { state, content } = keyWorldFixture(); content.clues = [{ id: "clue", locationId: "arkham" }];
    state.players[0]!.clues = 1; state.privateState.tokenPoolById["held_clues:host"] = ["clue"];
    const pending = good(resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => 1 })).state;
    expect(choose(pending, content, "silver-key-reroll:0", "guest").ok).toBe(false);
    const paid = good(choose(pending, content, "die-0")).state;
    expect(paid.players[0]!.clues).toBe(0); expect(paid.privateState.tokenPoolById.clue_discard).toEqual(["clue"]);
    expect(paid.privateState.silverKey?.discountUsedRound).toBeUndefined();
    expect(paid.pendingDecision?.optionIds).toContain("silver-key-reroll:0");
    const declined = good(choose(paid, content)).state;
    expect(declined.privateState.silverKey?.discountUsedRound).toBeUndefined();
    expect(declined.activeGateIds).toEqual(["gate"]);
  });
  it("keeps the original held-Clue bonus pool after a paid reroll on card 7", () => {
    const { state, content } = keyWorldFixture(); const id = "encounter_other_world_07";
    content.conditions = [{ id: "condition_hallucinations_01", kind: "hallucinations", trait: "madness" }];
    state.privateState.tokenPoolById["condition:hallucinations"] = ["condition_hallucinations_01"];
    state.privateState.deckOrderById["encounter:other_world"] = [id, ...state.privateState.deckOrderById["encounter:other_world"]!.filter(c => c !== id)];
    content.clues = [{ id: "clue", locationId: "arkham" }]; state.players[0]!.clues = 1;
    state.privateState.tokenPoolById["held_clues:host"] = ["clue"];
    const first = good(resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => 1 })).state;
    expect(first.activeTest!.dicePool).toBe(4);
    const paid = good(choose(first, content, "die-0")).state;
    expect(paid.players[0]!.clues).toBe(0); expect(paid.activeTest!.dicePool).toBe(4); expect(paid.activeTest!.dice).toHaveLength(4);
    expect(paid.pendingDecision!.optionIds).toContain("silver-key-reroll:3");
  });
  it("rejects Trish using the original multi-die pool before test RNG", () => {
    const { state, content } = keyWorldFixture(); state.players[0]!.investigatorId = "trish_scarborough";
    let rolls = 0;
    expect(resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => { rolls++; return 1; } }).ok).toBe(false);
    expect(rolls).toBe(0);
  });
  it.each([3, 9, 10, 11, 14])("rejects card %i with nested optional Clue costs before RNG or removal", n => {
    const { state, content } = keyWorldFixture(); const id = `encounter_other_world_${String(n).padStart(2, "0")}`;
    const deck = state.privateState.deckOrderById["encounter:other_world"]!; state.privateState.deckOrderById["encounter:other_world"] = [id, ...deck.filter(c => c !== id)];
    const snapshot = structuredClone(state); let rolls = 0;
    expect(resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => { rolls++; return 1; } }).ok).toBe(false);
    expect(rolls).toBe(0); expect(state).toEqual(snapshot);
  });
});
