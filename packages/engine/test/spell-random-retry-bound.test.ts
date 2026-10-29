import { expect, it } from "vitest";
import { baseGameSpells } from "../../content/src/spells.js";
import { createLobby, type EngineContext, type GameContent } from "../src/index.js";
import { createSpellInventory, gainSpell } from "../src/spells.js";

it("rejects an endless sequence of duplicate draws without changing state", () => {
  const context: EngineContext = { shuffle: items => [...items], rollDie: () => 6, createId: () => "id", drawToken: pool => ({ token: pool[0]!, remaining: pool.slice(1) }) };
  const content: GameContent = { spells: baseGameSpells, map: { adjacentLocationIds: {}, routes: [], locationTypes: {} }, investigators: {}, assets: [], mysteryIdsByAncientOne: {}, mysteryTargetsById: {} };
  const state = createLobby(["host", "guest"]); state.phase = "action";
  state.privateState.spells = createSpellInventory(baseGameSpells, ["host", "guest"], context);
  state.privateState.spells.deck = state.privateState.spells.deck.filter(id => id !== "spell_mists_of_releh_01");
  state.privateState.spells.heldByPlayer.host = ["spell_mists_of_releh_01"];
  const original = structuredClone(state);
  let calls = 0;
  const result = gainSpell(state, "host", { type: "random" }, content, { ...context, shuffle: items => {
    if (++calls > 256) throw new Error("test guard");
    return [...items];
  } });
  expect(result).toMatchObject({ ok: false, error: { code: "SPELL_RANDOM_INPUT_INVALID" } });
  expect(calls).toBe(256);
  expect(state).toEqual(original);
});

it("accepts a valid draw on the last permitted reshuffle", () => {
  const context: EngineContext = { shuffle: items => [...items], rollDie: () => 6, createId: () => "id", drawToken: pool => ({ token: pool[0]!, remaining: pool.slice(1) }) };
  const content: GameContent = { spells: baseGameSpells, map: { adjacentLocationIds: {}, routes: [], locationTypes: {} }, investigators: {}, assets: [], mysteryIdsByAncientOne: {}, mysteryTargetsById: {} };
  const state = createLobby(["host", "guest"]); state.phase = "action";
  state.privateState.spells = createSpellInventory(baseGameSpells, ["host", "guest"], context);
  state.privateState.spells.deck = state.privateState.spells.deck.filter(id => id !== "spell_mists_of_releh_01");
  state.privateState.spells.heldByPlayer.host = ["spell_mists_of_releh_01"];
  let calls = 0;
  const result = gainSpell(state, "host", { type: "random" }, content, { ...context, shuffle: items => ++calls === 256 ? [...items].reverse() : [...items] });
  expect(result.ok).toBe(true);
  expect(calls).toBe(256);
  if (result.ok) expect(result.events).toEqual([{ type: "SPELL_GAINED", playerId: "host", spellId: "spell_instill_bravery" }]);
});
