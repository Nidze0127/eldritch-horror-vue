import { skillIds, type SkillId } from "@eldritch/protocol";

export type LocationEncounterEffect =
  | { kind: "asset"; trait: "item" | "weapon"; source: "reserve" | "deck" }
  | { kind: "close_encountered_gate" }
  | { kind: "discard_encountered_clue"; markerId: string }
  | { kind: "ambush_horror"; damage: number }
  | { kind: "relocate_encountered_clue"; markerId: string; destination: "nearest_sea"; locationId?: string }
  | { kind: "doom_retreat"; amount: 1 }
  | { kind: "doom_advance"; amount: 1 }
  | { kind: "discard_item_assets"; amount: 1 | 2 }
  | { kind: "discard_item_possession" }
  | { kind: "artifact"; amount: 1 }
  | { kind: "artifact"; id: "artifact_ttka_halot" | "artifact_ruby_of_rlyeh" | "artifact_grotesque_statue" }
  | { kind: "spell"; id: "spell_mists_of_releh" }
  | { kind: "spell"; amount: 1 }
  | { kind: "return_solved_mystery"; selection: "random"; shuffle: true }
  | { kind: "omen_move"; destination: "chosen"; advanceDoom: false; position?: number }
  | { kind: "omen_advance"; amount: 1 }
  | { kind: "omen_eldritch"; operation: "place" | "discard"; amount: 1; space: "green" | "chosen" }
  | { kind: "collect_encountered_clue"; markerId: string }
  | { kind: "clues" | "health" | "sanity" | "recover_health" | "recover_sanity"; amount: number }
  | { kind: "spawn_clues"; amount: number; target?: "chosen_space" }
  | { kind: "condition"; condition: string; accepted?: boolean }
  | { kind: "delay"; accepted?: boolean }
  | { kind: "discard"; target: "madness" | "blessed" }
  | { kind: "improve"; skill: SkillId | "chosen"; amount?: 1 | 2 };

export type LocationEncounterInstruction =
  /** Server-created checkpoint, never accepted by the printed-content parser. */
  | { kind: "damage_reaction"; healthLoss: number; sanityLoss: number; declinedPlayerIds: string[]; declinedAssetIds?: string[]; offered?: import("./mythos-prevention.js").MythosLossCheckpoint["offered"] }
  | { kind: "ambush"; monsterId: "monster_deep_one" | "monster_star_spawn" | "monster_cultist"; defeated: LocationEncounterInstruction; notDefeated: LocationEncounterInstruction }
  | { kind: "ambush_result"; monsterId: "monster_deep_one" | "monster_star_spawn" | "monster_cultist"; damage: number; toughness: number; defeated: LocationEncounterInstruction; notDefeated: LocationEncounterInstruction }
  | { kind: "effects"; effects: LocationEncounterEffect[]; paidCost?: true }
  | { kind: "sequence"; steps: LocationEncounterInstruction[] }
  | { kind: "choice"; options: LocationEncounterInstruction[] }
  | { kind: "optional"; cost: LocationEncounterEffect[]; reward: LocationEncounterInstruction; decline?: LocationEncounterInstruction }
  | { kind: "test"; combatStage?: "will" | "strength"; skill: SkillId; modifier: number; diceBonus?: "held_clues"; pass: LocationEncounterInstruction; fail: LocationEncounterInstruction };

const isSkill = (value: unknown): value is SkillId => skillIds.some(skill => skill === value);

/** Accept only modeled mechanical nodes. No free-form card text is interpreted. */
export function parseLocationEncounterInstruction(value: unknown, depth = 0): LocationEncounterInstruction | undefined {
  if (depth > 32 || !value || typeof value !== "object" || !("kind" in value)) return undefined;
  if (value.kind === "ambush" && "monsterId" in value && (value.monsterId === "monster_deep_one" || value.monsterId === "monster_star_spawn" || value.monsterId === "monster_cultist") && "defeated" in value && "notDefeated" in value) {
    const defeated = parseLocationEncounterInstruction(value.defeated, depth + 1);
    const notDefeated = parseLocationEncounterInstruction(value.notDefeated, depth + 1);
    return defeated && notDefeated ? { kind: "ambush", monsterId: value.monsterId, defeated, notDefeated } : undefined;
  }
  if (value.kind === "effects" && "effects" in value && Array.isArray(value.effects)) {
    if (Object.keys(value).some(key => key !== "kind" && key !== "effects")) return undefined;
    const effects: LocationEncounterEffect[] = [];
    for (const raw of value.effects as unknown[]) {
      if (!raw || typeof raw !== "object" || !("kind" in raw)) return undefined;
      if (raw.kind === "close_encountered_gate" && Object.keys(raw).length === 1 && Object.prototype.hasOwnProperty.call(raw, "kind")) { effects.push({ kind: "close_encountered_gate" }); continue; }
      if (raw.kind === "asset" && "trait" in raw && (raw.trait === "item" || raw.trait === "weapon") && "source" in raw && (raw.source === "deck" || raw.trait === "item" && raw.source === "reserve")) { effects.push({ kind: "asset", trait: raw.trait, source: raw.source }); continue; }
      if (raw.kind === "discard_encountered_clue" && "markerId" in raw && typeof raw.markerId === "string" && raw.markerId) { effects.push({ kind: raw.kind, markerId: raw.markerId }); continue; }
      if (raw.kind === "relocate_encountered_clue" && "markerId" in raw && typeof raw.markerId === "string" && "destination" in raw && raw.destination === "nearest_sea") { effects.push({ kind: raw.kind, markerId: raw.markerId, destination: raw.destination }); continue; }
      if (raw.kind === "doom_retreat" && "amount" in raw && raw.amount === 1) { effects.push({ kind: raw.kind, amount: 1 }); continue; }
      if (raw.kind === "doom_advance" && Object.keys(raw).length === 2 && Object.prototype.propertyIsEnumerable.call(raw, "kind") && Object.prototype.propertyIsEnumerable.call(raw, "amount") && "amount" in raw && raw.amount === 1) { effects.push({ kind: raw.kind, amount: 1 }); continue; }
      if (raw.kind === "discard_item_assets" && "amount" in raw && (raw.amount === 1 || raw.amount === 2)) { effects.push({ kind: raw.kind, amount: raw.amount }); continue; }
      if (raw.kind === "discard" && Object.keys(raw).length === 2 && "target" in raw && raw.target === "item") { effects.push({ kind: "discard_item_possession" }); continue; }
      if (raw.kind === "artifact") {
        if (Object.keys(raw).length === 2 && Object.hasOwn(raw, "kind") && Object.hasOwn(raw, "amount") && "amount" in raw && raw.amount === 1) {
          effects.push({ kind: "artifact", amount: 1 });
          continue;
        }
        if (Object.keys(raw).length !== 2 || !("id" in raw) || (raw.id !== "artifact_ttka_halot" && raw.id !== "artifact_ruby_of_rlyeh" && raw.id !== "artifact_grotesque_statue")) return undefined;
        effects.push({ kind: "artifact", id: raw.id });
        continue;
      }
      if (raw.kind === "spell") {
        if ("amount" in raw && raw.amount === 1 && Object.keys(raw).length === 2) { effects.push({ kind: "spell", amount: 1 }); continue; }
        if (Object.keys(raw).length !== 2 || !("id" in raw) || raw.id !== "spell_mists_of_releh") return undefined;
        effects.push({ kind: "spell", id: raw.id });
        continue;
      }
      if (raw.kind === "return_solved_mystery" && "selection" in raw && raw.selection === "random" && "shuffle" in raw && raw.shuffle === true) effects.push({ kind: "return_solved_mystery", selection: "random", shuffle: true });
      else if (raw.kind === "omen_move" && "destination" in raw && raw.destination === "chosen" && "advanceDoom" in raw && raw.advanceDoom === false) effects.push({ kind: "omen_move", destination: "chosen", advanceDoom: false });
      else if (raw.kind === "omen_advance" && "amount" in raw && raw.amount === 1) effects.push({ kind: "omen_advance", amount: 1 });
      else if (raw.kind === "omen_eldritch" && "operation" in raw && "space" in raw && "amount" in raw && raw.amount === 1
        && (raw.operation === "place" && raw.space === "green" || raw.operation === "discard" && raw.space === "chosen")) effects.push({ kind: "omen_eldritch", operation: raw.operation, space: raw.space, amount: 1 });
      else if (raw.kind === "collect_encountered_clue" && "markerId" in raw && typeof raw.markerId === "string" && raw.markerId) effects.push({ kind: "collect_encountered_clue", markerId: raw.markerId });
      else if (raw.kind === "delay" && Object.keys(raw).length === 1 && Object.prototype.propertyIsEnumerable.call(raw, "kind")) effects.push({ kind: "delay" });
      else if (raw.kind === "discard" && "target" in raw && (raw.target === "madness" || raw.target === "blessed")) effects.push({ kind: "discard", target: raw.target });
      else if (raw.kind === "condition" && "condition" in raw && Object.keys(raw).length === 2 && Object.prototype.propertyIsEnumerable.call(raw, "kind") && Object.prototype.propertyIsEnumerable.call(raw, "condition") && typeof raw.condition === "string" && raw.condition) effects.push({ kind: "condition", condition: raw.condition });
      else if (raw.kind === "improve" && Object.keys(raw).length === 2 && "skill" in raw && (raw.skill === "chosen" || isSkill(raw.skill))) effects.push({ kind: "improve", skill: raw.skill });
      else if ("amount" in raw && typeof raw.amount === "number" && Number.isInteger(raw.amount)) {
        if (Object.keys(raw).length === 2 && Object.prototype.propertyIsEnumerable.call(raw, "kind") && Object.prototype.propertyIsEnumerable.call(raw, "amount") && (raw.kind === "clues" || (raw.kind === "health" || raw.kind === "sanity") && raw.amount <= 0
          || (raw.kind === "recover_health" || raw.kind === "recover_sanity") && raw.amount >= 0)) {
          effects.push({ kind: raw.kind, amount: raw.amount });
        } else if (raw.kind === "spawn_clues" && raw.amount >= 0 && (!("target" in raw) || raw.target === "chosen_space")) {
          effects.push({ kind: "spawn_clues", amount: raw.amount, ...("target" in raw ? { target: "chosen_space" as const } : {}) });
        } else return undefined;
      } else return undefined;
    }
    return { kind: "effects", effects };
  }
  if ((value.kind === "sequence" && "steps" in value && Array.isArray(value.steps))
    || (value.kind === "choice" && "options" in value && Array.isArray(value.options))) {
    if (Object.keys(value).some(key => key !== "kind" && key !== (value.kind === "sequence" ? "steps" : "options"))) return undefined;
    const nodes: unknown[] = value.kind === "sequence" ? (value as { steps: unknown[] }).steps : (value as { options: unknown[] }).options;
    if (value.kind === "choice" && !nodes.length) return undefined;
    const parsed = Array.from(nodes, node => parseLocationEncounterInstruction(node, depth + 1));
    if (parsed.some(node => !node)) return undefined;
    return value.kind === "sequence" ? { kind: "sequence", steps: parsed as LocationEncounterInstruction[] } : { kind: "choice", options: parsed as LocationEncounterInstruction[] };
  }
  if (value.kind === "test" && "skill" in value && isSkill(value.skill) && "modifier" in value && typeof value.modifier === "number" && Number.isInteger(value.modifier) && "pass" in value && "fail" in value) {
    if (Object.keys(value).some(key => !["kind", "skill", "modifier", "diceBonus", "pass", "fail"].includes(key))) return undefined;
    if ("diceBonus" in value && value.diceBonus !== "held_clues") return undefined;
    const pass = parseLocationEncounterInstruction(value.pass, depth + 1);
    const fail = parseLocationEncounterInstruction(value.fail, depth + 1);
    if (pass && fail) return { kind: "test", skill: value.skill, modifier: value.modifier, ...("diceBonus" in value ? { diceBonus: "held_clues" as const } : {}), pass, fail };
  }
  if (value.kind === "optional" && "cost" in value && "reward" in value) {
    if (Object.keys(value).some(key => !["kind", "cost", "reward", "decline"].includes(key))) return undefined;
    const cost = parseLocationEncounterInstruction({ kind: "effects", effects: value.cost }, depth + 1);
    const reward = parseLocationEncounterInstruction(value.reward, depth + 1);
    const decline = "decline" in value ? parseLocationEncounterInstruction(value.decline, depth + 1) : undefined;
    if ("decline" in value && !decline) return undefined;
    if (cost?.kind === "effects" && reward) {
      // Item payment is a single atomic owner selection, never a partially paid bundle.
      const singleItem = cost.effects.length === 1 && (cost.effects[0]?.kind === "discard_item_possession" || cost.effects[0]?.kind === "discard_item_assets" && cost.effects[0].amount === 1);
      const ordinaryCost = cost.effects.every(effect => effect.kind === "delay" || effect.kind === "condition"
        || (effect.kind === "clues" || effect.kind === "health" || effect.kind === "sanity") && effect.amount <= 0);
      if (singleItem || ordinaryCost) return { kind: "optional", cost: cost.effects, reward, ...(decline ? { decline } : {}) };
    }
  }
  return undefined;
}

export function encounterInstructionLabel(instruction: LocationEncounterInstruction): string {
  if (instruction.kind === "ambush" || instruction.kind === "ambush_result") return `Resolve a ${instruction.monsterId === "monster_cultist" ? "Cultist" : instruction.monsterId === "monster_star_spawn" ? "Star Spawn" : "Deep One"} ambush`;
  if (instruction.kind === "test") return `Test ${instruction.skill}${instruction.modifier ? ` (${instruction.modifier > 0 ? "+" : ""}${instruction.modifier})` : ""}${instruction.diceBonus ? "; roll 1 additional die per held Clue" : ""}`;
  if (instruction.kind === "sequence") return instruction.steps.map(encounterInstructionLabel).join("; then ");
  if (instruction.kind !== "effects") return "Resolve the printed encounter choice";
  return instruction.effects.map(effect => {
    if (effect.kind === "close_encountered_gate") return "Close this Gate";
    if (effect.kind === "asset") return effect.source === "reserve" ? "Gain 1 Item Asset of your choice from the reserve" : `Gain 1 random ${effect.trait === "weapon" ? "Weapon" : "Item"} Asset from the deck`;
    if (effect.kind === "discard_encountered_clue") return "Discard this Clue";
    if (effect.kind === "ambush_horror") return "Resolve ambush Horror loss";
    if (effect.kind === "relocate_encountered_clue") return "Move this Clue to the nearest Sea space";
    if (effect.kind === "doom_retreat") return "Retreat Doom by 1";
    if (effect.kind === "doom_advance") return "Advance Doom by 1";
    if (effect.kind === "discard_item_assets") return `Discard ${effect.amount} Item Assets`;
    if (effect.kind === "discard_item_possession") return "Discard 1 Item possession";
    if (effect.kind === "artifact" && "amount" in effect) return "Gain 1 Artifact";
    if (effect.kind === "artifact") return effect.id === "artifact_grotesque_statue" ? "Gain Grotesque Statue" : effect.id === "artifact_ruby_of_rlyeh" ? "Gain Ruby of R'lyeh" : "Gain T'tka Halot";
    if (effect.kind === "spell") return "id" in effect ? "Gain Mists of Releh" : "Gain 1 random Spell";
    if (effect.kind === "return_solved_mystery") return "Shuffle a random solved Mystery back into its deck";
    if (effect.kind === "omen_move") return "Move Omen without advancing Doom";
    if (effect.kind === "omen_advance") return "Advance Omen by 1";
    if (effect.kind === "omen_eldritch") return `${effect.operation === "place" ? "Place" : "Discard"} 1 Omen Eldritch token`;
    if (effect.kind === "collect_encountered_clue") return "Gain this Clue";
    if (effect.kind === "condition") return `Gain ${effect.condition.replaceAll("_", " ")}`;
    if (effect.kind === "delay") return "Become Delayed";
    if (effect.kind === "discard") return `Discard a ${effect.target} Condition`;
    if (effect.kind === "improve") return `Improve ${effect.skill === "chosen" ? "a skill" : effect.skill}`;
    if (effect.kind === "spawn_clues") return `Spawn ${effect.amount} Clue${effect.amount === 1 ? "" : "s"}`;
    const label = effect.kind.replaceAll("_", " ");
    return `${effect.amount < 0 ? "Spend" : effect.kind.startsWith("recover") ? "" : "Gain"} ${Math.abs(effect.amount)} ${label}`.trim();
  }).join(", ") || "No effect";
}
