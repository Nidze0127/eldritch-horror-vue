# Продолжение после W1

Репозиторий Nidze0127/eldritch-horror-vue. Ветка **codex/automation-baseline**. Последний проверенный код **132bfba78281e1fb5be99ccc66294881e5788fa8**. Сверить HEAD и дельту. По «Продолжай» выполнить один пакет E1.

G1 проходит первый раунд напрямую и по сети. На версии 17 начался второй раунд. Состав, RNG и контрольные точки в apps/server/test/first-round-scenario.ts сохранить. Запуск через GameRoom.test.ts с фильтром `--grep "G1 first round"`. Для Reckoning проверен только один актив. Остальные ограничения описаны в [PROGRESS.md](PROGRESS.md).

## E1 • действие и эффект • рекомендация GPT-6.3 Medium

1. Прочесть AGENTS.md, E1 в ROADMAP.md и EXPANSIONS.md, PROJECT_MAP.md и уровни docs/exec-plans/manual-development.md. Node 24, pnpm 10.28.0.
2. Взять синтетическую реакцию из packages/engine/test/content-packs.test.ts и провести один выбор через protocol, engine, GameRoom и снимок. Тестовые данные оставить в тестах. Проверять разделы состояния по активным пакетам.
3. После рестарта владелец завершает решение ровно один раз. Проверить чужой клиент, повтор, расход, журнал, приватность и восстановление. L3 с restart, reconnect и G1. Затем сверить условие остановки рефакторинга в ROADMAP.md.
4. W1 хранит в boardChanges только публичные изменения карты. Закрытое продолжение держать на сервере. Профиль base согласуется через GET /api/game-profile, при новом входе с resumeToken передавать profile.
