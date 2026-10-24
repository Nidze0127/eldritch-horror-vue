import { describe, expect, it } from "vitest";
import { baseGameResearchEncounterRules } from "../../content/src/research-encounter-rules.js";
import { baseGameArtifacts } from "../../content/src/artifacts.js";
import { baseGameMonsters } from "../../content/src/monsters.js";
import { spellState, spellContent } from "./spell-fixtures.js";
import { bindResearchInstruction } from "../src/research-instructions.js";
import { encounterInstructionLabel } from "../src/encounter-instructions.js";
import { createDeterministicEngineContext, executeCommand, resolveResearchEncounter, type CommandResult, type GameState, type GameContent, type EngineContext } from "../src/index.js";

const statue = "artifact_grotesque_statue";
const content: GameContent = { ...spellContent, artifacts: baseGameArtifacts, researchEncounters: baseGameResearchEncounterRules, monsters: baseGameMonsters,
  map: { ...spellContent.map, adjacentLocationIds: { space_2: ["arkham"], arkham: ["space_2"] }, locationTypes: { space_2: "sea", arkham: "city" } },
  investigators: { ...spellContent.investigators, trish_scarborough: { ...spellContent.investigators.trish_scarborough!, skills: { lore: 3, will: 2, strength: 3, influence: 2, observation: 2 } } },
  clues: Array.from({ length: 7 }, (_, i) => ({ id: `clue_${i}`, locationId: "arkham" })) };
function state(): GameState {
  const s = spellState(); s.players[0]!.artifactIds = []; s.phase = "encounter"; s.ancientOneId = "cthulhu"; s.players[0]!.locationId = "space_2";
  s.boardClues = [{ id: "chosen", locationId: "space_2" }, { id: "other", locationId: "space_2" }];
  s.privateState.deckOrderById["encounter:research_cthulhu"] = ["encounter_research_cthulhu_03", "encounter_research_cthulhu_02"];
  s.privateState.deckOrderById.artifacts = baseGameArtifacts.map(c => c.id);
  Object.assign(s.privateState.tokenPoolById, { "board_clue:chosen": ["clue_0"], "board_clue:other": ["clue_1"], "held_clues:host": [], "held_clues:guest": [], clues: ["clue_2", "clue_3", "clue_4", "clue_5", "clue_6"], clue_discard: [], monsters: ["monster_deep_one"] });
  s.monsters = [{ id: "remote", monsterId: "monster_deep_one", locationId: "arkham", damage: 1, setAside: true }]; return s;
}
let nextId = 0;
const rng = (die = 6): EngineContext => ({ ...createDeterministicEngineContext({ dice: Array<number>(15).fill(die), ids: ["test", "choice", "next", "next-choice"], tokenIndexes: [0, 0, 0, 0, 0], shuffleIndexes: Array<number>(30).fill(0) }), createId: () => `statue-${++nextId}` });
function accepted(r: CommandResult): GameState { if (!r.ok) throw new Error(r.error.code + ": " + r.error.message); return r.state; }
function choose(s: GameState, options: string[], context = rng()): CommandResult { return executeCommand(s, "host", { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: options }, content, context); }
function finish(s: GameState, context: EngineContext): GameState { for (let i = 0; s.pendingDecision && i < 5; i++) s = accepted(choose(JSON.parse(JSON.stringify(s)), [], context)); expect(s.pendingDecision).toBeUndefined(); return s; }
function conserved(after: GameState, before: GameState): void {
  expect(after.monsters).toEqual(before.monsters); expect(after.privateState.tokenPoolById.monsters).toEqual(before.privateState.tokenPoolById.monsters);
  expect(after.boardClues).toEqual(before.boardClues); expect(after.privateState.tokenPoolById["board_clue:chosen"]).toEqual(["clue_0"]);
  expect(after.researchDiscardIds).toEqual(["encounter_research_cthulhu_03"]);
}

describe("Cthulhu3 Sea Statue reward", () => {
  it("binds Observation minus one and labels the exact reward without collecting this Clue", () => {
    const instruction = bindResearchInstruction(baseGameResearchEncounterRules.find(c => c.deck === "research_cthulhu" && c.number === 3)!.sections.sea, "chosen");
    expect(instruction).toMatchObject({ kind: "test", skill: "observation", modifier: -1, pass: { kind: "effects", effects: [{ kind: "artifact", id: statue }] }, fail: { kind: "sequence", steps: [{ kind: "effects", effects: [{ kind: "sanity", amount: -3 }] }, { kind: "ambush", monsterId: "monster_deep_one" }] } });
    if (instruction?.kind !== "test") throw new Error("missing section");
    expect(encounterInstructionLabel(instruction.pass)).toBe("Gain Grotesque Statue");
  });
  it.each([false, true])("searches once and gains only actual deck-acquisition Clues (unavailable=%s)", unavailable => {
    const before = state(); if (unavailable) { before.players[1]!.artifactIds = [statue]; before.privateState.deckOrderById.artifacts = before.privateState.deckOrderById.artifacts!.filter(id => id !== statue); }
    const snapshot = structuredClone(before); let shuffles = 0;
    const context: EngineContext = { ...rng(), shuffle: items => { shuffles++; return [...items].reverse(); } };
    const after = finish(accepted(resolveResearchEncounter(before, "host", "chosen", content, context)), context);
    expect(after.players[0]).toMatchObject({ health: 5, sanity: 7, clues: unavailable ? 0 : 5, artifactIds: unavailable ? [] : [statue] });
    expect(after.privateState.tokenPoolById["held_clues:host"]).toEqual(unavailable ? [] : ["clue_2", "clue_3", "clue_4", "clue_5", "clue_6"]);
    expect(after.privateState.deckOrderById.artifacts).toEqual(before.privateState.deckOrderById.artifacts!.filter(id => id !== statue).reverse()); expect(shuffles).toBe(1);
    expect(after.activePlayerId).toBe("guest"); conserved(after, before); expect(before).toEqual(snapshot);
  });
  it("grants only remaining supply when the on-gain five Clues cannot be filled", () => {
    const before = state(); before.privateState.tokenPoolById.clues = ["clue_2", "clue_3"]; before.players[1]!.clues = 3; before.privateState.tokenPoolById["held_clues:guest"] = ["clue_4", "clue_5", "clue_6"];
    const after = finish(accepted(resolveResearchEncounter(before, "host", "chosen", content, rng())), rng());
    expect(after.players[0]!.clues).toBe(2); expect(after.players[0]!.artifactIds).toEqual([statue]); conserved(after, before);
  });
  it("restores failed Observation, Will and Strength without repeating three Sanity loss or searching", () => {
    const before = state(); before.players[0]!.clues = 1; before.privateState.tokenPoolById["held_clues:host"] = ["clue_2"]; before.privateState.tokenPoolById.clues = ["clue_3", "clue_4", "clue_5", "clue_6"];
    let after = accepted(resolveResearchEncounter(before, "host", "chosen", content, rng(1)));
    for (const skill of ["observation", "will", "strength"]) {
      expect(after.activeTest?.skill).toBe(skill); expect(after.players[0]!.sanity).toBe(skill === "observation" ? 7 : skill === "will" ? 4 : 2);
      after = JSON.parse(JSON.stringify(after));
      const command = { type: "RESOLVE_DECISION" as const, decisionId: after.pendingDecision!.id, selectedOptionIds: [] };
      expect(executeCommand(after, "guest", command, content, rng())).toMatchObject({ ok: false, error: { code: "NOT_DECISION_OWNER" } });
      after = accepted(choose(after, [], rng(1)));
      expect(executeCommand(after, "host", command, content, rng()).ok).toBe(false);
    }
    expect(after.players[0]).toMatchObject({ health: 4, sanity: 2, clues: 1, artifactIds: [] });
    expect(after.privateState.deckOrderById.artifacts).toEqual(before.privateState.deckOrderById.artifacts); conserved(after, before);
  });
  it("lethal printed Sanity loss stops before ambush dice", () => {
    const before = state(); before.players[0]!.sanity = 3;
    const after = accepted(resolveResearchEncounter(before, "host", "chosen", content, createDeterministicEngineContext({ dice: [1], ids: ["test", "defeat"] })));
    expect(after.pendingDefeat?.causes).toEqual(["sanity"]); expect(after.players[0]!.clues).toBe(0); expect(after.players[0]!.artifactIds).toEqual([]);
    expect(after.monsters).toEqual(before.monsters); expect(after.boardClues).toEqual(before.boardClues);
  });
  it.each(["catalog", "descriptor", "supply", "clues"])("rejects nested reward %s before draw or RNG", mode => {
    const before = state(), bad = structuredClone(content);
    if (mode === "catalog") bad.artifacts = baseGameArtifacts.filter(c => c.id !== statue);
    if (mode === "descriptor") bad.artifacts = baseGameArtifacts.map(c => c.id === statue ? { ...c, engineEffects: [] } : c);
    if (mode === "supply") before.privateState.deckOrderById.artifacts!.push(statue);
    if (mode === "clues") before.privateState.tokenPoolById.clue_discard = ["clue_2"];
    const snapshot = structuredClone(before), context = createDeterministicEngineContext({ dice: [6] });
    const result = resolveResearchEncounter(before, "host", "chosen", bad, context);
    expect(result.ok).toBe(false); if (!result.ok) expect(result.error.code).toMatch(/^(ARTIFACT_|CLUE_)/);
    expect(context.rollDie()).toBe(6); expect(before).toEqual(snapshot);
  });
  it("revalidates restored reward before owner reroll RNG", () => {
    const before = state(); before.players[0]!.clues = 1; before.privateState.tokenPoolById["held_clues:host"] = ["clue_2"]; before.privateState.tokenPoolById.clues = ["clue_3", "clue_4", "clue_5", "clue_6"];
    const paused = accepted(resolveResearchEncounter(before, "host", "chosen", content, rng(1))); paused.privateState.deckOrderById.artifacts!.push(statue);
    const snapshot = structuredClone(paused), context = createDeterministicEngineContext({ dice: [6] });
    expect(choose(JSON.parse(JSON.stringify(paused)), ["die-0"], context)).toMatchObject({ ok: false, error: { code: "ARTIFACT_CONTENT_MISSING" } });
    expect(context.rollDie()).toBe(6); expect(paused).toEqual(snapshot);
  });
  it("rolls back the successful reroll and payment when actual search lacks RNG", () => {
    const before = state(); before.players[0]!.clues = 1; before.privateState.tokenPoolById["held_clues:host"] = ["clue_2"]; before.privateState.tokenPoolById.clues = ["clue_3", "clue_4", "clue_5", "clue_6"];
    const paused = accepted(resolveResearchEncounter(before, "host", "chosen", content, rng(1))), snapshot = structuredClone(paused);
    const context = createDeterministicEngineContext({ dice: [6] });
    expect(choose(paused, ["die-0"], context)).toMatchObject({ ok: false, error: { code: "RANDOM_INPUT_REQUIRED" } });
    expect(paused).toEqual(snapshot); expect(context.rollDie()).toBe(6);
  });
  it("a successful owner reroll pays its held Clue then gains five without collecting the board marker", () => {
    const before = state(); before.players[0]!.clues = 1; before.privateState.tokenPoolById["held_clues:host"] = ["clue_2"]; before.privateState.tokenPoolById.clues = ["clue_3", "clue_4", "clue_5", "clue_6"];
    const paused = accepted(resolveResearchEncounter(before, "host", "chosen", content, rng(1)));
    const after = accepted(choose(JSON.parse(JSON.stringify(paused)), ["die-0"], rng()));
    expect(after.players[0]).toMatchObject({ clues: 5, sanity: 7, artifactIds: [statue] });
    expect(after.privateState.tokenPoolById["held_clues:host"]).toEqual(["clue_3", "clue_4", "clue_5", "clue_6", "clue_2"]);
    expect(after.privateState.tokenPoolById.clue_discard).toEqual([]); conserved(after, before);
  });
  it("admits held Statue through the failed Research ambush without a payable Clue", () => {
    const before = state(); before.players[0]!.artifactIds = [statue]; before.privateState.deckOrderById.artifacts = before.privateState.deckOrderById.artifacts!.filter(id => id !== statue);
    const snapshot = structuredClone(before);
    const after = accepted(resolveResearchEncounter(before, "host", "chosen", content, rng(1)));
    expect(after.players[0]).toMatchObject({ sanity: 2, health: 4, clues: 0, artifactIds: [statue] });
    expect(after.pendingLocationEncounter).toBeUndefined();
    expect(before).toEqual(snapshot);
  });
});
