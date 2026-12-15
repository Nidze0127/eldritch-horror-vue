# Продолжение после G1

Репозиторий Nidze0127/eldritch-horror-vue. Рабочая ветка **codex/automation-baseline**. Последний проверенный код **6f6fb76e9ed8b4ffae4a7eed0ffac0ae6bf84b54**. Сверить HEAD и дельту. По «Продолжай» выполнить только первый срез G3 из очереди.

G1 зафиксировал воспроизводимый проход от лобби до второго значка первого Мифа. Два клиента проходят действия и контакты. На втором `ADVANCE_MYTHOS` карта `mythos_yellow_03` остаётся на индексе 1 с `RECKONING_UNSUPPORTED`. `BEGIN_NEXT_ROUND` отклонён с `WRONG_PHASE`. Контрольные точки и L3 приведены в [PROGRESS.md](PROGRESS.md). S1 сохраняет поддержку SQLite v0 и v1.

## G3 • первый срез Reckoning • рекомендация GPT-6.3 Medium

1. Прочесть AGENTS.md, строку G3 в ROADMAP.md, области движка и сети в PROJECT_MAP.md, уровни проверок. Node 24, pnpm 10.28.0.
2. Начать с `apps/server/test/first-round-scenario.ts`, `packages/engine/src/reckoning-order.ts`, `packages/content/src/ancient-ones.ts` и каталога в `GameRoom.ts`. В G1 срабатывает отказ для непустого `reckoningEffectIds`, куда входит `cthulhu_sea_reckoning`. Сверить условия эффекта с доступным первоисточником перед правкой.
3. Ограничить пакет этим эффектом до пробуждения. Проверить применимость, отказ неподдерживаемых источников, порядок Reckoning и повтор команды. Обновить контрольную точку G1 до следующего фактического перехода без подмены исходов и прогнать L3. После проверки переоценить приоритет C1 по новому состоянию сценария.
