import { describe, expect, it } from "vitest";
import { baseGameArtifacts } from "../../content/src/artifacts.js";
import { executeCommand, resolveResearchEncounter, resolveLocationEncounter, type GameContent } from "../src/index.js";
import { spellContent, spellContext, spellState } from "./spell-fixtures.js";

const key = "artifact_the_silver_key";
describe.each(["location", "research"] as const)("Silver Key ordinary %s encounters", (source) => {
  it.each(["will", "observation"] as const)("offers its discount for a Location %s test with no Clues", (skill) => {
    const empty = { kind: "effects" as const, effects: [] };
    const content: GameContent = { ...spellContent, assets: [], clues: [], artifacts: baseGameArtifacts,
      locationEncounters: [{ id: "encounter_general_01", deck: "general", sections: { city: { kind: "test", skill, modifier: 0, pass: empty, fail: empty } } }] };
    const state = spellState();
    state.phase = "encounter"; state.turnNumber = 1;
    state.players[0]!.investigatorId = "mark_harrigan";
    state.privateState.tokenPoolById.clues = [];
    state.privateState.silverKey = { schemaVersion: 1, round: 1 };
    state.players[0]!.artifactIds = [key]; state.players[0]!.clues = 0;
    state.privateState.deckOrderById.artifacts = baseGameArtifacts.filter(card => card.id !== key).map(card => card.id);
    state.privateState.deckOrderById["encounter:general"] = ["encounter_general_01"];
    if (source === "research") {
      content.clues = [{ id: "clue_arkham", locationId: "arkham" }];
      content.researchEncounters = [{ id: "encounter_research_azathoth_01", deck: "research_azathoth", sections: { city: { kind: "test", skill, modifier: 0, pass: empty, fail: empty } } }];
      state.boardClues = [{ id: "chosen", locationId: "arkham" }];
      state.privateState.tokenPoolById["board_clue:chosen"] = ["clue_arkham"];
      state.privateState.tokenPoolById["held_clues:host"] = [];
      state.privateState.deckOrderById["encounter:research_azathoth"] = ["encounter_research_azathoth_01"];
    }
    const draw = (s: typeof state, context = { ...spellContext, rollDie: () => 1 }) => source === "location"
      ? resolveLocationEncounter(s, "host", "general", content, context)
      : resolveResearchEncounter(s, "host", "chosen", content, context);
    const control = structuredClone(state); control.players[0]!.artifactIds = []; control.privateState.deckOrderById.artifacts!.push(key);
    const controlResult = draw(control);
    if (!controlResult.ok) throw new Error(`control: ${controlResult.error.code}: ${controlResult.error.message}`);
    const trish = structuredClone(state); trish.players[0]!.investigatorId = "trish_scarborough";
    let rolls = 0;
    const trishResult = draw(trish, { ...spellContext, rollDie: () => { rolls++; return 1; } });
    expect(trishResult.ok).toBe(false);
    expect(rolls).toBe(0);
    const result = draw(state);
    if (!result.ok) throw new Error(`${result.error.code}: ${result.error.message}`);
    if (result.ok) {
      expect(result.state.pendingDecision?.optionIds).toContain("silver-key-discount:0");
      const saved = JSON.parse(JSON.stringify(result.state));
      const command = { type: "RESOLVE_DECISION" as const, decisionId: saved.pendingDecision.id, selectedOptionIds: ["silver-key-discount:0"] };
      const used = executeCommand(saved, "host", command, content, spellContext);
      expect(used.ok).toBe(true);
      if (used.ok) expect(used.state.privateState.silverKey?.discountUsedRound).toBe(1);
      const vanished = structuredClone(saved);
      vanished.players[0].artifactIds = [];
      vanished.privateState.deckOrderById.artifacts.push(key);
      delete vanished.privateState.silverKeyEncounter; delete vanished.privateState.silverKey;
      expect(executeCommand(vanished, "host", { ...command, selectedOptionIds: [] }, content, spellContext).ok).toBe(false);
      const changed = structuredClone(saved); changed.activeTest.dice[0] = 6;
      expect(executeCommand(changed, "host", command, content, spellContext).ok).toBe(false);
      const missing = structuredClone(saved); delete missing.activeTest; delete missing.privateState.silverKeyEncounter;
      expect(executeCommand(missing, "host", command, content, spellContext).ok).toBe(false);
      expect(executeCommand(saved, "guest", command, content, spellContext).ok).toBe(false);
      const declined = executeCommand(saved, "host", { ...command, selectedOptionIds: [] }, content, spellContext);
      expect(declined.ok).toBe(true);
      if (declined.ok) expect(declined.state.privateState.silverKey?.discountUsedRound).toBeUndefined();
      const exhausted = structuredClone(state); exhausted.privateState.silverKey!.discountUsedRound = 1;
      const exhaustedResult = draw(exhausted);
      expect(exhaustedResult.ok).toBe(true);
      if (exhaustedResult.ok) expect(exhaustedResult.state.pendingDecision).toBeUndefined();
      const card = source === "location" ? content.locationEncounters![0]! : content.researchEncounters![0]!;
      const original = card.sections!.city!;
      card.sections = { city: { kind: "sequence", steps: [original, original] } };
      const consecutive = draw(structuredClone(state));
      expect(consecutive.ok).toBe(true);
      if (consecutive.ok) {
        const after = executeCommand(consecutive.state, "host", { ...command, decisionId: consecutive.state.pendingDecision!.id }, content, spellContext);
        expect(after.ok).toBe(true);
        if (after.ok) { expect(after.state.privateState.silverKey?.discountUsedRound).toBe(1); expect(after.state.activeTest).toBeUndefined(); }
      }
      card.sections = { city: original };
      content.clues = [...content.clues!, { id: "clue_london", locationId: "london" }];
      const paidState = structuredClone(state); paidState.players[0]!.clues = 1;
      paidState.privateState.tokenPoolById["held_clues:host"] = ["clue_london"];
      const paidTest = draw(paidState);
      expect(paidTest.ok).toBe(true);
      if (paidTest.ok) {
        expect(paidTest.state.pendingDecision?.optionIds).toContain("die-0");
        const paid = executeCommand(paidTest.state, "host", { ...command, decisionId: paidTest.state.pendingDecision!.id, selectedOptionIds: ["die-0"] }, content, spellContext);
        expect(paid.ok).toBe(true);
        if (paid.ok) { expect(paid.state.players[0]!.clues).toBe(0); expect(paid.state.privateState.silverKey?.discountUsedRound).toBeUndefined(); }
      }

    }
  });
});


