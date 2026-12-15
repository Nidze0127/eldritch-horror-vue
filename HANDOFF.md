# Продолжение после E1

Репозиторий Nidze0127/eldritch-horror-vue. Ветка **codex/automation-baseline**. Последний проверенный код **a970b3c99cbc426dd0155bdc60a56e4d30c304e9**. Сверить HEAD и дельту. Выполнить один пакет G2. Node 24, pnpm 10.28.0.

## G2 • стартовые активы Марка при Reckoning • рекомендация GPT-6.3 Medium

1. Прочесть AGENTS.md, G2 в ROADMAP.md, PROJECT_MAP.md и уровни docs/exec-plans/manual-development.md. Условие остановки архитектурных пакетов достигнуто. Дальше приоритет игровых сценариев.
2. В packages/engine/src/reckoning-order.ts сейчас разрешён только asset_45_automatic. Проверить по лицевым сторонам asset_38_revolver и asset_kerosene Марка Харригана. Обработать эту пару при Reckoning, включая отсутствие расхода при отсутствии триггера. Проверить фактические engineEffects, единственность экземпляров, запрет неизвестного эффекта и повтор после восстановления.
3. L3 с отдельным сценарием Марка, приватностью и регрессией Триш. G1 оставить без изменений в apps/server/test/first-round-scenario.ts. Запуск через GameRoom.test.ts с фильтром `--grep "G1 first round"`. Акэчи и Триш против Ктулху достигают версии 17 напрямую и по сети.
4. E1 подключает одну реакцию только в тестовом профиле. Проверки через GameRoom.test.ts с `--grep "E1 sends|private start reaction"`. При двух ядрах запускать Playwright после полных наборов, чтобы снизить риск таймаута.
