# Карта проекта

От корня. Столбец «Вход» задаёт область чтения и владельца изменений. Поиск по символу — `rg -n 'символ' путь`. Тесты лежат в test рядом с src. Для конкретного правила сначала найти имя в docs/architecture и docs/rules. Исторические планы проверять по коду.

| Область | Вход | Связи и проверки |
| --- | --- | --- |
| Протокол | packages/protocol/src/index.ts | ID, команды, события, видимые состояния → движок, GameRoom, web. Проверять совместно |
| Данные | packages/content/src/index.ts, readiness.ts, card-scan-manifest.ts | Zod и каталоги по семействам, *-rules.ts → правила контактов. test/public-resources.test.ts → apps/web/public |
| Ядро | packages/engine/src/index.ts | GameState, GameContent, executeCommand, projectPublicState, projectStateForPlayer. Искать команду, затем импорт |
| Подготовка | packages/engine/src/lobby.ts, setup.ts, research-setup.ts, expeditions.ts | createLobby → START_GAME, engine-context.ts → случайность. content-packs.ts → game-profile.ts → apps/server/src/base-profile.ts. Состав и условные колоды проверяет apps/server/test/BaseProfile.test.ts |
| Стартовая реакция | packages/engine/src/start-reaction.ts, game-profile.ts, lobby.ts | SetupPack.reaction → START_GAME → личное решение pack_reaction → RESOLVE_DECISION. privateState.reactions проверяют движок, GameRoom и snapshot. Тесты content-packs.test.ts и apps/server/test/StartReaction.test.ts через GameRoom.test.ts |
| Карта | packages/protocol/src/board.ts, packages/content/src/map.ts | composeBoard → currentBoard, boardChanges в GameState, GameRoom и snapshot. travel-action, board-spawn, контакты, app.vue. Тесты map.test.ts, engine.test.ts и SaveStore.test.ts |
| Способности сыщиков | [Матрица G2](docs/exec-plans/g2-coverage.md), packages/content/src/investigators.ts | USE_INVESTIGATOR_ACTION → packages/engine/src/index.ts, norman-action.ts, apps/web/app/components/InvestigatorActionPanel.vue |
| Действия | packages/engine/src/travel-action.ts, trade-action.ts, rest-action.ts, acquire-assets.ts | active-test-roll.ts → test-reroll-decision.ts → test-reroll-resolution.ts. clue-payment.ts, condition-inventory.ts, reserve.ts |
| Артефакты | packages/engine/src/encounter-instructions.ts, index.ts, artifact-lifecycle.ts | Контакты и rest-action.ts → validateTopArtifact, gainTopArtifact → recycleArtifacts. Именной поиск в gainNamedArtifact. Тесты artifact-lifecycle.test.ts и G1 |
| Бой на карте | packages/engine/src/index.ts, board-combat.ts, combat.ts | FIGHT_MONSTER → Ужас → личный выбор керосина → Сила. Предотвращение потерь, восстановление и приватность в board-prevention.test.ts и apps/server/test/BoardPrevention.test.ts |
| Именная засада | packages/engine/src/index.ts, encounter-assets.ts, named-ambush.ts | continueLocationEncounter → закрытый выбор керосина перед Силой. validAmbushAssets и ambushResumeBinding проверяют владение и решение. sword-combat.test.ts, apps/server/test/BoardPrevention.test.ts (Ктулху № 4) |
| Фазы | packages/engine/src/index.ts, encounter-instructions.ts, mythos-resolution.ts, mythos-zones.ts, rumor-icons.ts (значки слухов, currentRumorTokens → snapshot.ts, GameRoom и useGameRoom) | board-spawn.ts, board-clues.ts, condition-reckoning.ts, reckoning-order.ts → test/sea-reckoning.test.ts. Тесты искать по continuation |
| Сеть | apps/server/src/rooms/GameRoom.ts, apps/server/src/rooms/schema, apps/server/src/app.config.ts | GET /api/game-profile → serverProfile в base-profile.ts. Colyseus → engine, protocol и content. Закрытые данные в apps/server/src/private-*.ts. GameRoom.test.ts, first-round-scenario.ts (G1), RoomSnapshotIsolation.test.ts |
| Сохранения | apps/server/src/saves.ts, apps/server/src/snapshot.ts, apps/server/src/rooms/GameRoom.ts | v0 → v1, base, fixtures/snapshot-v0.json, SaveStore, takeRestore → test/SaveStore.test.ts. Общая граница с сетью |
| Клиент | apps/web/app/app.vue, apps/web/app/composables/useGameRoom.ts и apps/web/app/game/ | Компоненты, подключение, личные решения, UI. Локализация пока в текстах. tests/e2e и playwright*.config.ts |
| Проверки | package.json, turbo.json, scripts/check-summary.mjs, .github/workflows/project-checks.yml | [Уровни и порядок интеграции](docs/exec-plans/manual-development.md) |
