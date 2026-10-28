import { describe, expect, it } from "vitest";
import { baseGameMythosCards } from "../../content/src/mythos.js";
import {
  damageInvestigator,
  executeCommand,
  type GameState,
} from "../src/index.js";
import { spellContent, spellContext, spellState } from "./spell-fixtures.js";

const restore = (state: GameState): GameState =>
  JSON.parse(JSON.stringify(state));

describe("defeat to No Peace physical Clue lifecycle", () => {
  it.each([0, 1])(
    "discards %i Clues from a genuinely defeated sheet after restore",
    (count) => {
      const state = spellState();
      const content = structuredClone(spellContent);
      content.mythosCards = baseGameMythosCards;
      content.conditions = [
        {
          id: "condition_cursed_01",
          kind: "cursed",
          backEffect: { type: "discard" },
        },
      ];
      content.clues = [{ id: "clue1", locationId: "arkham" }];
      content.artifacts = [];
      state.privateState.tokenPoolById = {
        clues: count ? [] : ["clue1"],
        clue_discard: [],
        "held_clues:host": [],
        "held_clues:guest": count ? ["clue1"] : [],
        "condition:cursed": ["condition_cursed_01"],
      };
      state.players[1]!.clues = count;
      state.privateState.deckOrderById.assets = ["a", "b", "c", "d"];
      state.privateState.deckOrderById.artifacts = [];
      const damaged = damageInvestigator(state, "guest", 99, 0, content);
      if (!damaged.ok) throw new Error(damaged.error.message);
      const defeated = executeCommand(
        restore(damaged.state),
        "guest",
        { type: "RESOLVE_DEFEAT", cityId: "london", cause: "health" },
        content,
        spellContext,
      );
      if (!defeated.ok) throw new Error(defeated.error.message);
      expect(
        defeated.state.privateState.tokenPoolById["held_clues:guest"],
      ).toEqual([]);
      expect(defeated.state.defeatedInvestigators).toMatchObject([
        { investigatorId: "mark_harrigan", clues: count },
      ]);
      expect(
        defeated.state.privateState.tokenPoolById[
          "defeated_clues:mark_harrigan"
        ],
      ).toEqual(count ? ["clue1"] : []);
      const saved = restore(defeated.state);
      Object.assign(saved, {
        phase: "mythos",
        currentMythosCardId: "mythos_green_12",
        currentMythosIconIndex: 3,
        activePlayerId: "host",
        actionsRemaining: 0,
      });
      const result = executeCommand(
        saved,
        "host",
        { type: "ADVANCE_MYTHOS" },
        content,
        spellContext,
      );
      if (!result.ok)
        throw new Error(result.error.code + ": " + result.error.message);
      expect(result.state.defeatedInvestigators).toEqual([]);
      expect(result.state.boxedInvestigatorIds).toContain("mark_harrigan");
      expect(
        result.state.privateState.tokenPoolById["defeated_clues:mark_harrigan"],
      ).toBeUndefined();
      expect(result.state.privateState.tokenPoolById.clue_discard).toEqual(
        count ? ["clue1"] : [],
      );
      expect(result.state.privateState.tokenPoolById.clues).toEqual(
        count ? [] : ["clue1"],
      );
      expect(result.state.players[0]!.conditionIds).toContain(
        "condition_cursed_01",
      );
      expect(
        executeCommand(
          result.state,
          "host",
          { type: "ADVANCE_MYTHOS" },
          content,
          spellContext,
        ).ok,
      ).toBe(false);
    },
  );
});
