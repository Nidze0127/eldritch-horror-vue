import { describe, expect, it } from "vitest";
import { baseGameArtifacts, validateArtifactContent } from "../src/artifacts.js";
describe("Glass of Mortlan executable content", () => {
  const card=baseGameArtifacts.find(c=>c.id==="artifact_glass_of_mortlan")!;
  it("encodes both printed effects without costs or usage limits",()=>{
    expect(card.traits).toEqual(["item","magical"]);
    expect(card.engineEffects).toEqual([{type:"spell_sixes_and_sanity_prevention",successes:2,sanity:1}]);
    expect(()=>validateArtifactContent([card])).not.toThrow();
  });
  it.each(["extra","amount","duplicate"])("rejects %s descriptor",kind=>{
    const malformed=structuredClone(card);
    if(kind==="duplicate")malformed.engineEffects!.push(malformed.engineEffects![0]!);
    else Object.assign(malformed.engineEffects![0]!,kind==="extra"?{limit:1}:{sanity:2});
    expect(()=>validateArtifactContent([malformed])).toThrow();
  });
});
