import type { LocationEncounterInstruction } from "./encounter-instructions.js";

/** A newly gained Spell may have an unimplemented reaction during later instructions. */
export function hasNonterminalSpell(node: LocationEncounterInstruction, followed = false): boolean {
  switch (node.kind) {
    case "effects":
      return node.effects.some((effect, index) => effect.kind === "spell" && (followed || index < node.effects.length - 1));
    case "sequence":
      return node.steps.some((step, index) => hasNonterminalSpell(step, followed || index < node.steps.length - 1));
    case "choice":
      return node.options.some(option => hasNonterminalSpell(option, followed));
    case "optional":
      return node.cost.some(effect => effect.kind === "spell") || hasNonterminalSpell(node.reward, followed) || !!node.decline && hasNonterminalSpell(node.decline, followed);
    case "test":
      return hasNonterminalSpell(node.pass, followed) || hasNonterminalSpell(node.fail, followed);
    case "ambush":
    case "ambush_result":
      return hasNonterminalSpell(node.defeated, followed) || hasNonterminalSpell(node.notDefeated, followed);
    case "damage_reaction":
      return false;
  }
}
