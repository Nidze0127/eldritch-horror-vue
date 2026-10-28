import { expect, it } from "vitest";
import { artifactCluesAreValid } from "../src/statue.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";

it("rejects a physical Clue assigned to a nonexistent defeated investigator", () => {
  const { state, content } = keyWorldFixture();
  content.clues = [{ id: "lost", locationId: "arkham" }];
  state.privateState.tokenPoolById["defeated_clues:akachi_onyele"] = ["lost"];
  expect(artifactCluesAreValid(state, content)).toBe(false);
});

it("validates defeated sheet counts and permits an empty legacy zone", () => {
  const { state, content } = keyWorldFixture();
  content.clues = [{ id: "lost", locationId: "arkham" }];
  state.defeatedInvestigators = [
    {
      investigatorId: "akachi_onyele",
      locationId: "arkham",
      cause: "health",
      assetIds: [],
      clues: 1,
      travelTickets: [],
    },
  ];
  state.privateState.tokenPoolById["defeated_clues:akachi_onyele"] = ["lost"];
  state.privateState.tokenPoolById["defeated_clues:stale"] = [];
  expect(artifactCluesAreValid(state, content)).toBe(true);
  state.defeatedInvestigators[0]!.clues = 0;
  expect(artifactCluesAreValid(state, content)).toBe(false);
  state.defeatedInvestigators[0]!.clues = 1;
  state.defeatedInvestigators.push({ ...state.defeatedInvestigators[0]! });
  expect(artifactCluesAreValid(state, content)).toBe(false);
});
