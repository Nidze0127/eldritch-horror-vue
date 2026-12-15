/** Server-owned definitions. Only the ordered identities belong in a snapshot. */
export interface PackIdentity {
  id: string;
  version: string;
}

export interface PackDefinition extends PackIdentity {
  requires?: readonly PackIdentity[];
  conflicts?: readonly string[];
}

/** Always include base. Dependencies must be explicitly enabled. */
export function resolvePacks<T extends PackDefinition>(
  available: readonly T[],
  enabled: readonly string[],
) {
  const registry = new Map<string, T>();
  for (const pack of available) {
    if (!pack.id.trim() || !pack.version.trim())
      throw new Error("Missing pack identity");
    if (registry.has(pack.id)) throw new Error(`Duplicate pack: ${pack.id}`);
    registry.set(pack.id, pack);
  }
  const active = new Set(["base", ...enabled]);
  if (active.size !== enabled.length + 1)
    throw new Error("Repeated pack or explicit base");
  const ordered: T[] = [];
  const visiting = new Set<string>();
  const done = new Set<string>();

  function visit(id: string) {
    if (done.has(id)) return;
    if (visiting.has(id)) throw new Error(`Cyclic dependency: ${id}`);
    const pack = registry.get(id);
    if (!pack) throw new Error(`Unavailable pack: ${id}`);
    if (id === "base" && pack.requires?.length)
      throw new Error("Base must be independent");
    visiting.add(id);
    for (const other of pack.conflicts ?? []) {
      if (active.has(other))
        throw new Error(`Incompatible packs: ${id}, ${other}`);
    }
    const dependencies = new Map<string, string>();
    for (const dependency of pack.requires ?? []) {
      if (dependencies.has(dependency.id))
        throw new Error(`Duplicate dependency: ${dependency.id}`);
      dependencies.set(dependency.id, dependency.version);
    }
    for (const key of [...dependencies.keys()].sort()) {
      if (!active.has(key)) throw new Error(`Disabled dependency: ${key}`);
      visit(key);
      if (registry.get(key)!.version !== dependencies.get(key))
        throw new Error(`Version mismatch: ${key}`);
    }
    visiting.delete(id);
    done.add(id);
    ordered.push(pack);
  }

  visit("base");
  [...enabled].sort().forEach(visit);
  return {
    ordered,
    manifest: ordered.map(({ id, version }) => ({ id, version })),
  };
}

/** Compare with the expected session before reading package-specific data. */
export function assertPackManifest(
  expected: readonly PackIdentity[],
  saved: unknown,
): void {
  if (!Array.isArray(saved) || saved.length !== expected.length)
    throw new Error("Pack list mismatch");
  expected.forEach(({ id, version }, index) => {
    const entry = saved[index];
    if (!entry || entry.id !== id || entry.version !== version) {
      throw new Error(`Expected pack ${id}@${version} at index ${index}`);
    }
  });
}
