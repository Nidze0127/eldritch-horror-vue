import type { CommandResult, RuleErrorCode } from "./index.js";

export function failure(code: RuleErrorCode, message: string): CommandResult {
  return { ok: false, error: { code, message } };
}
