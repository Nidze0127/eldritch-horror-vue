import { composeBoard, currentBoard, locationIdSchema, routeBetween, spaceKind } from "@eldritch/protocol";
import { describe, expect, it } from "vitest";
import { baseGameBoardDimensions, baseGameLocations, baseGameRoutes, validateMapContent } from "../src/index.js";

describe("base game map content", () => {
  it("contains the PDF's 36 spaces and 70 unique typed routes", () => {
    expect(baseGameLocations).toHaveLength(36);
    expect(baseGameRoutes).toHaveLength(70);
    expect(baseGameRoutes.filter((route) => route.type === "train")).toHaveLength(11);
    expect(baseGameRoutes.filter((route) => route.type === "ship")).toHaveLength(29);
    expect(baseGameRoutes.filter((route) => route.type === "uncharted")).toHaveLength(30);
  });

  it("matches representative degrees from the source directory", () => {
    const degree = (id: string) => baseGameRoutes.filter((route) => route.source === id || route.target === id).length;
    expect(degree("san_francisco")).toBe(5);
    expect(degree("buenos_aires")).toBe(6);
    expect(degree("the_himalayas")).toBe(6);
    expect(degree("space_12")).toBe(2);
  });

  it("registers every named space to a geographic reference", () => {
    expect(baseGameLocations.filter((location) => location.name !== String(Number(location.name))).every((location) => location.geographic)).toBe(true);
    expect(baseGameLocations.every((location) => location.positionSource === "registered-scan")).toBe(true);
    expect(baseGameBoardDimensions).toEqual({ width: 1920, height: 1264 });
    expect(baseGameLocations.every((location) => location.x <= baseGameBoardDimensions.width && location.y <= baseGameBoardDimensions.height)).toBe(true);
  });

  it("rejects duplicate routes", () => {
    expect(() => validateMapContent(baseGameLocations, [...baseGameRoutes, baseGameRoutes[0]!])).toThrow(/Duplicate route/);
  });
});

it("combines two extra boards without expanding the base network registry", () => {
  const catalogue = composeBoard([
    { boardId: "base", locations: baseGameLocations },
    { boardId: "a", locations: [{ id: "a1", type: "sea" }, { id: "a2", type: "city" }] },
    { boardId: "b", locations: [{ id: "b1", type: "city" }] },
  ], [
    ...baseGameRoutes,
    { source: "london", target: "a1", type: "ship" },
    { source: "a1", target: "a2", type: "uncharted", cost: "free" },
    { source: "a2", target: "b1", type: "train", condition: "bridge" },
  ]);
  const closed = currentBoard(catalogue);
  expect(closed.routes).toHaveLength(72);
  expect(closed.adjacentLocationIds.a2).toEqual(["a1"]);
  expect(routeBetween(closed, "b1", "a2")).toBeUndefined();
  const changes = { enabled: ["bridge"], types: { a2: "sea" } };
  const restored = currentBoard(catalogue, JSON.parse(JSON.stringify(changes)));
  expect(restored.adjacentLocationIds.a2).toEqual(["a1", "b1"]);
  expect(routeBetween(restored, "b1", "a2")?.type).toBe("train");
  expect(spaceKind(restored, "a2")).toBe("sea");
  expect(spaceKind(closed, "a2")).toBe("city");
  expect(catalogue.boardIds.b1).toBe("b");
  expect(locationIdSchema.safeParse("b1").success).toBe(false);
});
