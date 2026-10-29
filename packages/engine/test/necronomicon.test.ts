import { describe, expect, it } from "vitest";
import { baseGameArtifacts } from "../../content/src/artifacts.js";
import { baseGameSpells } from "../../content/src/spells.js";
import { createLobby, executeCommand, createDeterministicEngineContext, projectPublicState, validateSpellInventory, type GameContent, type GameState, type CommandResult, type EngineContext } from "../src/index.js";

const tome = "artifact_necronomicon";
const content: GameContent = {
  artifacts: baseGameArtifacts, spells: baseGameSpells, assets: [],
  map: { adjacentLocationIds: {}, routes: [], locationTypes: { arkham: "city" } },
  investigators: { akachi_onyele: { startingLocationId: "arkham", health: 5, sanity: 7, startingAssetIds: [], startingClues: 0, skills: { lore: 1, influence: 1, observation: 1, strength: 1, will: 1 } } },
  clues: [{ id: "clue_arkham", locationId: "arkham" }], mysteryIdsByAncientOne: {}, mysteryTargetsById: {},
};
function fixture(): GameState {
  const state = createLobby(["host", "guest"]);
  state.turnNumber = 1; state.privateState.silverKey = { schemaVersion: 1, round: 1 };
  state.phase = "action"; state.activePlayerId = state.leadInvestigatorId = "host"; state.actionsRemaining = 2;
  Object.assign(state.players[0]!, { investigatorId: "akachi_onyele", locationId: "arkham", health: 5, sanity: 7, artifactIds: [tome] });
  state.privateState.deckOrderById.artifacts = baseGameArtifacts.filter(card => card.id !== tome).map(card => card.id);
  state.privateState.spells = { deck: baseGameSpells.map(card => card.id), heldByPlayer: { host: [], guest: [] }, heldByDefeatedInvestigator: {} };
  state.privateState.tokenPoolById = { clues: ["clue_arkham"], clue_discard: [], "held_clues:host": [], "held_clues:guest": [] };
  return state;
}
function context(dice = [6]) { return createDeterministicEngineContext({ dice, ids: ["test", "choice", "payment"], shuffleIndexes: Array<number>(100).fill(0) }); }
function unwrap(result: CommandResult) { if (!result.ok) throw new Error(`${result.error.code}: ${result.error.message}`); return result.state; }
function start(state = fixture(), dice = [6], catalog = content) { return executeCommand(state, "host", { type: "USE_ARTIFACT_ACTION", artifactId: tome }, catalog, context(dice)); }
function begin(state = fixture(), dice = [6]) { return unwrap(start(state, dice)); }
function resolve(state: GameState, selected = "necronomicon:accept", actor = "host", rng: EngineContext = context(), catalog = content) {
  return executeCommand(state, actor, { type: "RESOLVE_DECISION", decisionId: state.pendingDecision!.id, selectedOptionIds: [selected] }, catalog, rng);
}

describe("Necronomicon", () => {
  it("passes Lore, restores optional payment and gains two distinct physical Spells once", () => {
    const before = fixture(), snapshot = structuredClone(before), pending = begin(before);
    expect(before).toEqual(snapshot); expect(pending.pendingDecision?.kind).toBe("artifact_payment");
    expect(pending.players[0]?.sanity).toBe(7); expect(pending.actionsRemaining).toBe(2);
    const result = resolve(JSON.parse(JSON.stringify(pending))), after = unwrap(result);
    expect(after.players[0]).toMatchObject({ sanity: 6, artifactIds: [tome] });
    const held = after.privateState.spells!.heldByPlayer.host!;
    expect(held).toHaveLength(2); expect(new Set(held.map(id => id.slice(0, -3))).size).toBe(2);
    expect(validateSpellInventory(after, baseGameSpells)).toBeUndefined();
    expect(after.stateVersion).toBe(pending.stateVersion + 1); expect(after.actionsRemaining).toBe(1);
    expect(after.usedArtifactActionIds).toEqual([tome]); expect(after.pendingDecision).toBeUndefined(); expect(after.activeTest).toBeUndefined();
    expect(result.ok && result.events.filter(e => e.type === "SPELL_GAINED")).toHaveLength(2);
    const json = JSON.stringify(projectPublicState(after)); held.forEach(id => expect(json).not.toContain(id));
    expect(executeCommand(after, "host", { type: "RESOLVE_DECISION", decisionId: pending.pendingDecision!.id, selectedOptionIds: ["necronomicon:accept"] }, content, context()).ok).toBe(false);
    expect(start(after, []).ok).toBe(false);
  });
  it.each(["failed", "last-sanity", "decline"])("completes %s without payment or gain", variant => {
    const state = fixture(); if (variant === "last-sanity") state.players[0]!.sanity = 1;
    let after = begin(state, [variant === "failed" ? 1 : 6]);
    if (variant === "decline") { after = unwrap(resolve(after, "necronomicon:skip", "host", createDeterministicEngineContext({}))); }
    expect(after.players[0]?.sanity).toBe(state.players[0]?.sanity); expect(after.actionsRemaining).toBe(1);
    expect(after.pendingDecision).toBeUndefined(); expect(after.usedArtifactActionIds).toEqual([tome]);
  });
  it("rerolls a restored Lore test with a physical Clue before payment", () => {
    const state = fixture(); state.players[0]!.clues = 1; state.privateState.tokenPoolById.clues = []; state.privateState.tokenPoolById["held_clues:host"] = ["clue_arkham"];
    const pending = begin(state, [1]); expect(pending.pendingDecision?.continuation).toBe("test_reroll");
    const paid = unwrap(resolve(JSON.parse(JSON.stringify(pending)), "die-0"));
    expect(paid.pendingDecision?.kind).toBe("artifact_payment"); expect(paid.players[0]?.clues).toBe(0);
    expect(unwrap(resolve(paid)).privateState.spells!.heldByPlayer.host).toHaveLength(2);
  });
  it.each(["source", "duplicate", "used", "phase", "delay", "actions"])("rejects restored %s atomically before payment and reroll", variant => {
    function invalidate(state: GameState) {
      if (variant === "source") state.players[0]!.artifactIds = [];
      if (variant === "duplicate") state.privateState.deckOrderById.artifacts!.push(tome);
      if (variant === "used") state.usedArtifactActionIds = [tome];
      if (variant === "phase") state.phase = "encounter";
      if (variant === "delay") state.players[0]!.delayed = true;
      if (variant === "actions") state.actionsRemaining = 0;
    }
    const state = begin(); invalidate(state); const before = structuredClone(state);
    expect(resolve(state).ok).toBe(false); expect(state).toEqual(before);
    const test = fixture(); test.players[0]!.clues = 1; test.privateState.tokenPoolById.clues = []; test.privateState.tokenPoolById["held_clues:host"] = ["clue_arkham"];
    const pending = begin(test, [1]); invalidate(pending); expect(resolve(pending, "die-0").ok).toBe(false);
  });
  it("denies foreign/invented choices and unaffordable restored payment", () => {
    const state = begin(); expect(resolve(state, "necronomicon:accept", "guest").ok).toBe(false);
    expect(resolve(state, "cultes:accept").ok).toBe(false); state.players[0]!.sanity = 1;
    expect(resolve(state).ok).toBe(false);
  });
  it.each(["missing", "duplicate", "unknown"])("rejects %s Spell supply atomically", variant => {
    const pending = begin(), inventory = pending.privateState.spells!;
    if (variant === "missing") inventory.deck.pop();
    if (variant === "duplicate") inventory.deck[0] = inventory.deck[1]!;
    if (variant === "unknown") inventory.deck[0] = "unknown";
    const before = structuredClone(pending); expect(resolve(pending).ok).toBe(false); expect(pending).toEqual(before);
  });
  it.each([0, 1, 2])("uses finite supply with %s unowned available kinds", count => {
    const state = fixture(), inventory = state.privateState.spells!;
    const kinds = [...new Set(baseGameSpells.map(card => card.kind))];
    inventory.heldByPlayer.host = kinds.slice(count).map(kind => `spell_${kind}_01`);
    inventory.heldByPlayer.guest = kinds.slice(count).map(kind => `spell_${kind}_02`);
    inventory.deck = baseGameSpells.filter(card => kinds.slice(0, count).includes(card.kind)).map(card => card.id);
    const pending = begin(state), after = unwrap(resolve(pending));
    expect(after.privateState.spells!.heldByPlayer.host).toHaveLength(10 - count + Math.min(2, count));
    expect(after.players[0]?.sanity).toBe(6); expect(validateSpellInventory(after, baseGameSpells)).toBeUndefined();
  });
  it("rolls back the first gain when the second draw needs an invalid shuffle", () => {
    const pending = begin(), inventory = pending.privateState.spells!;
    // First bottom draw takes one kind; second bottom is its duplicate and must shuffle/retry.
    const first = inventory.deck.pop()!, duplicate = first.replace(/_02$/, "_01");
    inventory.deck = inventory.deck.filter(id => id !== duplicate); inventory.deck.push(duplicate, first);
    const before = structuredClone(pending), rng = { ...context(), shuffle: <T,>(_items: readonly T[]): T[] => [] };
    const result = resolve(pending, "necronomicon:accept", "host", rng);
    expect(result).toMatchObject({ ok: false, error: { code: "SPELL_RANDOM_INPUT_INVALID" } }); expect(pending).toEqual(before);
  });
  it("restores checkpointed randomness when the second Spell gain fails", () => {
    const pending = begin(), inventory = pending.privateState.spells!;
    const first = inventory.deck.pop()!, duplicate = first.replace(/_02$/, "_01");
    inventory.deck = inventory.deck.filter(id => id !== duplicate); inventory.deck.push(duplicate, first);
    let consumed = 0, calls = 0;
    const rng: EngineContext = { ...context(), checkpoint: () => { const saved = consumed; return { commit() {}, rollback() { consumed = saved; } }; },
      shuffle: <T,>(_items: readonly T[]): T[] => { calls++; consumed++; return []; } };
    expect(resolve(pending, "necronomicon:accept", "host", rng)).toMatchObject({ ok: false, error: { code: "SPELL_RANDOM_INPUT_INVALID" } });
    expect(calls).toBe(1); expect(consumed).toBe(0);
  });
  it.each(["missing", "wrong-amount", "extra", "duplicate-card"])("rejects %s descriptor before RNG and restored payment", variant => {
    const card = baseGameArtifacts.find(card => card.id === tome)!;
    const effects = variant === "missing" ? [] : variant === "wrong-amount" ? [{ type: "action_lore_spend_sanity_gain_spells", amount: 3 }] : [...(card.engineEffects ?? []), { type: "action_lore_spend_sanity_improve_skill" }];
    const artifacts = variant === "duplicate-card" ? [...baseGameArtifacts, card] : baseGameArtifacts.map(c => c.id === tome ? { ...c, engineEffects: effects } : c);
    const malformed = { ...content, artifacts } as GameContent;
    expect(start(fixture(), [], malformed).ok).toBe(false); expect(resolve(begin(), "necronomicon:accept", "host", context(), malformed).ok).toBe(false);
  });
});
