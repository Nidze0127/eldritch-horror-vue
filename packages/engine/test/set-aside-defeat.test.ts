import { describe, expect, it } from "vitest";
import { createLobby, createDeterministicEngineContext, executeCommand, projectStateForPlayer, type GameContent, type GameState, type CommandResult } from "../src/index.js";

const rules: GameContent = {
  map: { adjacentLocationIds: {}, routes: [], locationTypes: { arkham: "city" } },
  investigators: { akachi_onyele: { startingLocationId: "arkham", health: 5, sanity: 7, startingAssetIds: [], startingClues: 0, skills: { lore: 1, influence: 1, observation: 1, strength: 2, will: 1 } } },
  artifacts: [{ id: "artifact_ttka_halot" }],
  assets: [{ id: "asset_bandages", name: "Bandages", cost: 1, nonCombatEncounterSupport: "health_prevention", engineEffects: [{ type: "discard_prevent_health_loss", amount: 2 }] }],
  monsters: [
    { id: "normal", type: "normal", horrorCheck: null, damageCheck: { modifier: 0, damage: 3 }, toughness: { base: 2, perInvestigator: 0 } },
    { id: "tough", type: "normal", horrorCheck: null, damageCheck: { modifier: 0, damage: 3 }, toughness: { base: 5, perInvestigator: 0 } },
    { id: "epic", type: "epic", horrorCheck: null, damageCheck: { modifier: 0, damage: 3 }, toughness: { base: 2, perInvestigator: 0 } },
  ], mysteryIdsByAncientOne: {}, mysteryTargetsById: {},
};
const context = (dice: number[] = []) => createDeterministicEngineContext({ dice, ids: ["test", "choice", "next"] });
const restore = (s: GameState): GameState => JSON.parse(JSON.stringify(s));
function unwrap(r: CommandResult): GameState { if (!r.ok) throw new Error(r.error.code + ": " + r.error.message); return r.state; }
function fixture(combat: boolean): GameState {
  const s = createLobby(["host", "guest"]);
  s.phase = combat ? "encounter" : "action"; s.activePlayerId = s.leadInvestigatorId = "host"; s.actionsRemaining = 2;
  for (const p of s.players) Object.assign(p, { investigatorId: "akachi_onyele", locationId: "arkham", health: 5, sanity: 7, clues: 0, assetIds: [], conditionIds: [], artifactIds: [] });
  if (!combat) s.players[0]!.artifactIds = ["artifact_ttka_halot"];
  s.monsters = [{ id: "target", monsterId: "normal", locationId: "arkham", damage: 0, setAside: true }]; s.monsterLocationIds = ["arkham"];
  s.privateState.tokenPoolById = { monsters: ["cup-token"], "set_aside:normal": ["normal"], "set_aside:other": ["other"] };
  return s;
}
function begin(s: GameState, combat: boolean, dice = [6, 6]): GameState {
  return unwrap(executeCommand(s, "host", combat ? { type: "FIGHT_MONSTER", monsterInstanceId: "target" } : { type: "USE_ARTIFACT_ACTION", artifactId: "artifact_ttka_halot" }, rules, context(dice)));
}
function choose(s: GameState, option: string, owner = "host") {
  return executeCommand(s, owner, { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: [option] }, rules, context());
}
function conserved(s: GameState) {
  expect(s.monsters).toEqual([]); expect(s.monsterLocationIds).toEqual([]);
  expect(s.privateState.tokenPoolById).toMatchObject({ monsters: ["cup-token"], "set_aside:normal": ["normal", "normal"], "set_aside:other": ["other"] });
  expect(projectStateForPlayer(s, "guest")).not.toHaveProperty("privateState");
}

describe("set-aside physical defeat return", () => {
  it("returns a T'tka target to existing set-aside supply once after JSON", () => {
    const s = fixture(false), before = restore(s), pending = restore(begin(s, false));
    const result = choose(pending, "target"); const done = unwrap(result); conserved(done);
    expect(done.actionsRemaining).toBe(1); expect(done.players[0]!.sanity).toBe(6);
    expect(result.ok && result.events.filter(e => e.type === "MONSTER_DEFEATED")).toHaveLength(1);
    expect(choose(pending, "target", "guest").ok).toBe(false);
    const snapshot = restore(done);
    expect(executeCommand(done, "host", { type: "RESOLVE_DECISION", decisionId: pending.pendingDecision!.id, selectedOptionIds: ["target"] }, rules, context()).ok).toBe(false);
    expect(done).toEqual(snapshot); expect(s).toEqual(before);
  });
  it("creates an exhausted set-aside supply without putting the token in the cup", () => {
    const s = fixture(false); delete s.privateState.tokenPoolById["set_aside:normal"];
    const done = unwrap(choose(begin(s, false), "target"));
    expect(done.privateState.tokenPoolById["set_aside:normal"]).toEqual(["normal"]);
    expect(done.privateState.tokenPoolById.monsters).toEqual(["cup-token"]);
  });
  it("returns a board-combat token without requiring a reaction or extra RNG", () => {
    const s = fixture(true), before = restore(s); conserved(begin(s, true)); expect(s).toEqual(before);
  });
  it.each(["asset_bandages", "skip"])("waits for restored Health reaction %s, including simultaneous defeat", option => {
    const s = fixture(true); s.players[0]!.health = 1; s.players[1]!.assetIds = ["asset_bandages"];
    const pending = restore(begin(s, true));
    expect(pending.pendingDecision?.playerId).toBe("guest");
    expect(pending.monsters).toHaveLength(1); expect(pending.privateState.tokenPoolById["set_aside:normal"]).toEqual(["normal"]);
    expect(choose(pending, option).ok).toBe(false);
    const done = unwrap(choose(pending, option, "guest")); conserved(done);
    expect(Boolean(done.pendingDefeat)).toBe(option === "skip");
    const snapshot = restore(done);
    expect(executeCommand(done, "guest", { type: "RESOLVE_DECISION", decisionId: pending.pendingDecision!.id, selectedOptionIds: [option] }, rules, context()).ok).toBe(false);
    expect(done).toEqual(snapshot);
  });
  it.each([false, true])("does not return surviving targets (combat=%s)", combat => {
    const s = fixture(combat); s.monsters![0]!.monsterId = "tough";
    const started = begin(s, combat), done = combat ? started : unwrap(choose(started, "target"));
    expect(done.monsters).toHaveLength(1); expect(done.privateState.tokenPoolById).toEqual(s.privateState.tokenPoolById);
  });
  it.each([false, true])("does not return Epic targets to either pool (combat=%s)", combat => {
    const s = fixture(combat); s.monsters![0]!.monsterId = "epic";
    const started = begin(s, combat), done = combat ? started : unwrap(choose(started, "target"));
    expect(done.monsters).toEqual([]); expect(done.privateState.tokenPoolById).toEqual(s.privateState.tokenPoolById);
  });
});
