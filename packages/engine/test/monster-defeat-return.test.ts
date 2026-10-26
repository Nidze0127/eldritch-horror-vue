import { describe, expect, it } from "vitest";
import { createLobby, createDeterministicEngineContext, executeCommand, resolveCombatEncounter, type GameContent, type GameState, type EngineContext, type CommandResult } from "../src/index.js";

const content: GameContent = {
  artifacts: [{ id: "artifact_ttka_halot" }], assets: [], mysteryIdsByAncientOne: {}, mysteryTargetsById: {},
  map: { adjacentLocationIds: {}, routes: [], locationTypes: { arkham: "city" } },
  investigators: { akachi_onyele: { startingLocationId: "arkham", health: 5, sanity: 7, startingAssetIds: [], startingClues: 0, skills: { lore: 1, influence: 1, observation: 1, strength: 1, will: 1 } } },
  monsters: [{ id: "normal", type: "normal", horrorCheck: null, damageCheck: { skill: "strength", modifier: 0, damage: 0 }, toughness: { base: 1, perInvestigator: 0 } },
    { id: "epic", type: "epic", horrorCheck: null, damageCheck: { skill: "strength", modifier: 0, damage: 0 }, toughness: { base: 1, perInvestigator: 0 } }],
};
function fixture(): GameState {
  const state = createLobby(["host", "guest"]); state.phase = "encounter"; state.activePlayerId = state.leadInvestigatorId = "host";
  state.actionsRemaining = 2;
  Object.assign(state.players[0]!, { investigatorId: "akachi_onyele", locationId: "arkham", health: 5, sanity: 7 });
  state.monsters = [{ id: "target", monsterId: "normal", locationId: "arkham", damage: 0 }]; state.monsterLocationIds = ["arkham"];
  state.privateState.tokenPoolById.monsters = ["other", "normal", "other"];
  return state;
}
function unwrap(result: CommandResult) { if (!result.ok) throw new Error(`${result.error.code}: ${result.error.message}`); return result.state; }
function prepare(caller: string, state: GameState) {
  if (caller === "combat") return state;
  state.phase = "action"; state.players[0]!.artifactIds = ["artifact_ttka_halot"];
  return unwrap(executeCommand(state, "host", { type: "USE_ARTIFACT_ACTION", artifactId: "artifact_ttka_halot" }, content,
    createDeterministicEngineContext({ dice: [6], ids: ["test", "choice"] })));
}
function finish(caller: string, state: GameState, context?: EngineContext, owner = "host") {
  return caller === "combat" ? resolveCombatEncounter(state, owner, "target", content, context!)
    : executeCommand(state, owner, { type: "RESOLVE_DECISION", decisionId: state.pendingDecision!.id, selectedOptionIds: ["target"] }, content, context);
}
function rng() { return { ...createDeterministicEngineContext({ dice: [6] }), shuffle: <T,>(items: readonly T[]) => [...items].reverse() }; }

describe.each(["combat", "tome"])("%s defeated physical Monster return", caller => {
  it("randomizes the whole cup once preserving repeated copies and input state", () => {
    const state = prepare(caller, fixture()), before = structuredClone(state); let calls = 0;
    const context = { ...rng(), shuffle: <T,>(items: readonly T[]) => { calls++; return [...items].reverse(); } };
    const after = unwrap(finish(caller, JSON.parse(JSON.stringify(state)), context));
    expect(calls).toBe(1); expect(after.privateState.tokenPoolById.monsters).toEqual(["normal", "other", "normal", "other"]);
    expect(after.monsters).toEqual([]); expect(after.monsterLocationIds).toEqual([]); expect(state).toEqual(before);
    if (caller === "tome") expect(executeCommand(after, "host", { type: "RESOLVE_DECISION", decisionId: state.pendingDecision!.id, selectedOptionIds: ["target"] }, content, rng()).ok).toBe(false);
  });
  it("returns a setup-set-aside token without touching or shuffling the cup", () => {
    const initial = fixture(); initial.monsters![0]!.setAside = true; initial.privateState.tokenPoolById["set_aside:normal"] = ["normal"];
    const state = prepare(caller, initial), context = { ...rng(), shuffle: <T,>(_items: readonly T[]): T[] => { throw new Error("unexpected shuffle"); } };
    const after = unwrap(finish(caller, state, context));
    expect(after.privateState.tokenPoolById["set_aside:normal"]).toEqual(["normal", "normal"]);
    expect(after.privateState.tokenPoolById.monsters).toEqual(initial.privateState.tokenPoolById.monsters);
  });
  it.each(["throws", "drops", "duplicates", "substitutes", "missing"])("rejects %s shuffle atomically", variant => {
    const state = prepare(caller, fixture()), before = structuredClone(state);
    const context = variant === "missing" && caller === "tome" ? undefined : { ...rng(), shuffle: <T,>(items: readonly T[]): T[] => {
      if (variant === "throws" || variant === "missing") throw new Error("missing shuffle input");
      if (variant === "drops") return items.slice(1);
      if (variant === "duplicates") return items.map(() => items[0]!);
      return items.map(() => "foreign" as T);
    } };
    expect(finish(caller, state, context).ok).toBe(false); expect(state).toEqual(before);
    expect(unwrap(finish(caller, state, rng())).monsters).toEqual([]);
  });
  it("does not shuffle the normal cup for an Epic defeat", () => {
    const initial = fixture(); initial.monsters![0]!.monsterId = "epic";
    const state = prepare(caller, initial), after = unwrap(finish(caller, state, { ...rng(), shuffle: <T,>(_items: readonly T[]): T[] => { throw new Error("unexpected shuffle"); } }));
    expect(after.monsters).toEqual([]); expect(after.privateState.tokenPoolById.monsters).toEqual(initial.privateState.tokenPoolById.monsters);
  });
  it("denies foreign ownership without touching randomness", () => {
    const state = prepare(caller, fixture()); expect(finish(caller, state, rng(), "guest").ok).toBe(false);
  });
  it("requires no randomization for a singleton returned cup", () => {
    const initial = fixture(); initial.privateState.tokenPoolById.monsters = [];
    const state = prepare(caller, initial), after = unwrap(finish(caller, state, { ...rng(), shuffle: <T,>(_items: readonly T[]): T[] => { throw new Error("unexpected shuffle"); } }));
    expect(after.privateState.tokenPoolById.monsters).toEqual(["normal"]);
  });
  it("keeps partial damage outside the return/shuffle path", () => {
    const initial = fixture(); initial.monsters![0]!.monsterId = "normal";
    const hard = { ...content, monsters: content.monsters!.map(monster => ({ ...monster, toughness: { base: 9, perInvestigator: 0 } })) };
    const state = caller === "combat" ? initial : prepare(caller, initial);
    const context = { ...rng(), shuffle: <T,>(_items: readonly T[]): T[] => { throw new Error("unexpected shuffle"); } };
    const result = caller === "combat" ? resolveCombatEncounter(state, "host", "target", hard, context)
      : executeCommand(state, "host", { type: "RESOLVE_DECISION", decisionId: state.pendingDecision!.id, selectedOptionIds: ["target"] }, hard, context);
    const after = unwrap(result); expect(after.monsters?.[0]?.damage).toBe(caller === "combat" ? 1 : 3);
    expect(after.privateState.tokenPoolById.monsters).toEqual(initial.privateState.tokenPoolById.monsters);
  });
});
