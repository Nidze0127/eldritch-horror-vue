import type { EngineContext, GameState, MonsterInstance } from "./index.js";

/** Physical disposition only; callers retain their existing defeat effects and timing. */
export function returnDefeatedMonster(state: GameState, instance: MonsterInstance, type: "normal" | "epic", context?: EngineContext): string | undefined {
  if (type === "epic") return undefined;
  const key = instance.setAside ? `set_aside:${instance.monsterId}` : "monsters";
  const returned = [...(state.privateState.tokenPoolById[key] ?? []), instance.monsterId];
  if (instance.setAside || returned.length < 2) {
    state.privateState.tokenPoolById[key] = returned;
    return undefined;
  }
  if (!context) return "The defeated Monster's cup return requires server randomness.";
  try {
    const shuffled = context.shuffle([...returned]);
    if (!Array.isArray(shuffled) || shuffled.length !== returned.length
      || JSON.stringify([...shuffled].sort()) !== JSON.stringify([...returned].sort())) return "The Monster cup shuffle must preserve every physical copy.";
    state.privateState.tokenPoolById[key] = shuffled;
    return undefined;
  } catch {
    return "The defeated Monster's cup shuffle input is invalid.";
  }
}
