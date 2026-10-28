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
