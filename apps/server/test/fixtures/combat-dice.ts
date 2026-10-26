import type { EngineContext } from "@eldritch/engine";
import type { GameCommand } from "@eldritch/protocol";

/** Control dice at the real engine boundary; never rewrite completed checkpoints. */
export function useFixedCombatDie(room: unknown, die: number): void {
  const internal = room as { createEngineContext(command: GameCommand): EngineContext | undefined };
  const original = internal.createEngineContext.bind(room);
  internal.createEngineContext = command => {
    const context = original(command);
    return context ? { ...context, rollDie: () => die } : context;
  };
}
