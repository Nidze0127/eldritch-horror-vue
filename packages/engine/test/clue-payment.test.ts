import { describe, expect, it } from "vitest";
import { createLobby, type GameContent, type GameState } from "../src/index.js";
import { consumeCluePayment, quoteCluePayment, type CluePaymentQuote } from "../src/clue-payment.js";

const content: GameContent = {
  map: { routes: [], adjacentLocationIds: {}, locationTypes: {} },
  investigators: {}, mysteryIdsByAncientOne: {}, mysteryTargetsById: {},
  clues: [{ id: "a", locationId: "arkham" }, { id: "b", locationId: "rome" }],
};
function fixture(): GameState {
  const state = createLobby(["payer", "colleague"]);
  Object.assign(state.players[0]!, { investigatorId: "norman_withers", clues: 1, sanity: 5 });
  state.privateState.tokenPoolById = { clues: ["b"], "held_clues:payer": ["a"], clue_discard: [] };
  return state;
}
function quote(state: GameState, amount = 1, mode: "clues" | "norman" = "clues"): CluePaymentQuote {
  const result = quoteCluePayment(state, "payer", amount, mode, content);
  if (!result) throw Error("fixture payment must be available");
  return result;
}

describe("conserved Clue payments", () => {
  it("quotes without mutation, then consumes exact physical tokens without Norman usage", () => {
    const state = fixture(), snapshot = structuredClone(state);
    const payment = quote(state);
    expect(state).toEqual(snapshot);
    expect(consumeCluePayment(state, JSON.parse(JSON.stringify(payment)), content)).toBe(true);
    expect(state.players[0]!.clues).toBe(0);
    expect(state.players[0]!.sanity).toBe(5);
    expect(state.privateState.tokenPoolById).toEqual({ clues: ["b"], "held_clues:payer": [], clue_discard: ["a"] });
    expect(state.privateState.investigatorAbilityUsage?.normanClueSubstitutions ?? []).toEqual([]);
    expect(consumeCluePayment(state, payment, content)).toBe(false);
  });
  it("pays nominal two with one physical Clue and one Sanity", () => {
    const state = fixture();
    expect(consumeCluePayment(state, quote(state, 2, "norman"), content)).toBe(true);
    expect(state.players[0]!).toMatchObject({ clues: 0, sanity: 4 });
    expect(state.privateState.tokenPoolById.clue_discard).toEqual(["a"]);
    expect(state.privateState.investigatorAbilityUsage!.normanClueSubstitutions).toHaveLength(1);
  });
  it("pays nominal one with zero Clues and consumes Norman exactly once", () => {
    const state = fixture();
    state.players[0]!.clues = 0;
    state.privateState.tokenPoolById = { clues: ["a", "b"] };
    const pools = structuredClone(state.privateState.tokenPoolById);
    const payment = quote(state, 1, "norman");
    expect(consumeCluePayment(state, payment, content)).toBe(true);
    expect(state.players[0]!).toMatchObject({ clues: 0, sanity: 4 });
    expect(state.privateState.tokenPoolById).toEqual(pools);
    const snapshot = structuredClone(state);
    expect(consumeCluePayment(state, payment, content)).toBe(false);
    expect(state).toEqual(snapshot);
  });
  it.each([0, -1, 0.5, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1])("rejects invalid nominal cost %s without mutation", cost => {
    const state = fixture(), snapshot = structuredClone(state);
    expect(quoteCluePayment(state, "payer", cost, "norman", content)).toBeUndefined();
    expect(state).toEqual(snapshot);
  });
  const mutations: [string, (state: GameState) => void][] = [
    ["different held identity", s => { s.privateState.tokenPoolById.clues = ["a"]; s.privateState.tokenPoolById["held_clues:payer"] = ["b"]; }],
    ["different round", s => { s.turnNumber++; }],
    ["different version", s => { s.stateVersion++; }],
    ["missing reserve token", s => { s.privateState.tokenPoolById.clues = []; }],
    ["inflated count", s => { s.players[0]!.clues = 2; }],
    ["last Sanity", s => { s.players[0]!.sanity = 1; }],
    ["defeated payer", s => { s.players[0]!.defeated = true; }],
    ["eliminated payer", s => { s.players[0]!.eliminated = true; }],
    ["wrong investigator", s => { s.players[0]!.investigatorId = "jim_culver"; }],
    ["duplicate payer", s => { s.players.push(structuredClone(s.players[0]!)); }],
  ];
  it.each(mutations)("rejects stale %s before any resource mutation", (_label, change) => {
    const state = fixture(), payment = quote(state, 2, "norman");
    change(state);
    const snapshot = structuredClone(state);
    expect(consumeCluePayment(state, payment, content)).toBe(false);
    expect(state).toEqual(snapshot);
  });
  it("rejects changed quoted actual cost without spending Norman Sanity", () => {
    const state = fixture(), payment = quote(state, 2, "norman"), snapshot = structuredClone(state);
    payment.cluesSpent = 0;
    expect(consumeCluePayment(state, payment, content)).toBe(false);
    expect(state).toEqual(snapshot);
  });
  it.each(["clues", "norman"] as const)("rejects an older %s quote after a conserved gain without a version change", mode => {
    const state = fixture(), nominal = mode === "norman" ? 2 : 1;
    const payment = quote(state, nominal, mode);
    state.privateState.tokenPoolById["held_clues:payer"]!.push(state.privateState.tokenPoolById.clues!.shift()!);
    state.players[0]!.clues++;
    const snapshot = structuredClone(state);
    const refreshed = quote(state, nominal, mode);
    expect(refreshed).toMatchObject({ round: payment.round, stateVersion: payment.stateVersion,
      cluesSpent: payment.cluesSpent, sanitySpent: payment.sanitySpent, heldClueIds: ["a", "b"] });
    expect(consumeCluePayment(state, payment, content)).toBe(false);
    expect(state).toEqual(snapshot);
    expect(consumeCluePayment(state, refreshed, content)).toBe(true);
    expect(state.players[0]!.clues).toBe(1);
    expect(state.privateState.tokenPoolById["held_clues:payer"]).toEqual(["b"]);
    expect(state.privateState.tokenPoolById.clue_discard).toEqual(["a"]);
    expect(state.players[0]!.sanity).toBe(mode === "norman" ? 4 : 5);
  });
  it("validates complete physical inventory even for zero-token Norman payment", () => {
    const state = fixture();
    state.privateState.tokenPoolById.clues = [];
    const snapshot = structuredClone(state);
    expect(quoteCluePayment(state, "payer", 1, "norman", content)).toBeUndefined();
    expect(state).toEqual(snapshot);
  });
  it("does not accept an unavailable ordinary payment or colleague's Norman ability", () => {
    const state = fixture();
    expect(quoteCluePayment(state, "payer", 2, "clues", content)).toBeUndefined();
    expect(quoteCluePayment(state, "colleague", 1, "norman", content)).toBeUndefined();
  });
});
