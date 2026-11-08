import { expect, it } from "vitest";
import { executeCommand, resolveOtherWorldEncounter } from "../src/index.js";
import { baseGameInvestigators } from "../../content/src/investigators.js";
import { keyWorldFixture } from "./silver-key-world-fixture.js";
import { holdSpell, spellContext } from "./spell-fixtures.js";
it.each(["tree", "duplicate statue", "duplicate Trish", "foreign artifact"])("rejects City 09 Norman peer Statue with %s before drawing", variant => {
 const { state, content } = keyWorldFixture();
 const sword = "artifact_sword_of_saint_jerome", statue = "artifact_grotesque_statue", card = "encounter_other_world_09";
 state.players[0]!.investigatorId = "norman_withers";
 content.investigators = { ...content.investigators, norman_withers: baseGameInvestigators.find(i => i.id === "norman_withers")! };
 holdSpell(state, "spell_feed_the_mind_01");
 state.players[0]!.artifactIds!.push(sword, statue);
 state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword && id !== statue);
 state.privateState.deckOrderById["encounter:other_world"] = [card, ...content.otherWorldEncounterIds!.filter(id => id !== card)];
 state.players[1]!.investigatorId = "trish_scarborough"; state.players[1]!.locationId = state.players[0]!.locationId;
 if (variant === "tree") { content.otherWorldEncounters = structuredClone(content.otherWorldEncounters); content.otherWorldEncounters!.find(c => c.id === card)!.sections.initial = { kind: "effects", effects: [] }; }
 if (variant === "duplicate statue") state.players[0]!.artifactIds!.push(statue);
 if (variant === "duplicate Trish") state.players.push({ ...structuredClone(state.players[1]!), id: "third" });
 if (variant === "foreign artifact") { state.players[1]!.artifactIds = ["artifact_ruby_of_rlyeh"]; state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== "artifact_ruby_of_rlyeh"); }
 const before = structuredClone(state); let rolls = 0;
 const result = resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => { rolls++; return 1; } });
 expect(result.ok).toBe(false); expect(rolls).toBe(0); expect(state).toEqual(before);
});

it("loses two Health on failed Lore after successful Will without closing the Gate", () => {
 const { state, content } = keyWorldFixture();
 const sword = "artifact_sword_of_saint_jerome", statue = "artifact_grotesque_statue", card = "encounter_other_world_09";
 state.players[0]!.investigatorId = "norman_withers";
 content.investigators = { ...content.investigators, norman_withers: baseGameInvestigators.find(i => i.id === "norman_withers")! };
 holdSpell(state, "spell_feed_the_mind_01");
 state.players[0]!.artifactIds!.push(sword, statue);
 state.privateState.deckOrderById.artifacts = state.privateState.deckOrderById.artifacts!.filter(id => id !== sword && id !== statue);
 state.privateState.deckOrderById["encounter:other_world"] = [card, ...content.otherWorldEncounterIds!.filter(id => id !== card)];
 state.players[1]!.investigatorId = "trish_scarborough"; state.players[1]!.locationId = state.players[0]!.locationId;
 content.conditions = [{ id: "condition_hallucinations_01", kind: "hallucinations", trait: "madness" }]; state.privateState.tokenPoolById["condition:hallucinations"] = ["condition_hallucinations_01"];
 const good = (r: ReturnType<typeof executeCommand>) => { if (!r.ok) throw new Error(r.error.code); return r.state; };
 const start = good(resolveOtherWorldEncounter(state, "host", "gate", content, { ...spellContext, rollDie: () => 6 }));
 const choose = (s: typeof state) => good(executeCommand(s, "host", { type: "RESOLVE_DECISION", decisionId: s.pendingDecision!.id, selectedOptionIds: [] }, content, { ...spellContext, rollDie: () => 1 }));
 const lore = choose(start); const done = choose(lore);
 expect(done.players[0]!.health).toBe(state.players[0]!.health - 2);
 expect(done.activeGateIds).toEqual(["gate"]); expect(done.otherWorldDiscardIds).toEqual([card]);
});
