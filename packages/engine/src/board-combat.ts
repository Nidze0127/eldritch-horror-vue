import type { StandardCombatInput, StandardCombatResult } from "./combat.js";
import type { MonsterInstance } from "./index.js";
import type { MythosLossCheckpoint } from "./mythos-prevention.js";

/** Server-private single combat, retained across the two distinct ordinary-loss effects. */
export interface BoardCombatCheckpoint {
  playerId: string;
  instance: MonsterInstance;
  binding: string;
  input: StandardCombatInput;
  stage: "horror" | "strength";
  result: StandardCombatResult;
  loss: MythosLossCheckpoint;
  sanityLost: number;
  advanceEncounter: boolean;
}
