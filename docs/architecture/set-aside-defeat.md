# Set-aside Monster defeat conservation

25 October2026, baseline d765c9d with historical applied prerequisites.

Both supported live defeat paths now return a defeated normal set-aside token to the private `set_aside:<monsterId>` supply. Previously board combat and T'tka Halot removed the instance and omitted any return. Existing tests checked only exclusion from the cup. Returning the token preserves existing supply multiplicity/order, does not shuffle the set-aside pool, and consumes no extra RNG. Normal cup and Epic behavior are unchanged.

Rule evidence: official [Reference Guide](https://images-cdn.fantasyflightgames.com/ffg_content/eldritch-horror/EH01%20Reference%20Guide.pdf), Monster (printed page8) and Set Aside (page10): defeated and discarded Monsters share the return rule; components set aside during setup return to being set aside. Source text inspected this iteration; no special Monster rule reverses claimed verified.

Board combat returns only after the final Health prevention decision completes. Private colleague ownership, JSON/reconnect and simultaneous investigator defeat preserve one return, without replaying rolls. T'tka uses the same destination rule after its existing owner-bound target decision. Survivors return nothing; Epic tokens enter neither cup nor set-aside supply. No additional Monster text or target admission, Agency purchase support, awakening or Mystery progress is implemented.

New engine tests cover both callers, existing/absent set-aside supply, survivors/Epic, original-state immutability, public privacy, JSON, owner denial, final reaction, simultaneous defeat and stale replay. Real two-client tests use canonical Cthonian with existing damage, restored colleague Bandages choice, owner reconnect, guest denial, both prevention/decline, public synchronization and private supply exclusion.

Only own applied deltas to historical dirty index.ts and GameRoom.test.ts are committed as docs/superpowers/patches/2026-10-25-set-aside-defeat-{index,GameRoomTest}.patch. They are ALREADY APPLIED; never apply twice. Validate using git apply --reverse --check --unidiff-zero. Checks cover the combined dirty workspace, not a clean checkout missing prior prerequisite patches.

Next Agency dependency: actual Monster rule-back evidence and complete general-defeat reaction/space-wide damage continuation, with the remaining immunity, conditional toughness and Mystery boundaries in agency-dependencies.md. This correction closes only the live physical return defect.
