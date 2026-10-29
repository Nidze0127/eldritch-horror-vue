import { expect, it } from "vitest";
import { resolveOtherWorldEncounter } from "../src/index.js";
import { artifactCluesAreValid } from "../src/statue.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { spellContext } from "./spell-fixtures.js";

it.each(["not_a_space", "constructor"])("rejects an inaccessible board Clue at %s before an Other World draw", locationId => {
  const { state, content } = keyWorldFixture();
  content.clues = [{ id: "clue-0", locationId: "arkham" }];
  state.boardClues = [{ id: "marker", locationId }];
  state.privateState.tokenPoolById["board_clue:marker"] = ["clue-0"];
  const statue = "artifact_grotesque_statue";
  state.players[0]!.artifactIds!.push(statue);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== statue);
  const before = structuredClone(state);
  let rolls = 0;
  const result = resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => { rolls++; return 1; } });
  expect(result.ok).toBe(false);
  expect(rolls).toBe(0);
  expect(state).toEqual(before);
});

it("accepts a physical Clue relocated to another existing space", () => {
  const { state, content } = keyWorldFixture();
  content.clues = [{ id: "clue-0", locationId: "arkham" }];
  state.boardClues = [{ id: "marker", locationId: "london" }];
  state.privateState.tokenPoolById["board_clue:marker"] = ["clue-0"];
  expect(content.map.locationTypes.london).toBeDefined();
  expect(artifactCluesAreValid(state, content)).toBe(true);
});
