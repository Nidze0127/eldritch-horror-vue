import { expect, it } from "vitest";
import { resolveOtherWorldEncounter } from "../src/index.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { artifactCluesAreValid } from "../src/statue.js";
import { spellContext } from "./spell-fixtures.js";

it("rejects an orphaned board Clue before drawing Yuggoth 10", () => {
  const { state, content } = keyWorldFixture();
  const statue = "artifact_grotesque_statue", card = "encounter_other_world_10";
  state.players[0]!.artifactIds!.push(statue);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== statue);
  const deck = state.privateState.deckOrderById["encounter:other_world"]!;
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...deck.filter(id => id !== card)];
  content.clues = [{ id: "clue-0", locationId: "arkham" }];
  state.privateState.tokenPoolById["board_clue:ghost"] = ["clue-0"];
  let rolls = 0;
  const result = resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => { rolls++; return 1; } });
  expect(result.ok).toBe(false);
  if (!result.ok) expect(result.error.code).toBe("ENCOUNTER_UNSUPPORTED");
  expect(rolls).toBe(0);
});

it("requires one physical Clue per unique board marker, including relocated markers", () => {
  const { state, content } = keyWorldFixture();
  content.clues = [{ id: "clue-0", locationId: "arkham" }];
  state.boardClues = [{ id: "marker", locationId: "london" }];
  state.privateState.tokenPoolById["board_clue:marker"] = ["clue-0"];
  expect(artifactCluesAreValid(state, content)).toBe(true);
  state.boardClues.push({ id: "marker", locationId: "london" });
  expect(artifactCluesAreValid(state, content)).toBe(false);
  state.boardClues.pop();
  state.privateState.tokenPoolById["board_clue:marker"] = [];
  state.privateState.tokenPoolById.clues = ["clue-0"];
  expect(artifactCluesAreValid(state, content)).toBe(false);
});
