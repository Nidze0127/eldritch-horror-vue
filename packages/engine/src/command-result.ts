import type { GameEvent } from "@eldritch/protocol";
import type { CommandResult, GameState, RuleErrorCode } from "./index.js";

export function failure(code: RuleErrorCode, message: string): CommandResult {
  return { ok: false, error: { code, message } };
}

export function success(state: GameState, events: GameEvent[]): CommandResult {
  state.stateVersion += 1;
  return { ok: true, state, events };
}
