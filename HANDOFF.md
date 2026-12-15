# Продолжение после C1

Репозиторий Nidze0127/eldritch-horror-vue. Ветка **codex/automation-baseline**. Последний проверенный код **3ffc82d0c03b45d7d151876da4599894acca656a**. Сверить HEAD и дельту. По «Продолжай» выполнить один пакет S2.

G1 проходит первый раунд напрямую и по сети. На версии 17 начался второй раунд. Состав, RNG и контрольные точки в apps/server/test/first-round-scenario.ts сохранить. Запуск через GameRoom.test.ts с фильтром `--grep "G1 first round"`. Для Reckoning проверен только один актив. Остальные ограничения описаны в [PROGRESS.md](PROGRESS.md).

## S2 • сетевая совместимость • рекомендация GPT-6.3 Medium

1. Прочесть AGENTS.md, S2 в ROADMAP.md и EXPANSIONS.md, сеть, клиент и сохранения в PROJECT_MAP.md и уровни docs/exec-plans/manual-development.md. Node 24, pnpm 10.28.0. Проверить установленный SDK.
2. Серверные baseGameContent и baseManifest собраны в apps/server/src/base-profile.ts. GameRoom и snapshot.ts используют один профиль. В клиент передавать только публичные версии и упорядоченные id/version, не импортировать закрытые данные. Согласовать возможности до входа и возврата через protocol, GameRoom и useGameRoom.ts.
3. Проверить совпадение у двух клиентов, отказ несовместимому клиенту без изменения комнаты, reconnect, G1 и L3 с браузерами. Условная колода из BaseProfile.test.ts остаётся тестовой.
