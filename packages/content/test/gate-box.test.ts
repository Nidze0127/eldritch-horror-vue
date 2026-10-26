import { describe, expect, it } from "vitest";
import { validateArtifactContent, baseGameArtifacts, type ArtifactCardData } from "../src/artifacts.js";
const card=baseGameArtifacts.find(c=>c.id==="artifact_gate_box")!;
describe("Gate Box strict authored descriptor",()=>{
  it("preserves canonical traits and both printed abilities",()=>{
    expect(card.traits).toEqual(["item","magical"]);
    expect(card.engineEffects).toEqual([{type:"other_world_aura_and_closure_clue",dice:1,clues:1}]);
  });
  it.each([{dice:2},{clues:0},{extra:true}])("rejects invalid descriptor %j",change=>{
    expect(()=>validateArtifactContent([{...card,engineEffects:[{...card.engineEffects![0],...change}]} as ArtifactCardData])).toThrow();
  });
});
