# Exact Sword descriptor

Self-reviewed and self-approved under the automation's explicit authorization.

The completed Sword runtime intentionally accepts only its complete printed effect. The previous review deferred a mismatch: `hasSwordDefinition` checks required literal values but admits additional enumerable effect fields, while canonical content validation is strict. Close that concrete validation gap before taking on another Artifact.

Approaches: relying solely on canonical validation leaves direct engine callers inconsistent; importing the content schema violates the engine boundary. Choose a narrow own-key count alongside existing literal checks in the existing pure helper. JSON content descriptors have four own enumerable keys: type, will, strength, sanityRecovery. Property order is irrelevant. Card metadata is outside the effect descriptor and remains accepted.

Acceptance: canonical and reordered exact descriptors work; extra unknown scalar or nested effect fields reject at board combat, named ambush and named acquisition before RNG or input mutation. Existing restoration, physical conservation, Item channel and recovery behavior stay covered by the Sword suite. No rule, protocol, supported-card count or dependency changes. Inherited/non-enumerable JavaScript properties are outside the JSON content contract.

Files: `packages/engine/src/sword.ts`, existing Sword tests, architecture status and this iteration's plan. Those tracked files were clean at baseline bef2878. Historical dirty index.ts/GameRoom.test.ts and unrelated untracked files remain outside scope.
