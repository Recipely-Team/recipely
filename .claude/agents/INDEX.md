# Agent Team — Recipely (mobile/web app)

Subagents for this project. Each `*.md` file (except this one) is a Claude Code subagent with YAML
frontmatter — auto-discovered. Each preloads the project skills it needs through the `skills:`
frontmatter field, so it does not have to read `CLAUDE.md` or `docs/architecture.md` for procedures.

**The lead works inline by default.** Use these only for large, genuinely parallel work, and ask the
user before any multi-agent effort (`CLAUDE.md` token budget B1–B6).

## Roster

| Agent | When to invoke | Model / effort | Preloaded skills |
|-------|----------------|----------------|------------------|
| **ts-developer** | Large brief in `domain` / `application` / `infrastructure` / `core`. | sonnet / medium | architecture-rules, paged-list, i18n-copy, bug-fix |
| **rn-developer** | Large brief in `src/presentation/` — screens, routes, widgets, hooks. | sonnet / medium | architecture-rules, design-handoff, new-screen, paged-list, i18n-copy, bug-fix |
| **test-developer** | A new harness or a large suite; routine specs stay inline. | sonnet / medium | bug-fix |
| **ui-designer** | A genuinely new visual surface in the Claude Design prototype (claude-artifacts + Chrome tools), then `design-spec.md`; design review of a built screen against the prototype. No production code. | opus / high | design-handoff |
| **code-reviewer** | The one read-only, diff-scoped review of a non-trivial PR. Blocks on any violation. | opus / high | architecture-rules, bug-fix |
| **researcher** | Outside APIs, SDKs, libraries, services; read-only, report to a file. Skips `CLAUDE.md` (`omitClaudeMd`). | sonnet / medium | — |

The lead may override `model` per spawn. Git, GitHub, gates before a PR, live E2E, dev-db and releases
are the lead's, inline (skills `pr-flow`, `live-e2e`, `dev-db`, `release`) — there is no agent for them.

## Checkpoints and restarts

Every agent overwrites `.claude/checkpoints/<agent>-<task-slug>.md` (gitignored) after each finished
step: ≤ 20 lines — Done / Next / Open problems / files touched. When an agent stops (the 5-hour limit, an
error), it is **not** resumed with its full context: the lead spawns a fresh agent whose brief names the
checkpoint, and it reads only that and continues from Next.

## Pipelines

**Feature**: (Claude Design, then `ui-designer` if it has a visual surface — rule 28) → `ts-developer` and/or `rn-developer` → `test-developer` (only for a new harness) → `code-reviewer` → compare the built screen with the prototype (lead, or `ui-designer` for a large surface)
**Bug fix**: `ts-developer` or `rn-developer` (reproduce → minimal fix → regression test → guard + `docs/regressions.md` row) → `code-reviewer`

Run agents in parallel when their files don't overlap.

## Branch strategy

- `dev` (integration) → `main` (release only)
- Feature branches off `dev`: `feat/<name>`, `fix/<name>`, `refactor/<name>`, `chore/<name>`
- Never commit directly to `main` or `dev`
- All PRs target `dev` and require **code-reviewer** approval before merge (`pr-flow` skill)
- Promoting `dev → main` and production (Firebase Hosting) web deploys are **release decisions — stop and ask** (`release` skill)

## Project ground rules (every agent must obey)

- DDD / Clean Architecture inward deps: `presentation` / `infrastructure` → `application` → `domain` → `core`
- Business logic returns `Result<T, Failure>` — never throws in domain / application code
- The mandatory coding standards in root `CLAUDE.md` (rules 1–30) are blocking; their full text is under
  `### Rule N` in `docs/architecture.md`, located through the `architecture-rules` skill
- **DDD guardrails** (CLAUDE.md §17-20 + `docs/architecture.md` §DDD Guardrails) are blocking: ports + DI, no
  new `KNOWN_DEBT`; no `.tsx` over 300 lines and routed `index.tsx` composition-only; rich entities with
  private ctor + `create(): Result`; new entities in the Aggregates table, cross-aggregate refs by id
- Quality gate before merge: `npm run lint`, `npx tsc --noEmit`, `npx jest --ci --coverage`, `npm run check:structure` all green
- No agent commits, pushes or calls GitHub unless its brief says so; every file is English (rule 26)
