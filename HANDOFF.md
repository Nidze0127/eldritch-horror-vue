# Продолжение после G2 • Reckoning Марка

Репозиторий Nidze0127/eldritch-horror-vue. Ветка **codex/automation-baseline**. Последний проверенный код **ab4f751bb4f7e760c14e98ecb3f552ec1b82a7fd**. Сверить HEAD и дельту. Один пакет. Node 24, pnpm 10.28.0.

## G2 • керосин Марка вне боя • рекомендация GPT-6.2 Medium

1. Прочесть AGENTS.md, G2 в ROADMAP.md, PROJECT_MAP.md и уровни docs/exec-plans/manual-development.md. Продолжить игровой сценарий Марка.
2. В packages/content/src/assets.ts у asset_kerosene значение nonCombatEncounterSupport остаётся unsupported. Из-за этого supportsEncounterAssets в packages/engine/src/encounter-assets.ts блокирует небоевой контакт. Сверить apps/web/public/cards/assets/kerosene.webp. Проверить классификацию вместе с asset_38_revolver и необходимость отдельного исключения в spell-test-assets.ts.
3. Воспроизвести отказ и пройти небоевой контакт со стартовой парой Марка без боевого бонуса и расхода. Сохранить отказ для непроверенных карт. Проверить зависимые проверки заклинаний, отдыха и артефактов, приватность и повтор. В packages/content/test/assets.test.ts зафиксирован размер поддержанного набора.
4. L3 и content:validate. Сохранить G1 в apps/server/test/first-round-scenario.ts без изменений. GameRoom.test.ts с фильтром `--grep "G1 first round"` проверяет версию 17 напрямую и через Colyseus. Регрессия G2 в packages/engine/test/sea-reckoning.test.ts.
