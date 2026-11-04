import { describe, expect, it } from "vitest";
import { bindResearchInstruction } from "../src/research-instructions.js";

describe("Research encountered Clue authored fields", () => {
  it.each([
    { kind: "encountered_clue", operation: "gain", unknownRule: true },
    { kind: "encountered_clue", operation: "discard", unknownRule: true },
    { kind: "encountered_clue", operation: "relocate", destination: "nearest_sea", unknownRule: true },
  ])("rejects unsupported authored fields before binding $operation", effect => {
    expect(bindResearchInstruction({ kind: "effects", effects: [effect] }, "server-clue")).toBeUndefined();
  });
  it("continues to bind a source markerId to the server-selected marker", () => {
    expect(bindResearchInstruction({ kind: "effects", effects: [{ kind: "encountered_clue", operation: "gain", markerId: "untrusted" }] }, "server-clue"))
      .toEqual({ kind: "effects", effects: [{ kind: "collect_encountered_clue", markerId: "server-clue" }] });
  });
});
