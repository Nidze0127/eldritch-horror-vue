import { describe, expect, it } from "vitest";
import { baseGameResearchEncounterRules } from "../../content/src/research-encounter-rules.js";
import { baseGameArtifacts } from "../../content/src/artifacts.js";
import { baseGameMonsters } from "../../content/src/monsters.js";
import { spellState, spellContent } from "./spell-fixtures.js";
import { bindResearchInstruction } from "../src/research-instructions.js";
import { parseLocationEncounterInstruction, encounterInstructionLabel } from "../src/encounter-instructions.js";
import { createDeterministicEngineContext, executeCommand, resolveResearchEncounter, projectStateForPlayer, type CommandResult, type GameState, type GameContent, type EngineContext } from "../src/index.js";
const ruby = "artifact_ruby_of_rlyeh";
const content: GameContent = { ...spellContent, artifacts: baseGameArtifacts, researchEncounters: baseGameResearchEncounterRules, monsters: baseGameMonsters,
  map: { ...spellContent.map, adjacentLocationIds: { space_2: ["arkham"], arkham: ["space_2", "london"], london: ["arkham"] }, locationTypes: { space_2: "sea", arkham: "city", london: "city" } },
  investigators: { ...spellContent.investigators, trish_scarborough: { ...spellContent.investigators.trish_scarborough!, skills: { lore: 3, will: 2, strength: 3, influence: 2, observation: 2 } } },
  clues: [{ id: "clue_arkham", locationId: "arkham" }, { id: "clue_london", locationId: "london" }] };
function state(): GameState {
  const s = spellState(); s.players[0]!.artifactIds = []; s.phase = "encounter"; s.ancientOneId = "cthulhu"; s.players[0]!.locationId = "space_2";
  s.boardClues = [{ id: "chosen", locationId: "space_2" }, { id: "other", locationId: "space_2" }];
  s.privateState.deckOrderById["encounter:research_cthulhu"] = ["encounter_research_cthulhu_08", "encounter_research_cthulhu_02"];
  s.privateState.deckOrderById.artifacts = baseGameArtifacts.map(c => c.id);
  Object.assign(s.privateState.tokenPoolById, { "board_clue:chosen": ["clue_arkham"], "board_clue:other": ["clue_london"], "held_clues:host": [], "held_clues:guest": [], clues: [], clue_discard: [], monsters: ["monster_deep_one"] });
  s.monsters = [{ id: "remote", monsterId: "monster_deep_one", locationId: "arkham", damage: 1, setAside: true }]; return s;
}
const rng = (die = 6) => createDeterministicEngineContext({ dice: Array<number>(10).fill(die), ids: ["test", "choice", "next", "next-choice"], shuffleIndexes: Array<number>(30).fill(0) });
function accepted(r: CommandResult): GameState { if (!r.ok) throw new Error(r.error.code + ": " + r.error.message); return r.state; }
function choose(s: GameState, options: string[], context = rng()): CommandResult { return executeCommand(s, "host", { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: options }, content, context); }
function physical(after: GameState, before: GameState): void { expect(after.monsters).toEqual(before.monsters); expect(after.privateState.tokenPoolById.monsters).toEqual(before.privateState.tokenPoolById.monsters); }

describe("Cthulhu8 Sea Ruby reward", () => {
  it("binds the full printed section and names Ruby in labels without admitting unsupported Artifacts", () => {
    const instruction = bindResearchInstruction(baseGameResearchEncounterRules.find(c => c.deck === "research_cthulhu" && c.number === 8)!.sections.sea, "chosen");
    expect(instruction).toMatchObject({ kind: "sequence", steps: [{ kind: "effects", effects: [{ kind: "collect_encountered_clue", markerId: "chosen" }, { kind: "sanity", amount: -1 }] }, { kind: "ambush", monsterId: "monster_deep_one", defeated: { kind: "effects", effects: [{ kind: "artifact", id: ruby }] } }] });
    const reward = parseLocationEncounterInstruction({ kind: "effects", effects: [{ kind: "artifact", id: ruby }] }); expect(reward).toBeDefined();
    expect(encounterInstructionLabel(reward!)).toBe("Gain Ruby of R'lyeh");
    expect(parseLocationEncounterInstruction({ kind: "effects", effects: [{ kind: "artifact", id: "artifact_lightning_gun" }] })).toBeUndefined();
  });
  it.each([false, true])("wins and searches/shuffles exactly once (Ruby unavailable=%s)", unavailable => {
    const before = state(); if (unavailable) { before.players[1]!.artifactIds = [ruby]; before.privateState.deckOrderById.artifacts = before.privateState.deckOrderById.artifacts!.filter(id => id !== ruby); }
    const snapshot = structuredClone(before); let shuffles = 0;
    const context: EngineContext = { ...rng(), shuffle: items => { shuffles++; return [...items].reverse(); } };
    let after = accepted(resolveResearchEncounter(before, "host", "chosen", content, context));
    while (after.pendingDecision) after = accepted(choose(JSON.parse(JSON.stringify(after)), [], context));
    expect(after.players[0]).toMatchObject({ health: 5, sanity: 6, clues: 1, artifactIds: unavailable ? [] : [ruby] });
    expect(after.privateState.tokenPoolById["held_clues:host"]).toEqual(["clue_arkham"]); expect(after.boardClues).toEqual([{ id: "other", locationId: "space_2" }]);
    expect(after.privateState.deckOrderById.artifacts).toEqual(before.privateState.deckOrderById.artifacts!.filter(id => id !== ruby).reverse()); expect(shuffles).toBe(1);
    expect(after.researchDiscardIds).toEqual(["encounter_research_cthulhu_08"]); expect(after.activePlayerId).toBe("guest"); physical(after, before); expect(before).toEqual(snapshot);
  });
  it("restores Will and Strength ownership without collecting or losing the printed Sanity twice", () => {
    const before = state(), will = accepted(resolveResearchEncounter(before, "host", "chosen", content, rng(1)));
    expect(will.activeTest?.skill).toBe("will"); expect(will.players[0]).toMatchObject({ clues: 1, sanity: 6 });
    const strength = accepted(choose(JSON.parse(JSON.stringify(will)), [], rng(1)));
    expect(strength.activeTest?.skill).toBe("strength"); expect(strength.players[0]!.sanity).toBe(4);
    const restored: GameState = JSON.parse(JSON.stringify(strength));
    const command = { type: "RESOLVE_DECISION" as const, decisionId: restored.pendingDecision!.id, selectedOptionIds: ["die-0"] };
    expect(executeCommand(restored, "guest", command, content, rng())).toMatchObject({ ok: false, error: { code: "NOT_DECISION_OWNER" } });
    const after = accepted(executeCommand(restored, "host", command, content, rng()));
    // One success is below Deep One toughness2, so there is no Artifact search.
    expect(after.players[0]).toMatchObject({ health: 5, sanity: 4, clues: 0 }); expect(after.players[0]!.artifactIds ?? []).toEqual([]);
    expect(after.privateState.deckOrderById.artifacts).toEqual(before.privateState.deckOrderById.artifacts); expect(after.privateState.tokenPoolById.clue_discard).toEqual(["clue_arkham"]);
    expect(after.researchDiscardIds).toEqual(["encounter_research_cthulhu_08"]); physical(after, before);
    expect(executeCommand(after, "host", command, content, rng()).ok).toBe(false);
    expect(JSON.stringify(projectStateForPlayer(after, "guest"))).not.toContain("artifact_grotesque_statue");
  });
  it.each(["catalog", "descriptor", "supply"])("preflights nested Ruby %s before draw/loss/randomness", mode => {
    const before = state(), bad = structuredClone(content);
    if (mode === "catalog") bad.artifacts = baseGameArtifacts.filter(c => c.id !== ruby);
    if (mode === "descriptor") bad.artifacts = baseGameArtifacts.map(c => c.id === ruby ? { ...c, engineEffects: [] } : c);
    if (mode === "supply") before.privateState.deckOrderById.artifacts!.push(ruby);
    const snapshot = structuredClone(before), result = resolveResearchEncounter(before, "host", "chosen", bad, createDeterministicEngineContext({}));
    expect(result.ok).toBe(false); if (!result.ok) expect(result.error.code).toMatch(/^ARTIFACT_/); expect(before).toEqual(snapshot);
  });
  it("revalidates nested reward on restored Will before reroll RNG", () => {
    const paused = accepted(resolveResearchEncounter(state(), "host", "chosen", content, rng(1))); paused.privateState.deckOrderById.artifacts!.push(ruby);
    const snapshot = structuredClone(paused), context = createDeterministicEngineContext({ dice: [6] });
    expect(choose(paused, ["die-0"], context)).toMatchObject({ ok: false, error: { code: "ARTIFACT_CONTENT_MISSING" } }); expect(context.rollDie()).toBe(6); expect(paused).toEqual(snapshot);
  });
  it("interrupts lethal printed Sanity loss before ambush RNG or Ruby search", () => {
    const before = state(); before.players[0]!.sanity = 1;
    const after = accepted(resolveResearchEncounter(before, "host", "chosen", content, createDeterministicEngineContext({})));
    expect(after.pendingDefeat?.causes).toEqual(["sanity"]); expect(after.players[0]!.clues).toBe(1); expect(after.players[0]!.artifactIds ?? []).toEqual([]); physical(after, before);
  });
  it("rolls back Clue/loss/dice when the actual Ruby shuffle has no RNG", () => {
    const before = accepted(resolveResearchEncounter(state(), "host", "chosen", content, rng())), snapshot = structuredClone(before);
    // Spend the gained Clue on Will, so Strength completes without another decision.
    const context = createDeterministicEngineContext({ dice: [6, 6, 6], ids: ["strength"] });
    expect(choose(before, ["die-0"], context)).toMatchObject({ ok: false, error: { code: "RANDOM_INPUT_REQUIRED" } });
    expect(before).toEqual(snapshot); expect(context.rollDie()).toBe(6);
  });
  it("admits held Ruby through its own ambush reward search", () => {
    const before = state(); before.players[0]!.artifactIds = [ruby]; before.privateState.deckOrderById.artifacts = before.privateState.deckOrderById.artifacts!.filter(id => id !== ruby);
    const after = accepted(resolveResearchEncounter(before, "host", "chosen", content, rng()));
    expect(after.players[0]!.artifactIds).toEqual([ruby]); expect(after.players[0]!.sanity).toBe(6);
  });
});
