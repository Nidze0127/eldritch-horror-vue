# Продолжение после G2 • бой Марка на карте

Репозиторий Nidze0127/eldritch-horror-vue. Ветка **codex/automation-baseline**. Последний проверенный код **9cb08118fb9efc4bc2fc71a56266fa78563904d4**. Сверить HEAD и дельту. Один пакет. Node 24, pnpm 10.28.0.

## G2 • стартовый актив Триш в бою на карте • рекомендация GPT-6.2 Medium

1. Прочесть AGENTS.md, G2 в ROADMAP.md, PROJECT_MAP.md и уровни docs/exec-plans/manual-development.md. Сверить apps/web/public/cards/assets/45_automatic.webp и правило наибольшего бонуса из docs/rules/base-game-rulebook.md.
2. Воспроизвести отказ `MONSTER_EFFECT_UNSUPPORTED` команды `FIGHT_MONSTER` со стартовым `asset_45_automatic` Триш. Проверить `boardCombatAssetsSupported`, `boardStrengthBonuses`, `boardCombatBinding` в packages/engine/src/index.ts и `verifiedCombatItem` в board-combat.ts. Расширить уже существующую проверку пассивного бонуса Силы.
3. Пройти бой с обычным монстром. Проверить +3 только к Силе, наибольший предметный бонус при нескольких источниках, отсутствие сброса, сохранность при прерывании, повтор, приватность, отказ при дубликате или подмене определения. Вложенные засады требуют отдельной проверки.
4. L3. Регрессии Марка в packages/engine/test/board-prevention.test.ts, sea-reckoning.test.ts и apps/server/test/BoardPrevention.test.ts. Проверить G1 до версии 17 напрямую и через Colyseus. При изменениях сети — multiplayer и automatic-reconnect. Для текущего среза достаточно GPT-6.2 Medium благодаря существующему обработчику пассивного бонуса.
