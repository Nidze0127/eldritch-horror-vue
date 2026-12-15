import { beginReaction } from "./start-reaction.js";
import type { GameCommand, GameEvent } from "@eldritch/protocol";
import { spawnClueFromPool } from "./board-clues.js";
import { openGateFromStack } from "./board-spawn.js";
import { failure, success } from "./command-result.js";
import { conditionPoolKey } from "./condition-inventory.js";
import type { EngineContext } from "./engine-context.js";
import { initializeExpeditionDeck, validateExpeditionSetupCatalog } from "./expeditions.js";
import type { CommandResult, GameContent, GameState } from "./index.js";
import { initializeResearchDeck, validateResearchSetupCatalog } from "./research-setup.js";
import {
  shufflePhysicalIds, buildArtifactDeck, buildGateStack, buildLocationEncounterDecks, buildMonsterPool,
  buildMythosDeck, type ResearchEncounterDeckId,
} from "./setup.js";
import { createSpellInventory } from "./spells.js";
import { grantStartingSpells } from "./starting-spells.js";

type LobbyCommand = Extract<GameCommand, { type: "SELECT_INVESTIGATOR" | "SELECT_ANCIENT_ONE" | "START_GAME" }>;

function mysteryTargetValue(target: GameContent["mysteryTargetsById"][string], investigatorCount: number): number {
  if (target === "half_investigator_count") return Math.ceil(investigatorCount / 2);
  if (target === "twice_investigator_count") return investigatorCount * 2;
  if (target === "investigator_count") return investigatorCount;
  return 1;
}

export function targetForMystery(content: GameContent, mysteryId: string, investigatorCount: number): number | undefined {
  const target = content.mysteryTargetsById[mysteryId];
  return target ? mysteryTargetValue(target, investigatorCount) : undefined;
}

export function resolveLobbyCommand(
  state: GameState, next: GameState, actorIndex: number, command: LobbyCommand,
  content: GameContent, context?: EngineContext,
): CommandResult {
  const actor = next.players[actorIndex]!;
  const actorPlayerId = actor.id;
  if (command.type === "SELECT_INVESTIGATOR") {
    if (state.phase !== "lobby") return failure("WRONG_PHASE", "Investigators can only be selected in the lobby.");
    if (state.players.some((player) => player.id !== actorPlayerId && player.investigatorId === command.investigatorId)) {
      return failure("INVESTIGATOR_TAKEN", "That investigator has already been selected.");
    }
    actor.investigatorId = command.investigatorId;
    return success(next, [
      { type: "INVESTIGATOR_SELECTED", playerId: actorPlayerId, investigatorId: command.investigatorId },
    ]);
  }

  if (command.type === "SELECT_ANCIENT_ONE") {
    if (state.phase !== "lobby") return failure("WRONG_PHASE", "The Ancient One can only be selected in the lobby.");
    if (state.players[0]?.id !== actorPlayerId) return failure("NOT_HOST", "Only the host can select the Ancient One.");
    next.ancientOneId = command.ancientOneId;
    return success(next, [{ type: "ANCIENT_ONE_SELECTED", ancientOneId: command.ancientOneId }]);
  }

  return startGame(state, next, actorPlayerId, content, context);
}

function initializeInvestigators(next: GameState, content: GameContent, events: GameEvent[]): CommandResult | undefined {
  for (const player of next.players) {
    const setup = content.investigators[player.investigatorId!];
    if (!setup) return failure("INVESTIGATOR_CONTENT_MISSING", "The selected investigator has no setup data.");
    player.locationId = setup.startingLocationId;
    player.health = setup.health;
    player.sanity = setup.sanity;
    player.maxHealth = setup.health;
    player.maxSanity = setup.sanity;
    player.travelTickets = [];
    player.assetIds = [...setup.startingAssetIds];
    player.conditionIds = [];
    player.clues = setup.startingClues;
    if (content.clues?.length) next.privateState.tokenPoolById[`held_clues:${player.id}`] = next.privateState.tokenPoolById.clues.splice(0, setup.startingClues);
    player.skillImprovements = {};
    events.push(...player.assetIds.map((assetId) => ({
      type: "ASSET_GAINED" as const,
      playerId: player.id,
      assetId,
      source: "setup" as const,
    })));
  }
  events.push({ type: "RESERVE_REFILLED", assetIds: [...next.reserveAssetIds] });
}

function startGame(
  state: GameState, next: GameState, actorPlayerId: string, content: GameContent, context?: EngineContext,
): CommandResult {
  if (state.phase !== "lobby") return failure("WRONG_PHASE", "The game has already started.");
  if (state.players[0]?.id !== actorPlayerId) return failure("NOT_HOST", "Only the host can start the game.");
  if (!state.ancientOneId) return failure("ANCIENT_ONE_REQUIRED", "Select an Ancient One before starting the game.");
  if (state.players.length < 2) return failure("NOT_ENOUGH_PLAYERS", "At least two players are required.");
  if (state.players.some((player) => !player.investigatorId)) {
    return failure("INVESTIGATOR_REQUIRED", "Every player must select an investigator.");
  }
  if (content.expeditionEncounters !== undefined) {
    const invalidExpedition = validateExpeditionSetupCatalog(content.expeditionEncounters, content.map);
    if (invalidExpedition) return failure("EXPEDITION_CONTENT_MISSING", invalidExpedition);
  }
  if (content.researchEncounterSetup !== undefined) {
    const invalidResearch = validateResearchSetupCatalog(content.researchEncounterSetup);
    if (invalidResearch) return failure("ENCOUNTER_CONTENT_MISSING", invalidResearch);
  }
  const mysteryIds = content.mysteryIdsByAncientOne[state.ancientOneId];
  if (!mysteryIds?.length || new Set(mysteryIds).size !== mysteryIds.length) {
    return failure("MYSTERY_CONTENT_MISSING", "The selected Ancient One requires a nonempty deck of distinct Mysteries.");
  }
  const assetCatalogIds = content.assets.map(({ id }) => id);
  if (new Set(assetCatalogIds).size !== assetCatalogIds.length) {
    return failure("ASSET_CONTENT_MISSING", "The Asset catalog contains duplicate IDs.");
  }
  const startingAssetIds = next.players.flatMap((player) =>
    content.investigators[player.investigatorId!]?.startingAssetIds ?? [],
  );
  if (startingAssetIds.some((id) => !assetCatalogIds.includes(id))) {
    return failure("ASSET_CONTENT_MISSING", "An investigator starting Asset is missing from the Asset catalog.");
  }
  const availableAssetIds = assetCatalogIds.filter((id) => !startingAssetIds.includes(id));
  if (availableAssetIds.length < 4) {
    return failure("ASSET_CONTENT_MISSING", "At least four Assets must remain after granting starting possessions.");
  }
  if (!context) return failure("RANDOM_INPUT_REQUIRED", "Starting the game requires deterministic random input.");
  const shuffledMysteries = [...context.shuffle([...mysteryIds])];
  const activeMysteryId = shuffledMysteries.shift()!;
  const mysteryTarget = targetForMystery(content, activeMysteryId, state.players.length);
  if (!mysteryTarget) return failure("MYSTERY_CONTENT_MISSING", `Mystery target is missing for ${activeMysteryId}.`);
  next.phase = "action";
  next.activePlayerId = actorPlayerId;
  next.leadInvestigatorId = actorPlayerId;
  next.turnNumber = 1;
  next.privateState.silverKey = { schemaVersion: 1, round: 1 };
  next.privateState.investigatorAbilityUsageVersion = 1;
  next.privateState.investigatorAbilityUsage = { schemaVersion: 1, normanClueSubstitutions: [] };
  next.actionsRemaining = 2;
  next.performedActions = [];
  next.usedConditionActionIds = [];
  next.usedArtifactActionIds = [];
  next.privateState.usedStatueIds = [];
  if(next.privateState.spellCasting) next.privateState.spellCasting.usedPhysicalIds=[];
  next.usedAssetRerollIds = [];
  next.usedAssetDieModifierIds = [];
  next.activeMysteryId = activeMysteryId;
  next.mysteryProgress = 0;
  next.mysteryTarget = mysteryTarget;
  next.completedMysteryIds = [];
  next.privateState.deckOrderById.mysteries = shuffledMysteries;
  const shuffledAssets = [...context.shuffle(availableAssetIds)];
  next.reserveAssetIds = shuffledAssets.splice(0, 4);
  next.assetDiscardIds = [];
  next.artifactDiscardIds = [];
  next.privateState.deckOrderById.assets = shuffledAssets;
  if (content.expeditionEncounters !== undefined) {
    const expedition = initializeExpeditionDeck(content.expeditionEncounters, context.shuffle);
    next.privateState.deckOrderById["encounter:expedition"] = expedition.deck;
    next.expeditionDiscardIds = [];
    next.activeExpeditionLocationId = expedition.locationId;
  }
  if (content.artifacts?.length) {
    next.privateState.deckOrderById.artifacts = buildArtifactDeck(content.artifacts.map(card => card.id), context.shuffle);
    for (const player of next.players) player.artifactIds = [];
  }
  for (const condition of content.conditions ?? []) {
    const key = conditionPoolKey(condition.kind);
    (next.privateState.tokenPoolById[key] ??= []).push(condition.id);
  }
  const ancient = content.ancientOnes?.[state.ancientOneId];
  if (ancient) {
    next.doom = ancient.startingDoom;
    next.omen = 0;
    next.greenOmenTokens = ancient.greenOmenTokens;
    next.privateState.deckOrderById.mythos = buildMythosDeck(content.mythosCards ?? [], ancient.mythosDeck, context.shuffle);
  }
  if (content.gates?.length) next.privateState.deckOrderById.gates = buildGateStack(content.gates.map(gate => gate.id), context.shuffle);
  if (content.clues?.length) {
    const clueIds = content.clues.map(clue => clue.id);
    if (new Set(clueIds).size !== clueIds.length || new Set(content.clues.map(clue => clue.locationId)).size !== content.clues.length
      || content.clues.some(clue => !Object.hasOwn(content.map.locationTypes, clue.locationId) || !content.map.locationTypes[clue.locationId])
      || clueIds.length < next.players.reduce((sum, player) => sum + (content.investigators[player.investigatorId!]?.startingClues ?? 0), 0)) {
      return failure("CLUE_CONTENT_MISSING", "Clue tokens must uniquely map to board spaces and cover starting Clues.");
    }
    next.privateState.tokenPoolById.clues = context.shuffle(clueIds);
    next.privateState.tokenPoolById.clue_discard = [];
  }
  if (content.locationEncounterSetup !== undefined || content.locationEncounters?.length) {
    const decks = buildLocationEncounterDecks(content.locationEncounterSetup ?? content.locationEncounters!, context.shuffle);
    next.locationDiscardIdsByDeck = {};
    for (const [deck, cards] of Object.entries(decks)) next.privateState.deckOrderById[`encounter:${deck}`] = cards;
  }
  if (content.researchEncounterSetup !== undefined && next.ancientOneId) {
    next.researchDiscardIds = [];
    const deck: ResearchEncounterDeckId = `research_${next.ancientOneId}`;
    next.privateState.deckOrderById[`encounter:${deck}`] = initializeResearchDeck(content.researchEncounterSetup, deck, context.shuffle);
  } else if (content.researchEncounters?.length && next.ancientOneId) {
    const deck: ResearchEncounterDeckId = `research_${next.ancientOneId}`;
    const ids = content.researchEncounters.filter(card => card.deck === deck).map(card => card.id);
    if (new Set(ids).size !== ids.length) return failure("ENCOUNTER_CONTENT_MISSING", "Research card IDs must be unique.");
    if (ids.length) next.privateState.deckOrderById[`encounter:${deck}`] = context.shuffle(ids);
  }
  if (content.otherWorldEncounterIds?.length) {
    const ids = content.otherWorldEncounterIds;
    if (new Set(ids).size !== ids.length) return failure("ENCOUNTER_CONTENT_MISSING", "Other World card IDs must be unique.");
    next.privateState.deckOrderById["encounter:other_world"] = context.shuffle(ids);
    next.otherWorldDiscardIds = [];
  }
  if (content.monsters?.some(monster => monster.count !== undefined)) {
    if (!ancient) return failure("ANCIENT_ONE_REQUIRED", "Ancient One setup is required for the Monster cup.");
    if (content.monsters.some(monster => monster.count === undefined)) return failure("MONSTER_CONTENT_MISSING", "Every Monster requires a token count to build the cup.");
    const pool = buildMonsterPool(content.monsters.filter((monster): monster is typeof monster & { count: number } => monster.count !== undefined), ancient.setAsideMonsters ?? []);
    next.privateState.tokenPoolById.monsters = pool.cup;
    for (const [id, tokens] of Object.entries(pool.setAsideById)) next.privateState.tokenPoolById[`set_aside:${id}`] = tokens;
  }
  const events: GameEvent[] = [{ type: "GAME_STARTED", activePlayerId: actorPlayerId }];
  const invalidPlayer = initializeInvestigators(next, content, events);
  if (invalidPlayer) return invalidPlayer;
  const reference = content.referenceCards?.find(card => card.playerCount === next.players.length);
  const startingGates = content.gates?.length ? reference?.spawnGates : 0;
  const startingClues = content.clues?.length ? reference?.spawnClues : 0;
  if (startingGates === undefined || startingClues === undefined || startingGates < 1 && Boolean(content.gates?.length)
    || startingClues < 1 && Boolean(content.clues?.length)) {
    return failure("REFERENCE_CARD_MISSING", "The player-count Reference card must define starting Gate and Clue counts.");
  }
  if (startingGates > 0 && !next.privateState.tokenPoolById.monsters?.length) {
    return failure("MONSTER_CONTENT_MISSING", "Starting Gates require a populated Monster cup.");
  }
  let setupState = next;
  for (let index = 0; index < startingGates; index++) {
    const opened = openGateFromStack(setupState, content, context);
    if (!opened.ok) return opened;
    setupState = opened.state;
    setupState.stateVersion = next.stateVersion;
    events.push(...opened.events);
  }
  for (let index = 0; index < startingClues; index++) {
    const spawned = spawnClueFromPool(setupState, content, context);
    if (!spawned.ok) return spawned;
    setupState = spawned.state;
    setupState.stateVersion = next.stateVersion;
    events.push(...spawned.events);
  }
  events.push({ type: "MYSTERY_REVEALED", mysteryId: activeMysteryId });
  if (content.spells) {
    try { setupState.privateState.spells = createSpellInventory(content.spells, setupState.players.map(player => player.id), context); setupState.privateState.spellCasting = {usedPhysicalIds:[]}; }
    catch { return failure("SPELL_RANDOM_INPUT_INVALID", "Spell setup content or random input is invalid."); }
  }
  for (const player of setupState.players) {
    const granted = grantStartingSpells(setupState, player.id, content, context);
    if (!granted.ok) return granted;
    setupState = granted.state;
    events.push(...granted.events);
  }
  for (const deck of content.setupDecks ?? []) {
    if (!deck.ancientOneId || deck.ancientOneId === state.ancientOneId) {
      setupState.privateState.deckOrderById[`pack:${deck.id}`] = shufflePhysicalIds(deck.cardIds, context.shuffle);
    }
  }
  beginReaction(setupState, content);
  return success(setupState, events);
}
