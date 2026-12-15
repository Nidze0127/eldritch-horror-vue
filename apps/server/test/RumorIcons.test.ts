import { baseGameSpells } from "@eldritch/content";
import assert from "node:assert/strict";
import { createDeterministicEngineContext, createLobby, createSpellInventory, executeCommand, projectPublicState, type GameState } from "@eldritch/engine";
import { baseGameContent } from "../src/base-profile.js";

describe("printed Rumor icons", () => {
  const placements = [
    [], ["space_2", 4], ["space_8", 4], [3], ["space_13"], ["space_11", 8],
    ["space_17"], [3], ["space_7"], ["space_16", 4], ["space_19"], [4],
  ] as const;

  placements.forEach((expected, index) => {
    const cardId = "mythos_blue_" + String(index + 1).padStart(2, "0");
    it(`resolves ${cardId} in print order and stops before text`, () => {
      let state: GameState = { ...createLobby(["lead", "other"]), phase: "mythos", leadInvestigatorId: "lead", activePlayerId: "lead" };
      state.privateState.spells = createSpellInventory(baseGameSpells, ["lead", "other"], createDeterministicEngineContext({ shuffleIndexes: Array(19).fill(0) }));
      state.privateState.deckOrderById.mythos = [cardId];
      state.privateState.tokenPoolById.clues = [];
      const advance = () => executeCommand(state, "lead", { type: "ADVANCE_MYTHOS" }, baseGameContent, createDeterministicEngineContext({}));
      const reveal = advance();
      assert.ok(reveal.ok, JSON.stringify(reveal));
      state = reveal.state;
      assert.equal(state.currentMythosIconIndex, 1);
      assert.equal(state.currentRumorTokens, undefined);
      for (const value of expected) {
        const before = structuredClone(state);
        const result = advance();
        assert.ok(result.ok);
        assert.deepEqual(advance(), result);
        assert.deepEqual(state, before);
        assert.deepEqual(result.events, [typeof value === "string"
          ? { type: "RUMOR_TOKEN_PLACED", cardId, spaceId: value }
          : { type: "ELDRITCH_TOKENS_PLACED", cardId, count: value }]);
        const tokens = { ...state.currentRumorTokens, cardId, ...(typeof value === "string" ? { spaceId: value } : { eldritchCount: value }) };
        state = result.state;
        assert.deepEqual(state.currentRumorTokens, tokens);
        const view = projectPublicState(state);
        assert.deepEqual(view.currentRumorTokens, tokens);
        assert.notEqual(view.currentRumorTokens, state.currentRumorTokens);
        assert.deepEqual(state.privateState, before.privateState);
        assert.deepEqual(state.eldritchTokenLocationIds, before.eldritchTokenLocationIds);
        assert.equal(state.stateVersion, before.stateVersion + 1);
        assert.equal(state.currentMythosIconIndex, before.currentMythosIconIndex! + 1);
      }
      const before = structuredClone(state);
      const text = advance();
      assert.ok(text.ok === false);
      assert.equal(text.error.code, "MYTHOS_EFFECT_UNSUPPORTED");
      assert.deepEqual(state, before);
    });
  });
});
