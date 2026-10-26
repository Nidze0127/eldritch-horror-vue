import assert from "node:assert/strict";
import { readMythosLifecycle } from "../../web/app/game/mythos-lifecycle.js";

describe("client Mythos lifecycle synchronization", () => {
  it("copies retained identities on initial/reconnect snapshots and clears them on room switch", () => {
    const wire = { ongoingMythosCardIds: '["mythos_green_10"]', mythosDiscardIds: '["mythos_green_04"]' };
    const initial = readMythosLifecycle(wire);
    assert.deepEqual(initial.ongoingMythosCardIds, ["mythos_green_10"]);
    initial.ongoingMythosCardIds.pop(); initial.mythosDiscardIds.pop();
    assert.deepEqual(readMythosLifecycle(wire), { ongoingMythosCardIds: ["mythos_green_10"], mythosDiscardIds: ["mythos_green_04"] });
    assert.deepEqual(readMythosLifecycle({}), { ongoingMythosCardIds: [], mythosDiscardIds: [] });
    assert.deepEqual(readMythosLifecycle({ ongoingMythosCardIds: "[]", mythosDiscardIds: '["mythos_green_10"]' }), { ongoingMythosCardIds: [], mythosDiscardIds: ["mythos_green_10"] });
  });
});
