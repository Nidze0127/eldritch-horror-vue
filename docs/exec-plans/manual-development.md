# On-demand development

Start work only on an explicit request in chat. No timer, issue watcher, model API or automatic merge is configured. The GitHub workflow runs verification only.

## One iteration

1. Read AGENTS.md, CODEX.md, the relevant subsystem notes, current branch diff and latest test results. Pick the requested task or the first unverified milestone below. Avoid unrelated edits.
2. Use an isolated codex/ branch from current master for each independent change. Resume the existing branch for unfinished work. Add a failing test for the behavior where practical.
3. Make a focused change, run the smallest relevant check, correct failures and review the final diff. Preserve server authority and visibility boundaries.
4. Verify using the commands below. Report the branch, commit, test results, blockers and next step in Russian. Distinguish unrun checks from failures. Stop at the end of the requested scope. Leave merge and deployment to an explicit decision.

## First milestones

- Establish a reproducible baseline on Node 24 with pnpm pinned by package.json. Record failing commands and verify two separate browser sessions can join the same room.
- Cover reconnect and stale commands with server tests. Assert that a second room cannot observe the first room's state.
- Test the persistence boundary with a restart and a pending decision. Keep private state out of client snapshots.

## Verification

Run pnpm install --frozen-lockfile, then pnpm lint, pnpm typecheck, pnpm test and pnpm build. For UI changes run the relevant Playwright scenarios separately.

After project-checks.yml is present on the default branch and Actions is enabled, choose Actions > Project checks > Run workflow and select the branch to verify. Enable the optional browser smoke job to exercise multiplayer room creation, shared actions and reconnect in Chromium. This does not launch an AI coding session. Until then use the local commands above.

## Browser baseline

All four scenarios in multiplayer.spec.ts and automatic-reconnect.spec.ts passed locally in 22.4 seconds. The run used the built Nuxt client, Colyseus and headless Chromium. A local configuration override selected Chromium and launched the TypeScript server through Node with the tsx loader. These scenarios cover joining, synchronized actions and reconnecting to a running server. Recovery after a server restart requires a separate test.
