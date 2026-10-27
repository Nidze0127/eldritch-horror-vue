import { describe, expect, it } from "vitest";
import { baseGameArtifacts } from "../../content/src/artifacts.js";
import { baseGameSpells } from "../../content/src/spells.js";
import { createLobby, createDeterministicEngineContext, executeCommand, projectPublicState, type GameContent, type GameState, type CommandResult } from "../src/index.js";
const key = "artifact_the_silver_key";
const tomes = ["artifact_ttka_halot", "artifact_cultes_des_goules", "artifact_de_vermis_mysteriis", "artifact_necronomicon"];
const content: GameContent = {
  artifacts: baseGameArtifacts, spells: baseGameSpells, assets: [],
  map: { adjacentLocationIds: {}, routes: [], locationTypes: { arkham: "city" } },
  investigators: { akachi_onyele: { startingLocationId: "arkham", health: 5, sanity: 7, startingAssetIds: [], startingClues: 0, skills: { lore: 1, influence: 1, observation: 1, strength: 1, will: 1 } } },
  clues: [{ id: "c1", locationId: "arkham" }, { id: "c2", locationId: "arkham" }],
  monsters: [{ id: "monster", type: "normal", horrorCheck: null, damageCheck: null, toughness: { base: 4, perInvestigator: 0 } }],
  mysteryIdsByAncientOne: {}, mysteryTargetsById: {},
};
function fixture(tome = tomes[0]!): GameState {
  const s = createLobby(["host", "guest"]); s.phase = "action"; s.turnNumber = 1;
  s.activePlayerId = s.leadInvestigatorId = "host"; s.actionsRemaining = 2;
  Object.assign(s.players[0]!, { investigatorId: "akachi_onyele", health: 5, sanity: 7, locationId: "arkham", artifactIds: [tome, key] });
  Object.assign(s.players[1]!, { investigatorId: "akachi_onyele", locationId: "arkham", health: 5, sanity: 7 });
  s.privateState.deckOrderById.artifacts = baseGameArtifacts.filter(c => c.id !== tome && c.id !== key).map(c => c.id);
  s.privateState.silverKey = { schemaVersion: 1, round: 1 };
  s.privateState.tokenPoolById = { clues: ["c1", "c2"], clue_discard: [], "held_clues:host": [], "held_clues:guest": [] };
  s.privateState.spells = { deck: baseGameSpells.map(c => c.id), heldByPlayer: { host: [], guest: [] }, heldByDefeatedInvestigator: {} };
  s.monsters = [{ id: "target", monsterId: "monster", locationId: "arkham", damage: 0 }]; return s;
}
function ctx(dice = [1]) { return createDeterministicEngineContext({ dice, ids: ["test", "reroll", "payment", "later"], tokenIndexes: [0, 0], shuffleIndexes: Array(100).fill(0) }); }
function unwrap(r: CommandResult) { if (!r.ok) throw new Error(`${r.error.code}: ${r.error.message}`); return r.state; }
function start(s = fixture(), data = content, dice = [1]) { return executeCommand(s, "host", { type: "USE_ARTIFACT_ACTION", artifactId: s.players[0]!.artifactIds![0] as "artifact_ttka_halot" }, data, ctx(dice)); }
function choose(s: GameState, selected: string[], owner = "host", data = content, dice = [6]) { return executeCommand(s, owner, { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: selected }, data, ctx(dice)); }
const accept = ["target", "cultes:accept", "vermis:lore:1", "necronomicon:accept"];
const decline = ["skip", "cultes:skip", "vermis:skip", "necronomicon:skip"];
describe("Silver Key Tome payments", () => {
  it.each(tomes)("pays zero Clues then completes original %s reward once", tome => {
    const s = fixture(tome), pending = unwrap(start(s));
    expect(pending.pendingDecision!.optionIds).toContain("silver-key-discount:0");
    const result = choose(JSON.parse(JSON.stringify(pending)), ["silver-key-discount:0"]), paid = unwrap(result);
    expect(paid.privateState.silverKey!.discountUsedRound).toBe(1);
    expect(paid.privateState.tokenPoolById).toEqual(s.privateState.tokenPoolById);
    expect(result.ok && result.events.filter(e => e.type === "ARTIFACT_CLUE_DISCOUNT_USED")).toHaveLength(1);
    const done = unwrap(choose(JSON.parse(JSON.stringify(paid)), [accept[tomes.indexOf(tome)]!]));
    expect(done.actionsRemaining).toBe(1); expect(done.players[0]!.sanity).toBe(6);
    expect(done.pendingDecision).toBeUndefined(); expect(done.privateState.silverKey!.discountUsedRound).toBe(1);
    if (tome === tomes[0]) expect(done.monsters![0]!.damage).toBe(3);
    if (tome === tomes[1]) expect(done.players[0]!.clues).toBe(2);
    if (tome === tomes[2]) expect(done.players[0]!.skillImprovements.lore).toBe(1);
    if (tome === tomes[3]) expect(done.privateState.spells!.heldByPlayer.host).toHaveLength(2);
    expect(s.privateState.silverKey!.discountUsedRound).toBeUndefined();
  });
  it.each(tomes)("allows reroll decline and later reward refusal for %s", tome => {
    const pending = unwrap(start(fixture(tome), content, [6]));
    const paid = unwrap(choose(pending, []));
    const done = unwrap(choose(paid, [decline[tomes.indexOf(tome)]!]));
    expect(done.players[0]!.sanity).toBe(7); expect(done.actionsRemaining).toBe(1);
    expect(done.privateState.silverKey!.discountUsedRound).toBeUndefined();
  });
  it("retains ordinary alternatives, shared use and another Tome in the same round", () => {
    const s = fixture(); s.players[0]!.clues = 1; s.privateState.tokenPoolById.clues = ["c2"]; s.privateState.tokenPoolById["held_clues:host"] = ["c1"];
    let next = unwrap(start(s)); expect(next.pendingDecision!.optionIds).toContain("die-0");
    next = unwrap(choose(next, ["die-0"], "host", content, [1]));
    expect(next.privateState.silverKey!.discountUsedRound).toBeUndefined();
    next = unwrap(choose(next, ["silver-key-discount:0"])); next = unwrap(choose(next, ["skip"]));
    const other = tomes[1]!; next.players[0]!.artifactIds!.push(other); next.privateState.deckOrderById.artifacts = next.privateState.deckOrderById.artifacts!.filter(id => id !== other);
    const result = executeCommand(next, "host", { type: "USE_ARTIFACT_ACTION", artifactId: "artifact_cultes_des_goules" }, content, ctx([1]));
    expect(unwrap(result).pendingDecision).toBeUndefined(); expect(unwrap(result).privateState.silverKey!.discountUsedRound).toBe(1);
  });
  it("rejects initial invalid source and physical Clues before RNG", () => {
    for (const variant of ["definition", "pool", "usage"]) {
      const s = fixture(), data = structuredClone(content), rng = ctx([4]);
      if (variant === "definition") data.artifacts!.find(c => c.id === key)!.traits = ["item"];
      if (variant === "pool") s.privateState.tokenPoolById.clues = [];
      if (variant === "usage") delete s.privateState.silverKey;
      expect(executeCommand(s, "host", { type: "USE_ARTIFACT_ACTION", artifactId: "artifact_ttka_halot" }, data, rng).ok).toBe(false); expect(rng.rollDie()).toBe(4);
    }
  });
  it("rejects test and later continuation tampering even on decline", () => {
    for (const late of [false, true]) for (const mutate of [
      (s: GameState) => { delete (s.privateState as unknown as Record<string, unknown>).silverKeyTome; },
      (s: GameState) => { s.privateState.silverKey!.discountUsedRound = 1; },
      (s: GameState) => { s.players[0]!.artifactIds = [key]; s.privateState.deckOrderById.artifacts!.push(tomes[0]!); },
      (s: GameState) => { s.pendingDecision!.optionLabels = {}; },
      (s: GameState) => { s.monsters![0]!.damage = 1; },
      (s: GameState) => { s.players[0]!.sanity = 6; },
    ]) {
      let s = unwrap(start(fixture(), content, [6])); if (late) s = unwrap(choose(s, [])); mutate(s);
      const before = structuredClone(s), rng = ctx([4]);
      expect(executeCommand(s, "host", { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: late ? ["skip"] : [] }, content, rng).ok).toBe(false);
      expect(s).toEqual(before); expect(rng.rollDie()).toBe(4);
    }
  });
  it("binds source absence, original dice, owner and public omission", () => {
    const s = fixture(); s.players[0]!.artifactIds = [tomes[0]!]; s.privateState.deckOrderById.artifacts!.push(key);
    s.players[0]!.clues = 1; s.privateState.tokenPoolById.clues = ["c2"]; s.privateState.tokenPoolById["held_clues:host"] = ["c1"];
    const pending = unwrap(start(s)); expect(choose(pending, [], "guest").ok).toBe(false);
    expect(JSON.stringify(projectPublicState(pending))).not.toMatch(/silverKeyTome|silverKey|held_clues/);
    const dice = structuredClone(pending); dice.activeTest!.dice[0] = 3; expect(choose(dice, []).ok).toBe(false);
    pending.players[0]!.artifactIds!.push(key); pending.privateState.deckOrderById.artifacts = pending.privateState.deckOrderById.artifacts!.filter(id => id !== key);
    expect(choose(pending, []).ok).toBe(false);
  });
  it("guards applicable multi-die Trish before RNG and finishes one-die Lore improvement", () => {
    const s = fixture(tomes[2]); s.players[1]!.investigatorId = "trish_scarborough";
    const data = structuredClone(content); data.investigators.akachi_onyele!.skills.lore = 2;
    const rng = ctx([4]); expect(executeCommand(s, "host", { type: "USE_ARTIFACT_ACTION", artifactId: "artifact_de_vermis_mysteriis" }, data, rng).ok).toBe(false); expect(rng.rollDie()).toBe(4);
    let next = unwrap(start(s)); next = unwrap(choose(next, ["silver-key-discount:0"]));
    next = unwrap(choose(next, ["vermis:lore:1"])); expect(next.players[0]!.skillImprovements.lore).toBe(1);
  });
  it("keeps a consumed discount and complete state when a later reward RNG fails", () => {
    const initial = fixture(tomes[1]); initial.privateState.tokenPoolById.clue_discard = initial.privateState.tokenPoolById.clues!.splice(0);
    const paid = unwrap(choose(unwrap(start(initial)), ["silver-key-discount:0"]));
    const before = structuredClone(paid);
    const invalid = executeCommand(paid, "host", { type: "RESOLVE_DECISION", decisionId: paid.pendingDecision!.id, selectedOptionIds: ["cultes:accept"] }, content, { ...ctx(), drawToken: <T>(pool: readonly T[]) => ({ token: "unknown" as T, remaining: [...pool] }) });
    expect(invalid.ok).toBe(false); expect(paid).toEqual(before); expect(paid.privateState.silverKey!.discountUsedRound).toBe(1);
    const done = unwrap(choose(paid, ["cultes:accept"])); expect(done.players[0]!.clues).toBe(2);
  });

});
