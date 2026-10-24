import { describe, expect, it } from "vitest";
import { baseGameArtifacts } from "../../content/src/artifacts.js";
import { baseGameResearchEncounterRules } from "../../content/src/research-encounter-rules.js";
import { createLobby, createDeterministicEngineContext, executeCommand, resolveResearchEncounter, type EngineContext, type GameContent } from "../src/index.js";

const content: GameContent = {
  artifacts: baseGameArtifacts, researchEncounters: baseGameResearchEncounterRules,
  conditions: [{ id: "condition_dark_pact_01", kind: "dark_pact", trait: "deal" }],
  clues: [{ id: "clue_arkham", locationId: "arkham" }],
  map: { adjacentLocationIds: {}, routes: [], locationTypes: { space_2: "sea", arkham: "city" } },
  investigators: {}, assets: [], mysteryIdsByAncientOne: {}, mysteryTargetsById: {},
};
function fixture() {
  const state = createLobby(["host", "guest"]);
  state.phase = "encounter"; state.ancientOneId = "azathoth"; state.doom = 15; state.activePlayerId = state.leadInvestigatorId = "host";
  state.players[0] = { ...state.players[0]!, investigatorId: "akachi_onyele", locationId: "space_2", health: 5, sanity: 7, artifactIds: [] };
  state.boardClues = [{ id: "chosen", locationId: "space_2" }];
  state.privateState.deckOrderById = { artifacts: baseGameArtifacts.map(c => c.id), "encounter:research_azathoth": ["encounter_research_azathoth_05", "encounter_research_azathoth_08"] };
  state.privateState.tokenPoolById = { "board_clue:chosen": ["clue_arkham"], "condition:dark_pact": ["condition_dark_pact_01"], "held_clues:host": [], "held_clues:guest": [], clues: [], clue_discard: [] };
  return state;
}
describe("named Artifact search from serialized Research", () => {
  it.each(["accept", "skip", "unavailable"])("only shuffles on actual search: %s", branch => {
    const before = fixture();
    if (branch === "unavailable") {
      before.privateState.deckOrderById.artifacts = before.privateState.deckOrderById.artifacts!.filter(id => id !== "artifact_ttka_halot");
      before.players[1]!.artifactIds = ["artifact_ttka_halot"];
    }
    let calls = 0;
    const context: EngineContext = { ...createDeterministicEngineContext({ ids: ["offer"], tokenIndexes: [0] }), shuffle: items => { calls++; return [...items].reverse(); } };
    const offered = resolveResearchEncounter(before, "host", "chosen", content, context);
    if (!offered.ok) throw new Error(offered.error.message);
    expect(calls).toBe(0);
    const restored = JSON.parse(JSON.stringify(offered.state));
    const command = { type: "RESOLVE_DECISION" as const, decisionId: restored.pendingDecision.id, selectedOptionIds: [branch === "skip" ? "skip" : "accept"] };
    expect(executeCommand(restored, "guest", command, content, context).ok).toBe(false);
    expect(calls).toBe(0);
    const result = executeCommand(restored, "host", command, content, context);
    if (!result.ok) throw new Error(result.error.message);
    expect(calls).toBe(branch === "skip" ? 0 : 1);
    const remaining = before.privateState.deckOrderById.artifacts!.filter(id => id !== "artifact_ttka_halot");
    expect(result.state.privateState.deckOrderById.artifacts).toEqual(branch === "skip" ? before.privateState.deckOrderById.artifacts : remaining.reverse());
    expect(result.state.players[0]?.artifactIds).toEqual(branch === "accept" ? ["artifact_ttka_halot"] : []);
  });
  it("revalidates a corrupted restored supply before payment or randomness", () => {
    let calls = 0;
    const context: EngineContext = { ...createDeterministicEngineContext({ ids: ["offer"], tokenIndexes: [0] }), shuffle: items => { calls++; return [...items]; } };
    const offered = resolveResearchEncounter(fixture(), "host", "chosen", content, context);
    if (!offered.ok) throw new Error(offered.error.message);
    const restored = JSON.parse(JSON.stringify(offered.state));
    restored.privateState.deckOrderById.artifacts.push("artifact_ttka_halot");
    const snapshot = structuredClone(restored);
    const result = executeCommand(restored, "host", { type: "RESOLVE_DECISION", decisionId: restored.pendingDecision.id, selectedOptionIds: ["accept"] }, content, context);
    expect(result).toMatchObject({ ok: false, error: { code: "ARTIFACT_CONTENT_MISSING" } });
    expect(calls).toBe(0); expect(restored).toEqual(snapshot);
  });
  it("rolls back the entire accepted cost and Clue reward if shuffle fails", () => {
    const context: EngineContext = { ...createDeterministicEngineContext({ ids: ["offer"], tokenIndexes: [0] }), shuffle: () => { throw new Error("unavailable"); } };
    const offered = resolveResearchEncounter(fixture(), "host", "chosen", content, context);
    if (!offered.ok) throw new Error(offered.error.message);
    const restored = JSON.parse(JSON.stringify(offered.state)), snapshot = structuredClone(restored);
    const result = executeCommand(restored, "host", { type: "RESOLVE_DECISION", decisionId: restored.pendingDecision.id, selectedOptionIds: ["accept"] }, content, context);
    expect(result).toMatchObject({ ok: false, error: { code: "RANDOM_INPUT_REQUIRED" } });
    expect(restored).toEqual(snapshot);
  });
});

