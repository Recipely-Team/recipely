# Project map

**GENERATED — do not edit.** Run `npm run map` after moving or adding files;
`npm run check:structure` fails while this file is stale.

Read this before exploring: it answers "where does X live?" without a grep.
Rules live in [CLAUDE.md](CLAUDE.md); the reasoning behind them in
[architecture.md](architecture.md). 3029 source files.

## Layers

`core` → nothing · `domain` → core · `application` → domain, core ·
`infrastructure` → domain, core · `presentation` → application, domain, core.
Never upward. Exceptions: `infrastructure/constants/*` is importable anywhere;
`*/di/` and `presentation/bootstrap/` are the composition root.

## Routes — `src/presentation/app/<segment>/index.tsx`

`ai-generate` · `automations` · `blocked` · `chef` · `collections` · `create-recipe` · `creators` · `diary` · `diet` · `edit-profile` · `forgot-password` · `fridge` · `games` · `household` · `import-recipe` · `instagram-connected` · `login` · `my-recipes` · `notifications` · `onboarding` · `premium` · `profile` · `recipes` · `register` · `reset-password` · `settings` · `shopping-list` · `verify-code`

Nested detail pages: `creators/[…]`, `recipes/[…]`.
Each page folder holds `body/ items/ sheets/ hooks/ model/` (+ `shared/` when
it has a nested page). Only `index.tsx`, `_layout.tsx`, `+special` and
`[param]` register as routes.

## `src/domain/` — entities, value objects, port interfaces

- `ads/` _(1)_
- `analytics/` _(1)_
- `app-version/` _(5)_
- `assistant/` — actions, os, screen, session _(29)_
- `audio/` _(1)_
- `auth/` _(10)_
- `blocks/` _(3)_
- `campaigns/` _(5)_
- `chef/` _(7)_
- `collections/` _(6)_
- `comments/` _(6)_
- `common/` _(6)_
- `cooked-photos/` _(5)_
- `cooking/` _(7)_
- `creators/` _(14)_
- `device/` _(3)_
- `diagnostics/` _(1)_
- `diary/` — calendar, day, entry, foods, goals, meal, month, nutrition _(69)_
- `diet/` — swaps _(8)_
- `display/` _(5)_
- `drafts/` _(8)_
- `favorites/` _(1)_
- `feedback/` _(4)_
- `flags/` _(1)_
- `fridge/` — ideas, scan _(13)_
- `games/` _(5)_
- `households/` _(8)_
- `i18n/` _(1)_
- `instagram/` — activity, connect, dm, stats _(33)_
- `likes/` _(1)_
- `meal-plan/` — shopping, suggest, week _(20)_
- `notifications/` — reminders _(23)_
- `recipes/` — contents, create, edit, import, import-file, ingredients, list, media, notes, nutrition, provenance, publishing, refine, steps, taxonomy _(87)_
- `shopping/` — items, outbox, recipe _(18)_
- `storage/` _(4)_
- `subscriptions/` _(9)_
- `timers/` _(4)_
- `user-profile/` _(6)_

## `src/application/` — use cases, stores, DI

- `ads/` _(2)_
- `app-version/` — states _(10)_
- `assistant/` — actions, screen, session _(33)_
- `audio/` _(2)_
- `auth/` — password-reset, profile, registration, session, sign-in, states _(23)_
- `blocks/` _(4)_
- `campaigns/` — states _(9)_
- `chef/` _(4)_
- `collections/` — edit, filing, list, page _(15)_
- `comments/` — add, delete, like, list, report _(13)_
- `config/` _(6)_
- `cooked-photos/` _(6)_
- `creators/` — claim, list, profile _(14)_
- `device/` _(2)_
- `di/` — features _(24)_
- `diary/` — day, entries, foods, goals, meal, month, states _(36)_
- `diet/` _(3)_
- `drafts/` — list, read, write _(8)_
- `favorites/` _(5)_
- `feedback/` _(3)_
- `fridge/` _(5)_
- `games/` — states _(12)_
- `households/` — states, use-cases _(17)_
- `i18n/` _(5)_
- `instagram/` — activity, connect, rules, stats _(37)_
- `likes/` _(5)_
- `meal-plan/` — read, states, write _(17)_
- `notifications/` — banner, list, read, reminders _(17)_
- `onboarding/` _(2)_
- `recipes/` — cooking, create, delete, detail, edit, generate, import, import-file, liked, list, list-search, my-recipes, notes, photos, publishing, refine, saved, taxonomy, trending _(109)_
- `shopping/` — read, sync, write _(20)_
- `storage/` _(4)_
- `store/` — paging _(14)_
- `subscriptions/` _(9)_
- `timers/` _(7)_
- `user-profile/` — follow, recipes, states _(12)_

## `src/infrastructure/` — repository impls, DTOs, mappers, IO

- `ads/` _(3)_
- `app-version/` _(5)_
- `assistant/` — message, os, token _(10)_
- `audio/` _(2)_
- `auth/` — dtos, registration, session, social _(31)_
- `blocks/` — dtos _(2)_
- `campaigns/` _(6)_
- `chef/` — dtos _(3)_
- `collections/` — dtos _(6)_
- `comments/` — dtos _(4)_
- `constants/` — analytics, api _(22)_
- `cooked-photos/` — dtos _(3)_
- `cooking/` _(2)_
- `creators/` — dtos _(14)_
- `crypto/` _(3)_
- `device/` _(8)_
- `di/` _(1)_
- `diagnostics/` _(1)_
- `diary/` — dtos, foods, meal, read, write _(62)_
- `display/` _(4)_
- `drafts/` — dtos _(5)_
- `favorites/` _(1)_
- `feedback/` _(3)_
- `firebase/` _(8)_
- `flags/` _(2)_
- `fridge/` — dtos, read, write _(11)_
- `games/` — dtos _(6)_
- `households/` — dtos _(8)_
- `i18n/` _(1)_
- `instagram/` — dtos, read, stats, write _(27)_
- `integrity/` — dtos _(9)_
- `likes/` _(1)_
- `meal-plan/` — dtos, read, write _(21)_
- `network/` — envelope, errors, http, jwt, paging, upload _(30)_
- `notifications/` — dtos _(13)_
- `recipes/` — contents, create, dtos, edit, import, import-file, media, notes, offline, publishing, refine, taxonomy _(37)_
- `shopping/` — dtos _(13)_
- `storage/` _(10)_
- `subscriptions/` — dtos _(9)_
- `user-profile/` _(4)_

## `src/core/` — building blocks only

- `codec/` _(1)_
- `constants/` _(7)_
- `di/` _(1)_
- `entity/` _(1)_
- `failure/` — kinds _(17)_
- `guards/` _(1)_
- `mapper/` _(2)_
- `result/` _(2)_
- `value-object/` _(1)_

No app catalogues here: the DI token list is `application/di/tokens.ts`, the
locale list `application/i18n/locale-constants.ts`.

## `src/presentation/base/` — shared UI

- `constants/` — cross-cutting UI values that are not measurements (animation drivers, route paths) _(11)_
- `diet/` —  _(1)_
- `errors/` — Failure → user-facing copy/severity lookups _(9)_
- `feedback/` — toast store, host and helpers _(10)_
- `forms/` — shared field limits _(1)_
- `hooks/` (accessibility, ads, assistant, auth, chef, community, diary, diet, games, household, instagram, interaction, lifecycle, meal-plan, navigation, notifications, profile, recipes, subscriptions, sync, timers) — shared hooks, grouped by capability _(147)_
- `responsive/` (fold) — breakpoints, LayoutProvider, viewport metrics _(13)_
- `taxonomy/` — cuisine/category/difficulty display vocabulary _(6)_
- `test-support/` (clock) — render harness for component tests _(17)_
- `theme/` (colors, context, tokens) — design tokens, palettes, active-theme context _(57)_
- `timers/` — timer control helpers _(9)_
- `utils/` (diary, household, instagram, meal-plan, subscriptions) — small pure helpers _(40)_
- `web-shell/` — web-only shared UI state (header search query) _(3)_
- `widgets/` (ads, app-update, assistant, badges, brand, buttons, cards, chef, collections, creators, dialogs, diary, diet, direction, feedback, head, household, inputs, instagram, launch-campaign, layout, lists, loading, meal-plan, media, navigation, notifications, settings, sheets, text, timers, tips, tooltip, web-header) — shared components, grouped by category _(348)_

### Design tokens — `base/theme/tokens/`

  - `effects/` — color-alphas, durations, easings, focus-ring, opacities, shadows, z-indices
  - `sizing/` — aspect-ratios, avatar-sizes, border-widths, brand-mark-sizes, control-sizes, decor-sizes, icon-sizes, layout-sizes, media-sizes, radii, spacing, target-sizes
  - `typography/` — font-sizes, font-weights, letter-spacings, line-height-for, line-heights, max-font-scales, use-text-line-height

Consumed through the `@presentation/base/theme` barrel. `colors/` holds
`palette/ surfaces/ contrast/`; `context/` holds the active-theme provider.

## Where to put a new thing

| Adding… | Goes in |
|---|---|
| A screen | `presentation/app/<segment>/index.tsx` |
| A part of one screen | that page's `body/ items/ sheets/ hooks/ model/` |
| A widget two+ pages use | `presentation/base/widgets/<category>/` |
| A design measurement | `presentation/base/theme/tokens/<purpose>/` |
| A use case | `application/<feature>/<capability>/` |
| An entity or port interface | `domain/<feature>/` |
| A repository implementation | `infrastructure/<feature>/` |
| An API endpoint or storage key | `infrastructure/constants/` |
| A structural literal (`''`, `0`, a shared regex) | `core/constants/` |

## Commands

`npm start` · `npm run web|ios|android` · `npm run lint` ·
`npm run typecheck` · `npm test` · `npm run check:structure` ·
`npm run map` · `npm run build:web`

All four gates must be green before anything is done.

<!-- fingerprint: a2e28f8b797e7ef4 -->
