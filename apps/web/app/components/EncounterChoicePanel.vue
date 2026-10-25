<script setup lang="ts">
const game = useGameRoom()
const decision = computed(() => {
  const value = game.pendingDecision.value
  return (value?.kind === 'spell_target' || value?.kind === 'spell_improvement' || value?.kind === 'spell_reverse_choice' || value?.kind === 'encounter_choice' || value?.kind === 'artifact_target' || value?.kind === 'artifact_payment' || value?.kind === 'rest_asset_choice') && value.playerId === game.playerId.value && 'optionIds' in value ? value : undefined
})
const deliverySelection = ref<string[]>([])
watch(() => decision.value?.id, () => { deliverySelection.value = [] })
function confirmDelivery() {
  if (decision.value) game.send({ type: 'RESOLVE_DECISION', decisionId: decision.value.id, selectedOptionIds: [...deliverySelection.value] })
}
const panel = ref<HTMLElement>()
let previousFocus: HTMLElement | undefined
watch(() => decision.value?.id, async (id, oldId) => {
  if (id && decision.value?.kind.startsWith('spell_')) {
    if (!oldId) previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : undefined
    await nextTick()
    panel.value?.querySelector<HTMLButtonElement>('button')?.focus()
  } else if (!id && previousFocus?.isConnected) {
    await nextTick()
    if (!(previousFocus instanceof HTMLButtonElement && previousFocus.disabled)) previousFocus.focus()
    previousFocus = undefined
  }
})
function trapTab(event: KeyboardEvent) {
  if (event.key !== 'Tab' || !decision.value?.kind.startsWith('spell_')) return
  const buttons = Array.from(panel.value?.querySelectorAll<HTMLButtonElement>('button') ?? [])
  const first = buttons[0], last = buttons.at(-1)
  if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus() }
  else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus() }
}
const waitingForSpell = computed(() => game.pendingDecision.value?.kind.startsWith('spell_') && game.pendingDecision.value.playerId !== game.playerId.value)
function choose(id?: string) {
  if (decision.value) game.send({ type: 'RESOLVE_DECISION', decisionId: decision.value.id, selectedOptionIds: id ? [id] : [] })
}
</script>

<template>
  <section v-if="decision" ref="panel" @keydown="trapTab" class="encounter-choice" role="dialog" aria-modal="true" aria-labelledby="encounter-choice-title">
    <h2 id="encounter-choice-title">{{ decision.kind.startsWith('spell_') ? 'Spell action' : decision.kind === 'rest_asset_choice' ? 'Rest bonus' : decision.kind === 'artifact_target' || decision.kind === 'artifact_payment' ? 'Artifact action' : 'Encounter choice' }}</h2>
    <p>{{ decision.prompt }}</p>
    <button v-if="decision.continuation === 'charter_move'" @click="choose()">Stop moving</button>
    <button v-if="decision.continuation === 'wireless_recipient' || decision.continuation === 'wireless_amount'" @click="choose()">Skip transfer</button>
    <button v-if="decision.continuation === 'sanctuary_condition'" @click="choose()">Keep Conditions</button>
    <button v-if="decision.continuation === 'delivery_recipient' || decision.continuation === 'delivery_items'" @click="choose()">Skip delivery</button>
    <template v-if="decision.continuation === 'mythos_all_for_nothing' || decision.continuation === 'delivery_items' || decision.continuation === 'mythos_burden_greed' || decision.continuation === 'mythos_treacherous_magic'">
      <label v-for="id in decision.optionIds" :key="id"><input v-model="deliverySelection" type="checkbox" :value="id"> {{ decision.optionLabels?.[id] ?? id }}</label>
      <button @click="confirmDelivery">{{ decision.continuation === 'mythos_all_for_nothing' ? 'Confirm group choice' : decision.continuation === 'mythos_treacherous_magic' ? 'Confirm Spell discards' : decision.continuation === 'mythos_burden_greed' ? 'Confirm Item discards' : 'Confirm delivery' }}</button>
    </template>
    <template v-else>
      <button v-for="id in decision.optionIds" :key="id" @click="choose(id)">{{ decision.optionLabels?.[id] ?? id }}</button>
    </template>
  </section>
  <p v-else-if="waitingForSpell" class="spell-wait" role="status">Waiting for another investigator’s Spell choice.</p>
</template>

<style scoped>
.encounter-choice { position: absolute; z-index: 20; top: 12%; left: 22%; width: min(56%, 560px); max-height: 72%; overflow: auto; padding: 20px; background: #10272ef5; border: 1px solid #d5aa63; border-radius: 10px; display: grid; gap: 10px; }
h2, p { margin: 0; }
button { padding: 10px; text-align: left; }
@media (max-width: 700px) { .encounter-choice { left: 5%; width: 90%; } }
</style>
