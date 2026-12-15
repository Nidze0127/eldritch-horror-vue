import type { StandardCombatInput, StandardCombatResult } from "./combat.js";
import type { GameContent, MonsterInstance } from "./index.js";
import type { MythosLossCheckpoint } from "./mythos-prevention.js";

/** Server-private single combat, retained across the two distinct ordinary-loss effects. */
export interface BoardCombatCheckpoint {
  playerId: string;
  instance: MonsterInstance;
  binding: string;
  input: StandardCombatInput;
  stage: "horror" | "kerosene" | "strength";
  keroseneDecisionId?: string;
  spentKerosene?: true;
  result: StandardCombatResult;
  loss: MythosLossCheckpoint;
  sanityLost: number;
  advanceEncounter: boolean;
}

export const keroseneId = "asset_kerosene";
export const boardWeaponStrengthBonuses: ReadonlyMap<string, number> = new Map([
  ["asset_38_revolver", 2],
  ["asset_45_automatic", 3],
]);

export function verifiedCombatItem(content: GameContent, id: string): boolean {
  const definitions = content.assets.filter(card => card.id === id);
  const card = definitions[0];
  return definitions.length === 1 && card?.nonCombatEncounterSupport === "irrelevant"
    && card.engineEffects.length === 0 && !!card.traits?.includes("item")
    && (id === keroseneId || boardWeaponStrengthBonuses.has(id) && card.traits.includes("weapon"));
}
