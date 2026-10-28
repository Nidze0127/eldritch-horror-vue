import { expect, it } from "vitest";
import { resolveOtherWorldEncounter } from "../src/index.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { artifactCluesAreValid } from "../src/statue.js";
import { spellContext } from "./spell-fixtures.js";

it("rejects an orphaned held Clue before drawing Yuggoth 10", () => {
  const { state, content } = keyWorldFixture();
  const statue = "artifact_grotesque_statue", card = "encounter_other_world_10";
  state.players[0]!.artifactIds!.push(statue);
  state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== statue);
  const deck = state.privateState.deckOrderById["encounter:other_world"]!;
  state.privateState.deckOrderById["encounter:other_world"] = [card, ...deck.filter(id => id !== card)];
  content.clues = [{ id: "clue-0", locationId: "arkham" }];
  state.privateState.tokenPoolById["held_clues:ghost"] = ["clue-0"];
  let rolls = 0;
  const result = resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => { rolls++; return 1; } });
  expect(result.ok).toBe(false);
  if (!result.ok) expect(result.error.code).toBe("ENCOUNTER_UNSUPPORTED");
  expect(rolls).toBe(0);
});

it("accepts physical Clues held by players and defeated investigators", () => {
  const { state, content } = keyWorldFixture();
  content.clues = [{ id: "held", locationId: "arkham" }, { id: "defeated", locationId: "arkham" }];
  state.players[0]!.clues = 1;
  state.privateState.tokenPoolById["held_clues:host"] = ["held"];
  state.defeatedInvestigators = [{ investigatorId: "akachi_onyele", locationId: "arkham", cause: "health", assetIds: [], clues: 1, travelTickets: [] }];
  state.privateState.tokenPoolById["defeated_clues:akachi_onyele"] = ["defeated"];
  state.privateState.tokenPoolById["held_clues:former_player"] = [];
  expect(artifactCluesAreValid(state, content)).toBe(true);
});