import type { LocationId } from "./index.js";

export type SpaceKind = "city" | "wilderness" | "sea";
export interface BoardRoute<Id extends string = LocationId> {
  readonly source: Id;
  readonly target: Id;
  readonly type: "train" | "ship" | "uncharted";
  readonly condition?: string;
  readonly cost?: "free" | "train" | "ship";
}
type ById<Id extends string, T> = Readonly<Partial<Record<Id, T>>>;
export interface BoardGraph<Id extends string = LocationId> {
  readonly boardIds?: ById<Id, string>;
  readonly routes: readonly BoardRoute<Id>[];
  readonly locationTypes: ById<Id, SpaceKind>;
  readonly adjacentLocationIds: ById<Id, readonly Id[]>;
}
export interface BoardChanges<Id extends string = LocationId> {
  types?: ById<Id, SpaceKind>;
  enabled?: readonly string[];
}

export function composeBoard<Id extends string>(
  boards: readonly {
    boardId: string;
    locations: readonly { id: Id; type: SpaceKind }[];
  }[],
  routes: readonly BoardRoute<Id>[],
) {
  const spaces = boards.flatMap(({ boardId, locations }) =>
    locations.map(({ id, type }) => ({ boardId, id, type })),
  );
  const ids = new Set(spaces.map((s) => s.id));
  if (
    ids.size !== spaces.length ||
    new Set(boards.map((b) => b.boardId)).size !== boards.length
  )
    throw new Error("Duplicate location or board");
  const edges = new Set<string>();
  const adjacent = new Map<Id, Id[]>(spaces.map((s): [Id, Id[]] => [s.id, []]));
  for (const { source, target } of routes) {
    const key = JSON.stringify([source, target].sort());
    if (
      !ids.has(source) ||
      !ids.has(target) ||
      source === target ||
      edges.has(key)
    )
      throw new Error("Invalid board route");
    edges.add(key);
    adjacent.get(source)!.push(target);
    adjacent.get(target)!.push(source);
  }
  return Object.freeze({
    boardIds: Object.freeze(
      Object.fromEntries(spaces.map((s) => [s.id, s.boardId])),
    ),
    locationTypes: Object.freeze(
      Object.fromEntries(spaces.map((s) => [s.id, s.type])),
    ),
    adjacentLocationIds: Object.freeze(
      Object.fromEntries(
        [...adjacent].map(([id, list]) => [id, Object.freeze(list)]),
      ),
    ),
    routes: Object.freeze(routes.map((r) => Object.freeze({ ...r }))),
  });
}

export function spaceKind<Id extends string>(map: BoardGraph<Id>, id: Id) {
  return Object.hasOwn(map.locationTypes, id)
    ? map.locationTypes[id]
    : undefined;
}

// Resolve once per command. Rebuild from the catalogue after restoring a save.
export function currentBoard<Id extends string>(
  map: BoardGraph<Id>,
  changes?: BoardChanges<Id>,
): BoardGraph<Id> {
  if (!changes && !map?.routes?.some((r) => r.condition !== undefined))
    return map;
  const types: Partial<Record<Id, SpaceKind>> = { ...map.locationTypes };
  for (const id of Object.keys(changes?.types ?? {}) as Id[]) {
    if (!spaceKind(map, id)) throw new Error("Unknown board location");
    types[id] = changes!.types![id];
  }
  const routes = map.routes.filter(
    (r) => r.condition === undefined || changes?.enabled?.includes(r.condition),
  );
  const adjacentLocationIds: Partial<Record<Id, Id[]>> = {};
  for (const id of Object.keys(types) as Id[]) {
    adjacentLocationIds[id] = routes.flatMap((r) =>
      r.source === id ? [r.target] : r.target === id ? [r.source] : [],
    );
  }
  return { ...map, locationTypes: types, routes, adjacentLocationIds };
}

export function routesFrom<Id extends string>(map: BoardGraph<Id>, id: Id) {
  return map.routes.filter((r) => r.source === id || r.target === id);
}
export function routeBetween<Id extends string>(
  map: BoardGraph<Id>,
  from: Id,
  to: Id,
) {
  return map.routes.find(
    (r) =>
      (r.source === from && r.target === to) ||
      (r.source === to && r.target === from),
  );
}
export function travelCost(route: BoardRoute<string>, step: number) {
  return route.cost ?? (step === 0 ? "free" : route.type);
}
const regions = {
  arkham: "america",
  san_francisco: "america",
  buenos_aires: "america",
  london: "europe",
  rome: "europe",
  istanbul: "europe",
  shanghai: "asia_australia",
  tokyo: "asia_australia",
  sydney: "asia_australia",
} as const;
export function regionalDeck(map: BoardGraph, id: LocationId) {
  return spaceKind(map, id) === "city" && Object.hasOwn(regions, id)
    ? regions[id as keyof typeof regions]
    : undefined;
}
