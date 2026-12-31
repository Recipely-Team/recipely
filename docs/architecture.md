# Architecture

Recipely follows **Domain-Driven Design (DDD)** with a **Layered Architecture** inspired by Eric Evans'
_Domain-Driven Design: Tackling Complexity in the Heart of Software_ (2003).

---

## Layer Overview

All five layers live under `src/`; static binary assets live in `assets/` at the repo root
(exposed to code via the `@assets/*` alias, registered in `src/infrastructure/constants/assets.ts`).

```
src/
  presentation/
    app/              Pages (expo-router root): app/<segment>/index.tsx + co-located body/items/sheets/hooks/model
    navigation/       Shell: route-context.js, auth guard, share-import hook, alarm overlay
    i18n/             Internationalization
    base/             Widgets (categorized), theme, utils
    bootstrap/        DI init, stores context (the composition root)
  application/        Use cases, vanilla Zustand stores, DI registration
  domain/             Entities, value objects, repository interfaces (ports)
  infrastructure/     Repository implementations, DTOs, mappers, network, storage (adapters)
  core/               Framework-agnostic building blocks (Result, Failure, Entity, DI)
```

Source dependencies point inward, toward the domain (Clean Architecture's dependency rule; the
domain's ports are implemented by infrastructure, which therefore depends on the domain, not the
other way round):

```
presentation ──► application ──► domain ◄── infrastructure
      every layer ──► core          (bootstrap/ and */di/ wire them together)
```

### Dependency Rule

Never import outward — away from the domain:

- `src/domain/` — never imports from `src/application/`, `src/infrastructure/`, or `src/presentation/`.
- `src/application/` — never imports from `src/infrastructure/` or `src/presentation/`.
- `src/infrastructure/` — never imports from `src/presentation/` or `src/application/`.
- `src/presentation/` — may import `src/application/`, `src/domain/` (types/entities as read models), and `src/core/`;
  never `src/infrastructure/`.
- `src/core/` — imports nothing else from the project.

**Sanctioned exceptions** (the only ones):

- `src/infrastructure/constants/*` may be imported from anywhere — Coding Standard 5 deliberately homes
  API URLs / limits / storage keys there.
- `src/presentation/bootstrap/` and the `*/di/` wiring modules are the **composition root**: they may
  import across layers to assemble the object graph. Nothing else may.
- Anything beyond that lives in the `KNOWN_DEBT` list inside `scripts/check-structure.mjs`. That list
  only shrinks — adding an entry requires explicit user approval in review.

The dependency rule and the exceptions above are enforced mechanically by `npm run check:structure`
(see Pre-Commit Quality Gate).

`src/presentation/app/` is the expo-router root (`"root": "src/presentation/app"` in `app.json`) **and** where
page implementations live. Only `index.tsx`, `_layout.tsx`, `+special` and `[param]` files register as
routes; everything else in a page folder is co-located page code, hidden from the router by the custom
route context (`src/presentation/navigation/route-context.js`, wired via `metro.config.js`) and stripped from
static web exports by `scripts/prune-web-export.mjs`.

---

## DDD Guardrails (Evans 2003)

Audited against Eric Evans, _Domain-Driven Design_ (2003 final manuscript). These rules exist so the
findings of that audit can never regress. Page numbers refer to the manuscript. Each rule maps to a
Mandatory Coding Standard in `CLAUDE.md` (17–20) and is BLOCKING in review.

### Ports, not direct infrastructure (Evans p.55 — CLAUDE.md §17)

Infrastructure serves upper layers as **SERVICES behind interfaces**. The repository-interface pattern
(`src/domain/**/*-repository-interface.ts` + implementation in `src/infrastructure/`) is the template: any other
infrastructure capability a higher layer needs (key-value storage, notifications, audio, clipboard, …)
gets the same treatment — a **port interface** in `src/domain/` (or `src/application/` for purely
app-level services), an implementation in `src/infrastructure/`, wiring in the composition root, and
consumers resolve it via DI. Adding a direct `@infrastructure` import instead is blocking; parking it in
`KNOWN_DEBT` is not an alternative (the list only shrinks, target zero).

### Smart-UI guard (Evans p.57 — CLAUDE.md §18)

Screens that grow unbounded silently become the Smart UI anti-pattern: business rules accumulate in the
component and the domain model stops mattering. Hard limits:

- a routed `index.tsx` composes co-located parts — target ≤ ~200 lines, **zero business rules**;
- any `.tsx` over 300 lines is a blocking review finding (the locale catalogues in `i18n/locales/` exempt);
- a business rule discovered while editing UI is moved down (component → hook → store/use case →
  entity/VO) **in the same PR**, never left in place;
- presentation computes nothing the application or domain layer could own: formatting for display is
  fine, validation / eligibility / totals are not.

### OOP & rich domain model (Evans p.65-74 — CLAUDE.md §19)

Object-oriented design is the active paradigm of this codebase, not a formality:

- **Behavior lives with the data.** An invariant or derivation about an entity's own props is a method
  on the entity (or a factory guard), not a helper in a store, component, or util file. Before writing
  `isRecipeX(recipe)` anywhere outside `src/domain/`, put `recipe.isX()` on the entity.
- **Encapsulation is mandatory.** `private` constructor + static `create(): Result<T, ValidationFailure>`,
  `private readonly` fields behind getters, no public setters, no mutation after construction except via
  intention-revealing methods that re-check invariants.
- **Entities stay identity-intrinsic (p.67).** Props describe what the thing *is*, not who is looking at
  it. Viewer-dependent flags (`likedByMe`-style) go into a read model / store state, never entity props:
  `RecipeDetail` and `CommentView` carry `likedByMe` beside the entity; `RecipeSummaryEntity` is itself a read model.
- **Value Objects for conceptual wholes (p.71).** When a primitive carries rules (format, range, unit) or
  travels as a group (amount + unit, minutes prep + cook), promote it to an immutable VO with a validating
  factory (the `Email` pattern) instead of re-validating raw primitives at multiple call sites.
- **Services stay stateless and verb-named (p.75-76)**, and thin: an application use case coordinates —
  business decisions belong in entities/VOs.

### Aggregates (Evans p.89-93 — CLAUDE.md §20)

Consistency boundaries are documented, deliberate decisions. The server is the transactional authority;
this client still respects the boundaries for references and deletion semantics. Cross-aggregate
references are **by id only**.

| Aggregate root | Members / notes |
|---|---|
| `RecipeEntity` | Root. `RecipeSummaryEntity` and `RecipeDetail` (the recipe plus the viewer's like) are read models of it (not separate aggregates). `MediaItem`, `RecipeNutrition` are VO-shaped members. `IngredientList` / `IngredientLine` (with `Quantity`) are value objects over its `ingredients` lines; `RecipeServings` is the reader's chosen servings, a value object. `commentCount` / `likeCount` are server-maintained denormalizations. |
| `CommentEntity` | Own root (own identity + lifecycle); references its recipe by `recipeId`. `CommentView` (the comment plus the viewer's like) is a read model. |
| `CookedPhotoEntity` | Own root (an "I cooked this" photo: own identity + lifecycle, checked before it is stored); references its recipe by `recipeId` and its cook by `cookId`. `PhotoFile` is a transient write model. |
| `BlockedPersonEntity` | Own root (someone the viewer blocked: created and removed on its own); its id is the blocked user's id. |
| `UserEntity` | Root (auth identity). Holds the user's own `CreatorClaim` (value object: `CreatorTag` + review status). |
| `UserProfileEntity` | Own root (profile lifecycle independent of auth session); references `UserEntity` by id. `CreatorSummaryEntity` (the Explore creators strip) is a read model of it, not a separate aggregate; `CreatorTag` / `CreatorHandle` are value objects. |
| `AuthSessionEntity` | Root (token lifecycle). |
| `NotificationEntity` | Own root; references related entities by id. |
| `FoodLogEntryEntity` | Own root (the food diary); references its recipe by `recipeId`. `DiaryDay` / `DiaryMonth` are read models over a user's entries, water and `NutritionGoals`; `Nutrients`, `NutritionGoals`, `Servings`, `CalendarDate`, `CalendarMonth` are value objects; `LoggableFood` is a transient one-serving view. |
| `DmRuleEntity` | Own root (Instagram comment-to-DM); references its post by `mediaId` and its recipe by `recipeId`. `InstagramConnection`, `InstagramMedia` and `DmSend` are read models; `DmKeywords` is a value object; `DmRuleDraft` is a validated, transient write model. |
| `HouseholdEntity` | Own root (the people who share a shopping list and a meal plan: started, joined and left on its own). Its members and invite are read models inside it; lines and meals stay their own roots and name their writer by id (`addedBy`). |
| `CollectionEntity` | Own root (a folder of the viewer's saved recipes: created, renamed and deleted on its own); refers to recipes by id. `CollectionName` is a value object; `CollectionChoice` (a collection plus whether it holds one recipe) is a read model of one recipe's filing state. |
| `ShoppingItemEntity` | Own root (one line of the viewer's shopping list); references the recipe it came from by `recipeId` (its `recipeName` is a server-kept label, not a reference). `ShoppingItemDraft` / `ShoppingItemChanges` are transient write models; `ShoppingAddResult` is a read model of one add. |

A PR that adds a domain entity MUST add a row here (root or member of which root) — the code-reviewer
blocks otherwise.

---

## Layer Details

### `src/core/`

Framework-agnostic building blocks shared across all layers.

The test for this layer is not "is it shared?" but **"is it a building block?"**. `core/di/`
holds the `Container`, which maps a bare `symbol` to a factory and never learns a single token
name — reusable in any project. The token list itself (`TOKENS`) enumerates *this* app's
repositories, use cases and ports, so it is composition knowledge and lives in
`application/di/tokens.ts`. Same reasoning keeps design tokens out of core (§5a).

| Module | Purpose |
|--------|---------|
| `src/core/failure/` | `ErrorMessageKey`, `DiagnosticMessage`, `ValidationFieldError` at the root; the concrete failures in `kinds/`, the only place `new Failure(` may appear; barrel `index.ts` |
| `@shared-kernel/core` (npm, our own library `shared-kernel`) | `Result`, `Failure`, `FailureCodes`, `Entity`, `ValueObject`, storage ports, `Chars`, `Numbers`, type guards. Shared by every app; add shareable things there |
| `src/core/di/container.ts` | `Container` class (register/resolve with lazy singletons), keyed by a bare `symbol` |
| `src/core/di/container-instance.ts` | Singleton `container` instance |

### `src/domain/`

The heart of the application. Pure TypeScript, no framework dependencies.

- **Entities** — `RecipeEntity`, `AuthSessionEntity`, `UserEntity`, `CommentEntity` extend `Entity<Props>` with factory `create()`
  methods returning `Result`.
- **Value Objects** — e.g. `Email` (self-validating class with a factory `create()` returning `Result`).
- **Enums / Literals** — typed string unions in their own files.
- **Repository Interfaces** — `RecipeRepositoryInterface`, `AuthRepositoryInterface`, `CommentRepositoryInterface` define contracts;
  implementations live in `src/infrastructure/`.

### `src/application/`

Orchestrates domain logic through use cases and manages UI state.

- **Use Cases** — Single-responsibility classes with an `execute(...)` method returning
  `Promise<Result<T, Failure>>`.
- **Stores** — vanilla Zustand stores (`createStore` from `zustand/vanilla`, typed `StoreApi<XStore>`) that call
  use cases and expose state; no React import in this layer. Presentation reads them with `useStore`.
- **DI Registration** — `src/application/di/register.ts` wires use cases and stores into the container.
- **Test Fixtures** — `src/application/__fixtures__/` contains fakes (e.g., `FakeAuthRepository`) for unit tests.

### `src/infrastructure/`

Implements domain interfaces with concrete I/O.

- **Repositories** — `AuthRepository`, `RecipeRepository` implement domain interfaces using `AxiosHttpClient`.
- **DTOs** — One interface per file (`RecipeDto`, `RecipesListDto`, …).
- **Mappers** — Pure functions (`toRecipe`, `toUser`) that convert DTOs to domain entities, returning
  `Result`. Mappers are stateless and have no dependencies, so plain exported functions are idiomatic.
  They are typed to the shared function-type contracts of `shared-kernel`: a reconstituting DTO→domain
  mapper is a `Mapper<TDto, TDomain, TFailure>` (returns `Result`); a total input→request-DTO mapper is a
  `RequestMapper<TInput, TDto>` (returns the DTO directly). These are **type aliases, not base classes** —
  mappers never become classes, and infallible field-copy transformers that fit neither contract stay
  plain functions.
- **Paging** — list endpoints return the wire envelope mapped to a page read model
  (`RecipePage`: `items`, `total`, `page`, `hasMore`), not a bare array. Dropping the
  envelope is what let the app request page 1 forever. The page comes from the caller;
  the query is built by a `RequestMapper`, not by the repository method.
- **Network** — `AxiosHttpClient` wraps Axios with typed error mapping to `Failure` subclasses. Every
  request carries `X-Request-Id`; a failed one leaves a Crashlytics breadcrumb with that id. A 401
  outside the credential routes runs one single-flight session refresh (`SessionRefresher`) and
  replays the request; only a refused refresh signs the user out.
- **Storage** — `SecureTokenStorage` serves the session from memory after the first read; on native it
  persists to SecureStore, on web it keeps tokens in memory only (the refresh token lives in the API's
  HttpOnly cookie). **Two key-value stores behind two ports:** `secureKvStore`
  (`SecureStore`, Expo SecureStore) holds only secrets — session, device id,
  attestation key — and its consumers declare that port, so the compiler refuses the everyday store in
  its place; `kvStore` (`KeyValueStore`, MMKV) holds everything else — caches, preferences,
  timers, the shopping outbox — and moves a key out of SecureStore on its first read. Web: both are
  `localStorage` (`*.web.ts` pairs). `FirstPageCache` keeps the last
  first page of the feed, the shopping list and saved recipes for offline starts; user-scoped copies are
  wiped at sign-out.
- **Constants** — `src/infrastructure/constants/api.ts` (URLs, limits) and `storage.ts` (storage keys).
- **DI Registration** — `src/infrastructure/di/register.ts` wires repositories and HTTP client.

### `src/presentation/`

All UI and user-facing logic.

- **Pages** — One routed page per folder in `src/presentation/app/{segment}/`. The route component lives in
  `index.tsx` (named export + `export default`), and its parts are co-located in a fixed set of subfolders:
  - `body/` — large view sections or phase views of the screen.
  - `items/` — row / tile / chip / card components rendered in lists or grids.
  - `sheets/` — the shared modal surfaces. `BottomSheet` is the only place that renders a
    modal panel: it presents as a bottom sheet on the mobile shell and as a **centred
    dialog on the web shell**, because a panel glued to the bottom edge of a desktop
    window is a touch idiom (its grabber promises a drag a mouse never performs). Screens
    compose it — they never hand-roll a `Modal`; `check:structure` rule L blocks that.
  - `hooks/` — the page's `use-*` hooks (one hook per file).
  - `model/` — pure TypeScript: types, mappers, constants, and label helpers.
  - `__tests__/` — inside the subfolder that owns the file under test.

  Co-located files MUST live in one of those subfolders (`check:structure` rule E). A dynamic-route
  feature nests its detail page — e.g. `app/recipes/` holds the list page plus `[recipeId]/` (detail
  page) and `shared/` for parts used by both. Root shell files sit at the app root: `_layout.tsx`
  (root layout), `+html.tsx`, `index.tsx` (entry redirect).

  **Route registration** — only `index.tsx`, `_layout.tsx`, `+special` and `[param]` files become routes.
  `metro.config.js` swaps expo-router's catch-all route context for
  `src/presentation/navigation/route-context.js`, whose regex admits only those files; a new page is therefore
  always `app/<segment>/index.tsx` — a flat `app/<segment>.tsx` will NOT register. Static web exports
  still emit stray pages for co-located files (the CLI scans the file system directly), so
  `npm run build:web` runs `scripts/prune-web-export.mjs` afterwards; real pages always export as
  `<segment>/index.html`. Typed-routes generation sees co-located files too, which only loosens the
  generated `Href` union — harmless. Revisit `route-context.js` on every Expo SDK / expo-router upgrade.
- **Navigation (shell)** — `src/presentation/navigation/`: `route-context.js` (router file filter),
  `use-auth-guard.ts`, `use-instagram-share-import.ts`, `alarm-screen.tsx` (global overlay rendered by the
  root layout).
- **Bootstrap** — `AppBootstrap` (DI init + hydration), `StoresProvider` (React context for stores).
**Placement follows consumers.** A module read by exactly one page belongs in that page's folder, not
in `base/`; a module read by two or more pages belongs in `base/`, not inside one of them. The root
layout is not a page, so the global shell chrome it mounts (tab bar, toast host, web header, active
timers bar, splash overlay) correctly stays in `base/widgets/`.

- **Widgets** — Shared UI components in `src/presentation/base/widgets/`, grouped by category folder: `text/`,
  `buttons/`, `cards/`, `sheets/`, `layout/`, `media/`, `feedback/`, `loading/`, `settings/`, `navigation/`,
  `timers/`, `brand/`, `inputs/`, and `web-header/`. A widget used by only one page lives in that page's
  folder, not here.
- **Theme** — `src/presentation/base/theme/`, three folders: `tokens/` (design measurements + the
  device-scaling primitives in `scale.ts`), `colors/` (palettes, `themes.ts`, semantic surfaces) and
  `context/` (the active-theme provider and `use-theme`). Full inventory and naming rules: §5a.
- **Responsive** — `src/presentation/base/responsive/`: viewport breakpoints, the `LayoutProvider` context
  and the web-shell state. Decides *layout* (which arrangement); `theme/tokens/scale.ts` decides
  *measurement* (how big within that arrangement).
- **i18n** — `src/presentation/i18n/i18n.ts` and the 14 catalogues in `src/presentation/i18n/locales/` (ar, de, en, es, fr, hi, id, it, ja, ko, pt, ru, tr, zh).
- **Utils** — `src/presentation/base/utils/`.

---

## Coding Standards

These rules are **mandatory**. Every agent and every human contributor must follow them. The `code-reviewer`
agent must flag any violation as a blocking issue.

---

### 1. One Declaration Per File

Each file publishes exactly **one** top-level declaration: one class, one interface, one type alias,
one React component, or one enum. The rule is about a file's public surface, so the exceptions are:

- Barrel `index.ts` files that only re-export.
- A `ComponentNameProps` interface that lives in the same file as its component (it must be named
  exactly `<ComponentName>Props` — see Standard 7).
- **Any non-exported type or interface.** A parameter shape only its own class or hook ever names is
  a private detail of that declaration, not a second thing the file offers. `use-x-args.ts`,
  `x-store-deps.ts` and `x-input.ts` files spread one unit of meaning over two or three files and
  made nothing easier to find — the reader still had to open the consumer to learn what the type was
  for. Declare it unexported, directly above its consumer. The moment a second file imports it, it is
  public and earns its own file again.
- The merged-enum idiom: a `const X` object plus a same-named `type X` union (and `X_VALUES` arrays),
  or a union type derived via `typeof` from a const in the same file. One concept = one file.
- Constants-only files (`src/infrastructure/constants/api.ts`, `theme/tokens/spacing.ts`, …) and pure-function
  collections with **no** exported type/interface in the file (mappers, `i18n.ts`, `timer-controls.ts`).

Frequent violations to watch for — all of these must be split:

- A second EXPORTED type in a file that already exports a class, hook or component.
- A provider component and its `use*` hook in one `*-context.tsx` file — the hook gets its own
  `use-x.ts` file (Standard 8).
- Logic helpers embedded in a component file — move them to the page's `model/` folder.

A Zustand store is one file: `x-store.ts` exports `configureXStore` and keeps its deps interface
unexported above it. The state type stays in `x-store-state.ts`, because screens import it.

**Placement of extracted declarations:** inside a page folder, pure types go to that page's `model/`;
inside `base/*`, the type becomes a sibling file in the same folder. File name = kebab-case of the
declaration it contains.

```ts
// ✅ recipe-entity.ts — one entity class
export class RecipeEntity extends Entity<RecipeProps> { ... }

// ❌ recipe-entity.ts — two unrelated declarations
export class RecipeEntity extends Entity<RecipeProps> { ... }
export class RecipeMapper { ... }   // move to recipe-mapper.ts
```

---

### 2. Class vs. Function — When to Use Each

Use **classes** for any construct that has constructor dependencies, manages state, or represents a
long-lived object: use cases, repositories, HTTP clients, storage adapters, domain entities.

Use **pure functions** for stateless, dependency-free data transformers (mappers, formatters, validators)
where a class would add no value.

| Construct | Form |
|-----------|------|
| Use case | `class GetRecipeUseCase { execute(...) }` |
| Repository | `class HttpRecipeRepository implements RecipeRepositoryInterface { ... }` |
| HTTP / Storage | `class AxiosHttpClient { ... }` / `class SecureTokenStorage { ... }` |
| Domain entity | `class RecipeEntity extends Entity<RecipeProps> { ... }` |
| DTO mapper | `export const toRecipe = (dto: RecipeDto): Result<RecipeEntity, ...> => { ... }` |
| Date formatter | `export const formatDate = (d: Date): string => { ... }` |

Never create a class whose only method is a static or standalone transform — use a plain function instead.

---

### 3. JSDoc on Classes and Non-Obvious Public Methods

Every **class** must have a JSDoc summary. Public methods and exported functions get a JSDoc when the
signature alone does not fully communicate intent, edge cases, or failure modes.

Rules:

- Use `/** ... */` style.
- First line is imperative: "Returns …", "Fetches …", "Validates …".
- Add `@param` / `@returns` only when the type names alone are not enough.
- Do **not** document the trivially obvious (a `constructor`, a one-line getter, a pass-through `execute`).

```ts
/**
 * Retrieves a single recipe by its identifier.
 * Fails with NotFoundFailure when the recipe does not exist on the server.
 */
export class GetRecipeUseCase {
  constructor(private readonly repo: RecipeRepositoryInterface) {}

  // No JSDoc needed — signature is self-explanatory.
  execute(id: string): Promise<Result<Recipe, Failure>> {
    return this.repo.getRecipe(id);
  }
}

/**
 * Maps a raw API DTO to a domain Recipe entity.
 * Promotes the single `image` field into a one-item media gallery so the
 * MediaGallery widget always has data to render.
 */
export const toRecipe = (dto: RecipeDto): Result<Recipe, ValidationFailure> => { ... };
```

---

### 4. Files Must Stay Simple and Focused

A file is too complex when a reader cannot understand its purpose at a glance.

- **Domain entity / value object** — ~80 lines max.
- **Use case / mapper** — ~120 lines max.
- **Screen component** — extract sub-components into the same feature folder when the file grows unwieldy.
  There is no hard line limit for screens because form-heavy screens are inherently large, but each
  logical section (form section, list item, modal) must live in its own sub-component file.
- No nested class definitions anywhere.
- No more than 2 levels of callback nesting inside a method — extract a private helper instead.

#### 4a. Folders must stay scannable — the 10 / 15 rule

The same discipline applies one level up. A folder is a unit of meaning, not a bucket: past roughly
ten sibling files nobody *reads* the folder any more, they grep it, and at that point the folder has
stopped telling you anything. This is not hypothetical — it is exactly how `base/theme/` reached 46
flat files and how the 90-key `sizes` object survived as long as it did.

Two tiers, counting **only the files directly in the folder** (subfolders are the fix, so they are
not part of the count):

| Files | Meaning |
|-------|---------|
| ≤ 10 | Fine. |
| 11–15 | **Soft limit.** `check:structure` prints the folder as a warning. Look for a grouping before adding another file; a reviewer may ask for one. Not blocking. |
| > 15 | **Hard limit — blocking.** Group the related files into subfolders. |

`__tests__/`, `__fixtures__/` and `__mocks__/` are exempt: they mirror the shape of the code they
cover, and splitting them on their own would only decouple them from that shape.

**Why the soft tier exists.** Some flat lists are *forced* by another rule, and splitting those on
a script's say-so would invent fake categories. `core/failure/` reached 14 files purely because
Standard 1 puts one `Failure` subclass in each; a blanket "max 10" would have flagged it on day one
and taught everyone to ignore the check. Reviewed by a human, it did turn out to have an honest
split — the contract (base class + the two shapes it carries) at the root, the catalogue of concrete
failures in `kinds/` — but that is a judgement about meaning, not something a file count can make.
So the soft tier prompts that judgement and the hard tier encodes the point where no arrangement of
contents is scannable any more.

**How to split.** Group by what the files are *for*, never by what they *are*. `theme/tokens/`
became `sizing/` + `typography/` + `effects/`, not `objects/` + `functions/`; a page's crowded
`model/` becomes `taxonomy/` + `validation/` + `drafting/`, not `types/` + `helpers/`. The
same rule as §13a: capability, not kind. If no honest grouping exists, that is usually a sign the
folder holds two unrelated concerns and one of them belongs somewhere else entirely.

---

### 5. Constants — No Magic Values in Business Logic

Hardcoded numbers, strings, colours, and sizes are forbidden outside dedicated constants files.

#### Where constants live

| Constant type | File |
|---------------|------|
| Empty string, separators (`,`, `.`, `/`, `\n`) | `Chars` of `@shared-kernel/core` |
| Structural numbers (`0`, `1`, `2`, `-1`) | `Numbers` of `@shared-kernel/core` |
| Regexes shared by more than one file | `Patterns` of `@shared-kernel/core` |
| Locale codes (`en`, `tr`) | `src/application/i18n/locale-constants.ts` |
| API endpoints, page sizes, timeouts | `src/infrastructure/constants/api.ts` |
| Storage keys | `src/infrastructure/constants/storage.ts` |
| Any design measurement (spacing, size, opacity, tracking, z-order, …) | `src/presentation/base/theme/` — see §5a |
| Colour palettes (light & dark) | `src/presentation/base/theme/colors/palette/themes.ts` |
| A value only one page reads | that page's `model/` folder |
| A value only one shared widget reads | a sibling file next to the widget |

```ts
// ✅ correct
import { spacing, fontSizes } from '@presentation/base/theme';
import { colors } from '@presentation/base/theme/themes';

const styles = StyleSheet.create({
  title: { fontSize: fontSizes.title, marginBottom: spacing.md },
  card:  { backgroundColor: colors.card },
});

// ❌ wrong — magic numbers and hex codes inline
const styles = StyleSheet.create({
  title: { fontSize: 24, marginBottom: 12 },
  card:  { backgroundColor: '#F5F5F5' },
});
```

#### `shared-kernel` — named literals (default for all new code)

`@shared-kernel/core` homes literals whose meaning is **structural**, not visual, for every app. Every
layer may import it.

```ts
import { Chars, Numbers, Patterns } from '@shared-kernel/core';

// ✅ correct
const [name, setName] = useState(Chars.empty);
if (items.length === Numbers.zero) return null;
const first = parts[Numbers.zero];
const padding = Numbers.zero;

// ❌ wrong — bare structural literals
const [name, setName] = useState('');
if (items.length === 0) return null;
```

**What does NOT belong here** — putting a measurement in `Numbers` is a review finding:

- Design measurements (spacing, radii, font/icon sizes, opacity) → `theme/` (§5a).
  `layoutSizes.homeHeaderMin` stays a bare `0` because it is a measurement sitting beside `132` and `96`.
- API limits, page sizes, timeouts → `infrastructure/constants/api.ts`.
- Arbitrary numbers. `Numbers` holds `zero`/`one`/`two`/`minusOne` only — never add `20`.
- Feature-local regexes (ingredient parsing, route matching) stay next to the code that owns them.
  Only a pattern that would otherwise be **re-declared in two files** is promoted to `Patterns`.

#### Two invariants that will break the build if ignored

**1. `Chars` / `Numbers` values are deliberately widened** — written `'' as string`
and `0 as number` inside the `as const` object. These assertions are **not** redundant and must
never be "cleaned up". Without them the properties get literal types (`''`, `0`), which infects
every call site relying on widening: `useState(Numbers.zero)` infers `useState<0>`, so any
later `setX(someNumber)` fails to compile. This hit ~42 sites during the original migration.

`LocaleConstants` and `Patterns` intentionally keep their literal types — the `'en' | 'tr'`
unions and narrowing depend on them. Do not widen those.

**2. No `g` or `y` flag in `Patterns`.** The patterns are shared module-level instances;
a global/sticky RegExp carries `lastIndex` between calls, so two unrelated call sites would
silently corrupt each other's matches. A pattern needing `g` is constructed per use.

#### No literal sequences in components

A raw array of numbers in a component or service is a magic value — including when only part of it
looks meaningful. **Name the whole sequence** in a constants file; do not half-substitute it.

```tsx
// ❌ wrong — raw sequence inline
locations={[0, 0.45, 0.8, 1]}
vibrationPattern: [0, 500, 300, 500, 300, 500],

// ❌ also wrong — half-named, hides the pattern the neighbours form
locations={[Numbers.zero, 0.45, 0.8, 1]}

// ✅ correct — the sequence is named where it is defined
locations={HeroGradientConstants.locations}
vibrationPattern: [...ALARM_VIBRATION_PATTERN],
```

Where a count drives the sequence, derive it instead of listing it:
`Array.from({ length: PASSWORD_STRENGTH_SEGMENTS }, (_, i) => …)`.

#### `presentation/base/constants/` — cross-cutting UI values only

UI-specific values do **not** go in `shared-kernel` (core is framework-free and shared by every
layer). The genuinely cross-cutting ones live in `src/presentation/base/constants/`, consumed via
the `@presentation/base/constants` barrel:

| File | Holds |
|------|-------|
| `animation-constants.ts` | Driver ranges for `interpolate()` / `interpolateColor()` |
| `route-paths.ts` | Every in-app expo-router navigation target |

Scalars here carry `as number` / `as string` for the same reason as `shared-kernel` — see the
widening invariant above.

**The test for this folder is REUSE, not type.** A number is not "a constant" because it is a
number. Before adding a file here, count the consumers:

- More than one feature reads it, and it is not a measurement → this folder.
- It is a measurement of any kind → `theme/` (§5a), never here.
- Exactly one page reads it → that page's `model/` folder
  (`app/register/model/password-strength-segments.ts`).
- Exactly one shared widget reads it → a sibling file next to that widget
  (`base/widgets/cards/recipe-card-tag-limit.ts`).

This folder previously held a `PresentationValueConstants` grab-bag whose three members were read
by three unrelated features, and a gradient's stop geometry whose matching colours lived two layers
away in `app/recipes/model/`. Both are the same failure: a shared bag makes an unshared value look
shared, and splits things that only make sense together.

**Layer check before choosing a home.** `presentation/base/constants` is unreachable from
`domain`, `application` and `infrastructure` (`ALLOWED_IMPORTS` in `scripts/check-structure.mjs`).
A value used by a repository or service goes in `src/infrastructure/constants/` instead — this is
why the alarm vibration pattern lives in `infrastructure/constants/notifications.ts`.

**Readonly arrays and native APIs.** Export sequences as `readonly`, and spread at the call site
(`[...ALARM_VIBRATION_PATTERN]`) when the consumer demands a mutable `number[]` — several
Expo/React Native props do. Never widen the constant to mutable just to satisfy a call site: that
turns it into shared state a native module can write through.

---

### 5a. Design Tokens & Responsive Sizing

`src/presentation/base/theme/` is split into three folders by what a file is *for*:

| Folder | Answers | Contents |
|--------|---------|----------|
| `tokens/` | "how big / far apart / opaque / deep?" | every design measurement, plus `scale.ts` |
| `colors/` | "what colour?" | palettes, `themes.ts`, contrast helpers, severity surfaces |
| `context/` | "which theme is active?" | the theme provider, its types, `use-theme` |

A hook lives beside the thing it serves — `use-theme` in `context/`, `use-text-line-height` in
`tokens/` — rather than in a `hooks/` dump, so the folder a file sits in still answers "what is this
for?". The `@presentation/base/theme` barrel re-exports the token and colour **values** a component
consumes; hooks, contexts and theme definitions keep their own import paths, so pulling in a spacing
number never drags a React context along with it.

Design tokens are **lowercase** objects (`spacing`, `iconSizes`, `opacities`); `*Constants`
PascalCase objects are reserved for non-design literals. That casing is the fastest signal of which
of the two vocabularies you are reading.

**Why these are not in `src/core/`** — the question comes up because a type scale looks reusable
enough to be "shared". Reusability is not what `core` is for; **dependency direction** is. `core` is
the innermost layer, imports nothing (`ALLOWED_IMPORTS.core === ['@core']`) and is imported by
`domain` and `infrastructure` — so a token placed there is a token a repository is allowed to read,
which is precisely the inward pull Clean Architecture exists to stop. Concretely it would also drag
React Native inward: `font-sizes.ts` → `scale.ts` → `Dimensions`/`PixelRatio`/`Platform`, into a
layer whose only imports today are its own files. If these tokens ever need to be shared across
*projects*, that is a published design-system package, not `src/core/`.

Everything below lives in `tokens/`:

| Module | Holds | Device-scaled? |
|--------|-------|----------------|
| `spacing.ts` | The one gap ladder — margins, paddings, `gap` | yes |
| `radii.ts` | Corner radii (`round` is the pill sentinel) | yes, except `round` |
| `font-sizes.ts` | The type scale, role-named | yes, at half strength |
| `font-weights.ts` | Weight ladder `regular` → `heavy`; literal types, never widened | n/a |
| `line-heights.ts` | Line-box **multipliers** — never absolute points | n/a (ratios) |
| `letter-spacings.ts` | Tracking ladder, `ultraTight` → `wider` | no |
| `icon-sizes.ts` | Glyph sizes, strict t-shirt ladder | yes |
| `control-sizes.ts` | Boxes the user taps or types into | yes |
| `avatar-sizes.ts` | Avatar diameters + ring frames | yes |
| `media-sizes.ts` | Image / thumbnail / hero boxes | yes |
| `decor-sizes.ts` | Non-interactive ornament (badges, discs, dots) | yes |
| `layout-sizes.ts` | Content caps, column gaps, sticky offsets | **no** — see below |
| `aspect-ratios.ts` | `width / height` ratios for media boxes | n/a |
| `border-widths.ts` | Stroke weights and hairline dividers | **no** |
| `opacities.ts` | Named alpha levels | n/a |
| `color-alphas.ts` | Hex alpha suffixes for tinting a theme colour | n/a |
| `z-indices.ts` | The app's whole stacking order | n/a |
| `max-font-scales.ts` | `maxFontSizeMultiplier` caps — last resort only | n/a |
| `shadows.ts` | The elevation ladder | offsets/blur only |

#### Naming rules inside a token module

1. **Scales are t-shirt ladders; components are role-named.** `iconSizes`, `spacing` and `radii`
   name a position on a scale (`xs` → `illustration`), because nothing about a 16pt glyph says what
   it is for. `controlSizes` names the control (`button`, `input`, `chip`), because a control size
   is chosen by what the control *is*, and two controls that share a number today must be able to
   diverge tomorrow without dragging the other with them.
2. **A ladder must be monotonic and complete.** The previous `sizes` bag had `iconXxs` (18) larger
   than `iconSm` (16) — names that cannot be ordered are names that cannot be reviewed. If a new
   value breaks the ordering, the ladder is wrong, not the value.
3. **Opacity suffixes grade the EFFECT, not the number.** Within a family
   (`pressed*`, `disabled*`, `onMedia*`, `scrim*`) the order is
   `Faint < Subtle < Light < (default) < Strong`, where `Faint` always has the weakest visible
   effect. That holds whether the effect is a lower alpha (dimming) or a higher one (a scrim). The
   old set had `disabledStrong` (0.6) dimming *less* than `disabled` (0.5) while `pressedStrong`
   (0.7) dimmed *more* than `pressed` (0.75) — the same suffix meaning opposite things in
   neighbouring families.
4. **Reuse the nearest step before adding one.** A 15pt and a 16pt glyph are not a distinction
   anyone can see; they are two names for one decision.

#### Device scaling

`tokens/scale.ts` reads the device's **shortest** viewport edge once at module load and derives a
factor against a 375pt baseline, clamped to `[0.9, 1.12]`. `scale()` applies it to layout
measurements; `scaleFont()` applies half of it to type, because the OS accessibility font scale
multiplies on top of whatever we emit.

- **Shortest edge, not width** — the factor must be orientation-independent, or rotating a phone
  would resize every control on screen.
- **Neutral on web** — the web build adapts through breakpoints, and a desktop viewport would
  otherwise inflate the entire UI. A module-load read cannot follow a browser resize anyway.
- **Not everything scales.** `layoutSizes` (max-widths, breakpoint-ish thresholds) are properties
  of the *viewport*, not of the device — scaling them would fight
  `base/responsive/breakpoints.ts`, which is the component that decides layout at that altitude.
  `borderWidths` stay unscaled so a hairline stays a hairline instead of a blurry 1.12px.

#### Sizing rules in components

1. **`minHeight`, not `height`, on anything containing text.** A pinned height is only correct for
   a *shape* — a circular icon button, an avatar, a media box. The moment a box holds a label it
   has to grow: labels wrap, Turkish is longer than English, and the OS font scale multiplies the
   glyphs but not the box.
2. **Never write an absolute `lineHeight`.** React Native multiplies `fontSize` by the system font
   scale at render time and leaves `lineHeight` exactly as written, so `lineHeight: 22` stops
   containing its own glyphs as soon as the user turns text size up. Use `useTextLineHeight` for
   rendered text (it re-derives from the live `fontScale`) or `lineHeightFor` inside a
   `StyleSheet.create()` entry.
3. **Prefer `aspectRatio` to a pinned image height.** A ratio follows whatever width the column
   gives it; a height only ever matches one screen.

   **A max-height and an aspect ratio cannot both hold.** Once the box is wider than
   `maxHeight x ratio`, one of them has to give, and it is always the ratio: the home hero drifted
   from 1.6:1 to a 2.6:1 letterbox with the photo cropped to a band, and it squared up again as the
   window narrowed. Cap the **width** instead and let the ratio derive the height —
   `maxWidth = maxHeight x ratio`, written as that expression so the cap moves when the ratio does.

   **Express the bound as a share of the viewport, not a pixel count**, whenever the thing competes
   with the fold: `layoutSizes.heroViewportShare` is what stops a hero eating a short landscape
   window, and it adapts to a tall one for free. A pixel cap only ever suits the screen it was
   measured on.

4. **Divide by proportion; pin nothing.** A row states its split in flex weights (the hero is `5`
   beside `3`) and its shape in one ratio, and every height in it follows. Two siblings that each
   carry their own size will disagree: the hero's featured card took its height from a ratio while
   the minis beside it each carried a `minHeight`, so the column came out taller and the row ended
   ragged along the bottom. One dimension is declared per row; the rest is derived.

5. **A cap is a readability constraint, so reading and browsing do not share one.** A 2000px line
   of instructions is unreadable, which is why `recipeDetail` caps at 980 and the forms at 480. A
   grid of cards has no line length to protect, so sharing that cap with the feed froze it at three
   columns from a 1200px window to a 4K one — every pixel past the cap bought nothing. Browsing caps
   far wider (`recipes`, `myRecipes`).

   **The layout and the maths that sizes items inside it must read the SAME cap.** They were three
   separate constants that disagreed: the column maths sized cards against a cap the container never
   applied, so the feed shipped with no gutter at all while the arithmetic assumed one.
6. **Multi-line fields use `AutoGrowTextInput`** (`base/widgets/inputs/`), never a bare
   `multiline` `TextInput` with a fixed height. react-native-web renders `multiline` as a real
   `<textarea>`, which does not grow with its content — it keeps its box and puts a scrollbar down
   the side. The web half of that platform pair measures and resizes the element itself.
7. **`maxFontSizeMultiplier` is a last resort.** It stops honouring the user's accessibility
   setting, so it is only for text inside a shape that genuinely cannot grow (digits in a
   fixed-diameter badge). Everywhere else, make the box flexible instead.

---

### 6. React Native — Styles

- **Always use `StyleSheet.create()`** for static style objects. Inline style objects (`style={{ margin: 8 }}`) are forbidden for static values because they create a new object on every render.
- **Dynamic styles** (values that depend on runtime state or theme) may use inline objects only for the
  dynamic portion. Static portions must still live in `StyleSheet.create()`.
- Combine static and dynamic styles with an array: `style={[styles.base, { backgroundColor: color }]}`.

```tsx
// ✅
const styles = StyleSheet.create({ container: { flex: 1, padding: spacing.md } });
<View style={[styles.container, { backgroundColor: theme.colors.background }]} />

// ❌
<View style={{ flex: 1, padding: 16, backgroundColor: theme.colors.background }} />
```

---

### 7. React Native — Component Props Interface

- Every React component's props must be typed with an interface named `ComponentNameProps`.
- Export the `Props` interface so callers can reference it.
- Place the interface directly above the component function in the same file.

```tsx
// ✅
export interface RecipeCardProps {
  recipe: Recipe;
  onPress: (id: string) => void;
}

export const RecipeCard = ({ recipe, onPress }: RecipeCardProps): React.JSX.Element => { ... };
```

---

### 8. React Native — Custom Hooks

- Custom hooks must be named with the `use` prefix (`useRecipeList`, `useTheme`).
- A custom hook file must export exactly one hook function — and nothing else that is a component,
  class, interface, or type alias. In particular a context's provider component and its consumer hook
  live in **separate** files (`theme-context.tsx` + `use-theme.ts`).
- Hooks that depend on a store must accept no arguments and read the store internally; they must not
  accept store state as props.
- Hooks are thin adapters over application stores / use cases: view-facing glue only, no business
  rules (those belong in `src/domain/`, orchestration in `src/application/`).
- Stores are read with `useStore(store, (s) => …)`; actions in handlers through `store.getState()`.
- Async I/O with cleanup (`try … finally`) lives in a plain async function outside the hook, or uses
  `.finally()`; the hook guards and orchestrates. The compiler cannot compile `try … finally`.
- See CLAUDE.md rule 8 and its rationale below for the compiler's rules.

```ts
// ✅
const { authStore } = useStores();
const isSignedIn = useStore(authStore, (s) => s.state.status === StoreStatus.Authenticated);
const t = useTranslations();
const today = useToday();

// ❌ — not a hook to the compiler; global reads cached past a change
const isSignedIn = authStore((s) => s.state.status === StoreStatus.Authenticated);
const label = t().common.retry;
const today = CalendarDate.today();
```

---

### 9. React Native — Lists

- `FlatList` and `SectionList` must always declare a `keyExtractor` prop that returns a stable, unique key.
- Never use the array index as a key for mutable lists.

```tsx
// ✅
<FlatList keyExtractor={(item) => item.id} ... />

// ❌
<FlatList keyExtractor={(_, index) => String(index)} ... />
```

---

### 10. React Native — Accessibility

Every interactive element (`Pressable`, `TouchableOpacity`, button widget) must declare at minimum:

- `accessibilityRole` — describes the element type (`"button"`, `"link"`, `"checkbox"`, …).
- `accessibilityLabel` — human-readable description when the visual label is not text.

---

### 11. Internationalization (i18n)

- All user-visible strings in `src/presentation/` must come from `t()` (never hardcoded).
- Translation files: the 14 catalogues in `src/presentation/i18n/locales/` (ar, de, en, es, fr, hi,
  id, it, ja, ko, pt, ru, tr, zh); `en.ts` is the shape the others must match.
- The active language is restored by `LocaleService` (saved choice, else the device locale via
  `expo-localization`) and sent on every request as `Accept-Language`.
- Every catalogue stays in sync — a key added to one is added to all 14 with a real translation in the
  same commit; parity tests fail otherwise (`i18n-copy` skill).

---

### 12. Error Handling — `Result<T, Failure>`

- Use `Result<T, Failure>` everywhere; never throw exceptions in domain or application code.
- Domain `create()` factory methods return `Result<Entity, ValidationFailure>`.
- Infrastructure maps HTTP errors to typed `Failure` subclasses (`NetworkFailure`,
  `UnauthorizedFailure`, `NotFoundFailure`, `UnknownFailure`).
- `src/presentation/` may `throw` only inside error boundaries.

---

### 13a. Feature Folders in domain / application / infrastructure

A feature folder is grouped **by capability**, never left as one flat pile of files. Once a
feature folder passes roughly a dozen files, split it: each capability gets its own folder
holding everything that capability needs — use case, state, store, deps, DTOs, mappers — plus
its own `__tests__/`.

```
src/application/recipes/
  create/      create-recipe-use-case.ts, create-recipe-state.ts
  generate/    generate-recipe-{input,state,use-case}.ts, __tests__/
  detail/      recipe-detail-{state,store,store-deps,store-state}.ts,
               configure-recipe-detail-store.ts, get-recipe-use-case.ts
  list/        recipe-list-*.ts, list-recipes-use-case.ts, __tests__/
  taxonomy/    taxonomy-*.ts, load-taxonomy-use-case.ts, __tests__/
```

Rules:

- **Group by capability, not by kind.** `create/` and `list/`, never `use-cases/`, `stores/`,
  `states/` — grouping by kind just reproduces the flat pile one level down.
- **What the aggregate root owns stays at the feature root.** In `domain/recipes/` the entity,
  its summary and its repository interface stay put; only the capability-specific types move
  into `create/`, `media/`, `taxonomy/`, … The same applies to `recipe-repository.ts` and
  `recipe-mapper.ts` in infrastructure.
- **The same capability name is used across layers.** `create/`, `refine/`, `taxonomy/` and
  `media/` mean the same thing in `domain/`, `application/` and `infrastructure/`.
- **Capability-internal `dtos/` / `mappers/` subfolders — only at ≥2.** Within a folder
  (a capability folder or a not-yet-split flat feature root), once it holds **two or more**
  DTO files, move them into a `dtos/` subfolder; likewise `mappers/` for two or more mappers.
  A single DTO or mapper stays flat at the folder root — never create a one-file folder. This
  is by-capability on the outside, by-kind only on the inside, and only when the count earns it
  (e.g. `infrastructure/recipes/dtos/`, `infrastructure/recipes/taxonomy/dtos/`). Repositories
  are one-per-feature, so no `repositories/` subfolder.
- **Tests move with their subject** into that capability's `__tests__/`.
- **No barrel `index.ts` per capability.** Imports stay explicit deep paths
  (`@application/recipes/list/recipe-list-store`), which keeps the layer graph readable and
  avoids import cycles between capabilities.

### 13. Testing

- Tests live next to the code they test in `__tests__/` directories.
- Domain and core tests are pure unit tests — no mocks, no external I/O.
- Application tests use fakes (`FakeAuthRepository`) for repository dependencies.
- Infrastructure mapper tests validate DTO-to-entity mapping with known fixture data.
- Test runner: Jest via `jest-expo`.

---

## Pre-Commit Quality Gate

A pre-commit hook (Husky + lint-staged) runs automatically on every `git commit`:

1. **lint-staged** — runs `eslint --fix` on every staged `.ts` / `.tsx` file. Commit is blocked if any
   ESLint error remains after auto-fix.
2. **TypeScript** — runs `tsc --noEmit` against the full project. Commit is blocked on any type error.
3. **Structure** — runs `npm run check:structure` (`scripts/check-structure.mjs`). Commit is blocked on:
   - one-declaration-per-file / one-hook-per-file violations (Standards 1 and 8),
   - layer-dependency violations (Dependency Rule) beyond the sanctioned exceptions and the shrinking
     `KNOWN_DEBT` list,
   - relative imports (`./`, `../`) outside barrel `index.ts` files — use the `@layer/...` alias,
   - loose files at the `src/presentation/base/widgets/` root (category folders only),
   - entity-naming violations (rule G): a class extending `Entity` must be named `*Entity` and live
     in a `*-entity.ts` file (CLAUDE.md §21). The companion `*Type` suffix for bare type aliases is a
     judgment call, so it is enforced by `code-reviewer`, not this gate.
   - a stale or missing `PROJECT-MAP.md` (rule J): the generated map carries a fingerprint of
     every folder and file name under `src/`, so an index that no longer describes the tree fails
     the gate instead of quietly misleading the next reader. Fix with `npm run map`.
   - folder file-count violations (rule I, CLAUDE.md §14c): more than 15 files directly in one folder.
     Folders in the 11-15 band are printed as a non-blocking warning instead.
   - responsive-sizing violations (rule H, CLAUDE.md §6b): an absolute `lineHeight` literal, or a bare
     `<TextInput multiline>` outside the `AutoGrowTextInput` pair. Both are invisible in a normal
     simulator run — the first only clips at a large OS font scale, the second only shows its scrollbar
     on the web build — which is exactly why they are mechanical checks rather than review notes. The
     remaining §5a rules (`minHeight` over `height`, `aspectRatio` over pinned image heights, token
     placement) need judgment and stay with `code-reviewer`.

No task is "done" until `npm run lint`, `npx tsc --noEmit`, `npx jest`, **and** `npm run check:structure`
are all green.

To bypass in an emergency: `git commit --no-verify` (use sparingly; document why in the commit message).

---

## External Dependencies

| Package | Purpose |
|---------|---------|
| `expo` (SDK 57) | Framework |
| `expo-router` | File-based routing |
| `expo-localization` | Device locale detection |
| `expo-secure-store` | Secure key-value storage (native) |
| `expo-web-browser` | In-app browser for external links |
| `axios` | HTTP client |
| `zustand` | State management |
| `@noble/ciphers` + `expo-crypto` | AES-256-GCM API envelope; native random bytes for its IVs |
| `@react-native-firebase/*` / `firebase` | Social sign-in, Analytics, Crashlytics (native) / web counterparts |
| `@react-native-google-signin/google-signin`, `expo-apple-authentication` | Google and Apple sign-in |
| `@live-assistant/core`, `gemini`, `audio` | Voice assistant library (own repo, rule 27) |
| `react-native-audio-api` | PCM microphone and playback for the assistant |
| `react-native-google-mobile-ads`, `expo-tracking-transparency` | Feed ads; ATT before consent on iOS |
| `expo-notifications` | Timers, reminders and push |
| `react-native-reanimated`, `react-native-gesture-handler` | Animation and gestures |
| `expo-image`, `expo-image-picker`, `expo-image-manipulator` | Recipe photos |
| `husky` | Git hooks management |
| `lint-staged` | Run linters only on staged files |

---

## Backend

`recipely-backend` — a separate repository (Node + Express + Prisma + PostgreSQL on Oracle Cloud).
It is the only API this app talks to; there is no public sandbox behind it.

| Environment | Host | Used by |
|---|---|---|
| Production | `https://api.recipely.net` | release builds, recipely.net |
| Development | `https://dev-api.recipely.net` | `APP_VARIANT=development` builds, dev.recipely.net |

The variant is chosen in `src/infrastructure/constants/api.ts`, which also owns every route, page
size and request timeout — nothing else in the app names a host or an endpoint. Requests under
`/api/v1` are wrapped in an AES-256-GCM envelope keyed by `API_AES_KEY_HEX`, which must equal the
backend's `API_AES_KEY`; `/health` and the avatar upload sit outside that prefix. Multipart
uploads travel as plain multipart over TLS; their `/api/v1` replies are still enveloped.

The key ships inside the app, so the envelope is no secret from someone who unpacks it — TLS is
what keeps traffic out of sight, and release builds harden it twice: no cleartext at all
(`check:structure` rule AT) and the production host pinned to the four ISRG root keys
(`plugins/withApiCertificatePinning.js`, Android `<pin-set>` + iOS `NSPinnedDomains`). Moving
`api.recipely.net` off Let's Encrypt takes a release with the new pin FIRST; `npm run verify:pins`
checks the live chain against the shipped pins and belongs in every release check. The Android pins
expire on the plugin's `PIN_EXPIRATION` (fail open, not offline) — move it forward each release.

**Sessions.** Sign-in returns a short-lived access JWT and an opaque refresh token. The backend stores
only the refresh token's SHA-256, rotates it on every `POST /auth/refresh`, and revokes the whole
sign-in family when a revoked token is presented again (a copy exists). Native apps keep the refresh
token in SecureStore; the web client sends `X-Recipely-Session: cookie` and receives it as an
`HttpOnly; Secure; SameSite=Strict` cookie scoped to `/api/v1/auth`. A password reset, "sign out" and
account deletion end the refresh tokens; `users.sessions_valid_after` also refuses access tokens issued
before a reset or a sign-out everywhere.

Because the repos ship independently, a field or filter the UI wants may simply not exist yet —
check the backend before assuming, and land the backend PR first.

---

## CLAUDE.md rule rationale

`CLAUDE.md` states each mandatory coding standard in a few lines. This section keeps the full
text of every rule — the incidents that produced it and the reasoning a reader needs before
changing the code it guards. Headings match the rule numbers that `CLAUDE.md`, `scripts/`,
agent prompts and `docs/regressions.md` cite, so keep them stable.

### Rule 1

**One declaration per file** — one EXPORTED class, interface, type alias, or component per
`.ts`/`.tsx` file. The rule is about what a file publishes, so three things are exempt:
barrel `index.ts` files, a component's `Props` interface, and any **non-exported** type.

A parameter shape only its own class or hook ever names is a private detail of that
declaration. Giving it a file of its own (`use-x-args.ts`, `x-store-deps.ts`,
`x-input.ts`) spread one unit of meaning across two or three files and made nothing
easier to find — you still had to open the consumer to learn what it was for. Declare it
unexported, directly above its consumer. Export it the moment a second file needs it, and
it earns its own file again.
A factory does NOT get an alias for its own return type — `BoundStore<AuthStore>`
says what the handle is without a name to look up, so a store module exports exactly one
thing: its factory.

**A store's contract is not its state.** Three names, three jobs:

| Name | File | What it is |
|---|---|---|
| `RecipeListStore` | `recipe-list-store-contract.ts` | The contract: `state` plus the actions (`load`, `loadMore`, `remove`) |
| `RecipeListState` | `recipe-list-state.ts` | The union of every state the list can be in |
| `RecipeListIdle`, `RecipeListLoading`, `RecipeListLoaded`, `RecipeListError` | `states/*.ts` | One named state each; the store sets exactly one at a time |

Every backend-paged list shares `ListIdle`, `ListLoading`, `ListLoaded<T>` and `ListError`
(`application/store/paging/states/`). A function that needs a loaded list takes
`RecipeListLoaded`, not "the union, hoping `status` is `loaded`".

### Rule 2

**Class vs. function** — classes for use cases, repositories, HTTP clients, storage, domain entities.
Pure stateless data transformers (mappers, formatters) are plain exported functions.

### Rule 3

**Comments live at the head of the thing they describe** — a class, hook, component or module
gets ONE doc block; the body gets as close to none as the code allows.

The head block carries the reasoning, under `@remarks` bullets with a bolded label so a
reader can find the one that concerns them:

```ts
/**
 * Orchestrates the recipe-list screen.
 *
 * @remarks
 * - **Pull-to-refresh** — `isPullRefreshing` tracks only a user-initiated pull. Setting
 *   `RefreshControl.refreshing` programmatically calls `beginRefreshing` on iOS, which
 *   animates the list down and back — a visible jump on a filter tap.
 * - **Stale answers** — rows are handed over only while they answer the query being asked.
 */
```

Inline `//` is for the line a reader would otherwise change and break, and then it is ONE
short line — never a paragraph, never a restatement of the code. A `use-recipe-list.ts` at
400 lines carrying 81 lines of interleaved commentary is not documented, it is obscured:
the reader cannot see the shape of the hook through the prose.

Trivial pass-throughs need nothing. If the signature says it, do not say it again.

### Rule 4

**Files must stay focused** — ~80 lines for entities, ~120 for use cases / mappers. Complex screens
are split into sub-components in the same feature folder. No nested classes, no deep nesting (> 2 levels).

### Rule 5

**No magic values** — hex codes, pixel numbers, and string keys are forbidden outside constants files:
- Named literals (`''`, `0`, `,`, shared regexes, locale codes) → `shared-kernel`
- **Any design measurement** (spacing, radii, font/icon/control/media sizes, opacity, tracking,
  z-order, border widths, aspect ratios) → `@presentation/base/theme` — one module per purpose,
  see `architecture.md` §5a
- Cross-cutting UI values that are NOT measurements (animation driver ranges, route paths)
  → `@presentation/base/constants`
- A value only one page reads → that page's `model/`; only one shared widget reads → a sibling
  file next to the widget. **The test is reuse, not type** — a number is not "a constant"
  because it is a number.
- API endpoints / limits → `src/infrastructure/constants/api.ts`
- Storage keys → `src/infrastructure/constants/storage.ts`
- Colours → `src/presentation/base/theme/colors/palette/themes.ts`

**A vocabulary is defined once and referenced everywhere else.** A word the app
discriminates on — a store status, an error code, a platform, a role, a notification
kind — gets ONE const-object definition and every other site points at it, including
the discriminated union that consumes it (`| { status: typeof StoreStatus.Loaded }`).
The test is whether the string appears twice: `'idle'` in eleven stores and
`Platform.OS === 'web'` in 33 files were each individually correct and could only ever
drift. Where the library already publishes the vocabulary (expo's `PermissionStatus`),
use theirs rather than re-spelling it. Sentences that populate `Failure.message` live in
`DiagnosticMessage` (`@core/failure`) — they are diagnostics, never user copy, but that
is not a licence to type them at the throw site. Narrowing questions about values the
app did not create go through `shared-kernel` rather than a hand-written
`typeof` — the `x !== null` half of `typeof x === 'object'` is the half a reader skims,
and `typeof null` is `'object'`. **Enforced mechanically** by `check:structure` (rule P).

**This applies to presentation too.** A screen's own vocabulary — which sheet is open,
which field has focus, which provider a button signs in with — is a const object in that
page's `model/`, not a literal compared against a `useState<string | null>`. That type
accepted any string, so a mistyped field name compiled and simply never highlighted
anything.

**`shared-kernel` is the default for structural literals.** New code writes
`Chars.empty` instead of `''` and `Numbers.zero` instead of a standalone `0`
(`useState(Chars.empty)`, `items.length === Numbers.zero`, `arr[Numbers.zero]`).
A regex used by more than one file goes in `Patterns` rather than being re-declared.
**Raw number sequences (`[0, 500, 300]`, gradient stops, animation ranges) are forbidden in
components** — name the whole array in a constants file, never half-substitute it. UI values go
in `@presentation/base/constants`, not core; values needed by infrastructure go in
`src/infrastructure/constants/` (presentation is unreachable from there).
Full rules and the type-widening rationale: `architecture.md` §5.

### Rule 6

**StyleSheet.create() for static styles** — inline style objects are forbidden for static values.
Dynamic portions may be inline; combine with `[styles.base, { color: dynamic }]`.

### Rule 6b

**Responsive sizing** (full rules: `architecture.md` §5a) — blocking rules:
- `minHeight`, never `height`, on any box that contains text. A pinned height is for *shapes*
  (circular buttons, avatars, media boxes) only.
- Never write an absolute `lineHeight`. RN scales `fontSize` by the OS font setting and does
  NOT scale `lineHeight`, so a fixed one clips at large accessibility sizes. Use
  `useTextLineHeight` (rendered text) or `lineHeightFor` (StyleSheet entries).
- Prefer `aspectRatio` over a pinned image height. **A max-height and a ratio cannot both
  hold** — past `maxHeight x ratio` the ratio is what breaks, which turned the home hero into a
  2.6:1 letterbox on a wide window. Cap the **width** (`maxWidth = maxHeight x ratio`) and let
  the ratio derive the height. Express the bound as a share of the viewport
  (`layoutSizes.heroViewportShare`), not a pixel count, whenever the box competes with the fold.
- **Divide by proportion; pin nothing.** A row declares its split in flex weights and its shape
  in ONE ratio; every height follows. Two siblings that each carry a size will disagree — a
  ratio-sized card beside `minHeight`-sized ones left the row ragged along the bottom.
- **Reading and browsing do not share a width cap.** A cap protects line length, so
  `recipeDetail`/forms stay narrow while grids cap far wider; sharing one froze the feed at three
  columns from 1200px to 4K. And the layout must apply the SAME cap the item maths assumes —
  three constants that disagreed shipped a feed with no gutter at all.
- Multi-line fields use `AutoGrowTextInput` (`base/widgets/inputs/`) — a bare `multiline`
  `TextInput` becomes a fixed-height `<textarea>` with a scrollbar on web.
- `maxFontSizeMultiplier` only where a shape genuinely cannot grow (digits in a badge); it
  overrides an accessibility setting, so making the box flexible always comes first.

### Rule 6b2

**Name the capability, not the platform.** The flag was `isWebShell` and answered two questions at
once — *is there room for the wide layout* and *is the browser chrome mounted* — and 38 files asked
it. An iPad answers yes to the first and no to the second, so the tablet shipped the phone layout
stretched across 13 inches. It was split into `isExpanded` (pure width: grids, columns, content caps,
centred dialogs) and the chrome flag, and at first the tablet kept its native chrome (bottom TabBar,
its own app bars).

**2026-12-02, the owner reversed that half:** on the Mac app and a wide iPad the phone's tab bar ran
across the whole window with five small icons a hand apart, far from the pointer and nothing like the
platform's own top or side navigation. The chrome flag became `hasTopNavigation` — width only, on
every platform — so any wide window gets the top header (navigation, search, sort, actions) and no
TabBar. The header pads the status bar itself (`useSafeAreaInsets`; zero in a browser). The old name
said "web", and a name that says a platform is the trap this rule is about, so it was renamed with the
change. **Ask each call site which one it means.**

Because the breakpoint is pure width, a Split View pane drops back to the phone layout on its
own — a device check would not have managed that. **A boolean whose name describes a PLATFORM
will be asked questions about SIZE, and it answers them wrong on the first device that is one
without the other.**

### Rule 6c

**No `removeClippedSubviews`** — the prop detaches and re-attaches child views
directly in the native hierarchy, outside React's reconciliation. The New
Architecture does not tolerate that: the app died with
`IllegalStateException: addViewAt: failed to insert view [332] into parent [338]`
thrown from `ReactClippingViewManager.addView` — the class that exists to
implement this prop. It was set on the recipe feed, which is not even the
screen that crashed: it is the screen UNDERNEATH. A share intent pushes the
import over `/recipes`, so when the stack transition to the draft editor
finished, the feed re-laid-out, recalculated its clipping, and handed Fabric a
child it had already parented elsewhere. Opening the same draft from My
Recipes never crashed, because a different list sits under that route.

`FlatList`'s own windowing — `windowSize`, `maxToRenderPerBatch`,
`initialNumToRender` — is the supported way to bound how many rows stay
mounted, and it was already tuned on the one list that carried this.
**Enforced mechanically** by `check:structure` (rule R).

### Rule 6d

**No folding views** — Android removes a plain `View` that draws nothing of its own from
the native tree ("flattening") and puts it back once a style needs it: opacity below 1, a
transform, a clip. When two neighbours change at once while a child is being removed, Fabric
inserts a view that still has its old parent: `addViewAt: cannot insert view … already has a
parent`. React Native then tears the whole surface down, with no JavaScript error. It
happened on the "reading your photo" checklist when the answer arrived before the checklist
finished. `collapsable={false}` keeps the view in the tree. The eslint rule
`recipely/no-folding-view` asks for it wherever the value can change; `Animated.View` and
`.web.tsx` files are exempt, because neither is flattened this way.

### Rule 7

**Component props interface** — every component's props typed as `ComponentNameProps`, exported,
placed above the component in the same file.

### Rule 8

**Hooks, stores and the React Compiler.** The app runs compiled by the React Compiler (`experiments.reactCompiler`
in `app.json`; Jest compiles app code too, through `babel.config.js`, so tests measure the shipped program).
Measured when it was switched on, with the Profiler tests: the assistant's 50 level ticks went from ~124 ms to
~9 ms on a phone layout and from ~82 ms to ~1 ms in the wide panel; a recipe-detail step tick from ~5 ms to ~1 ms.

What the compiler needs, and why each part of the rule exists:

- **Hooks are named `use…`.** The compiler recognises a hook by its name only (react.dev, Rules of Hooks). Stores
  were called as `recipeListStore((s) => …)`; compiled, that call was treated as a plain function, cached, and
  React reported a changed hook order. Stores are now vanilla (`createStore` from `zustand/vanilla` — Zustand's
  documented shape for dependency-injected stores, and it keeps React out of `application/`), read with
  `useStore(store, selector)`.
- **No manual memoization in new code.** React's guidance (React Compiler v1.0): rely on the compiler, keep
  `useMemo`/`useCallback` only as an escape hatch (e.g. a value an effect depends on). A hand-written
  `useCallback` with incomplete deps hidden by an `eslint-disable` stopped the compiler on the whole hook.
- **Rules of React are linted** (`react-hooks/refs`, `immutability`, `set-state-in-effect`, …): 224 findings were
  fixed before the switch. A ref is not read or written during render (`useEffectEvent` inside effects,
  `useLatestRef` for handlers and continuations); state that followed a prop through an effect is derived,
  tagged with the input it belongs to, or adjusted during render; outside sources go through
  `useSyncExternalStore`.
- **Constructs the compiler cannot compile are gated** by `scripts/assert-react-compiler.mjs`: a skipped function
  is otherwise silent. Twenty were found — `try … finally` and `try` without `catch` in hooks, `eslint-disable`
  comments, a prop default reading another prop. `'use no memo'` with a reason is the only allowed opt-out.
- **Reading mutable outside state during render is a bug under the compiler.** It caches the value with the
  component: `t()` kept a mounted screen in the old language after a switch (rule 11), `CalendarDate.today()`
  would keep yesterday as "Today" past midnight (`useToday` subscribes instead).
- **Getters return stored values.** The compiler tracks dependencies by property path; a getter that builds a
  new array on every read (`recipe.heroPhotos`) looked like a changed input on every render and re-drew the
  photo viewer on each like. Such getters are methods (`recipe.heroPhotos()`), which the compiler keys on the
  entity itself.


### Rule 9

**FlatList keyExtractor** — always stable, never the array index for mutable lists.


### Rule 10

**Accessibility** — every `Pressable` / `TouchableOpacity` must have `accessibilityRole` and
`accessibilityLabel` (when the visual label is not plain text).

### Rule 11

**i18n** — all user-visible strings from `src/presentation/i18n/`, every locale in sync. Components and hooks
read `useTranslations()`; text helpers take the catalogue as their first parameter. A language switch used to
reach mounted screens only because `AppThemeProvider` re-rendered every `useTheme` consumer on it; under the
React Compiler that was no longer enough (a label built from the global `t()` is cached on the component's other
inputs), and `useTranslations` makes the language an input like any other. The global `t()` remains for code
that runs at event time only; eslint's `no-restricted-imports` names the files allowed to import it, and
`use-translations.language-switch.test.tsx` holds a real screen to the behaviour.


### Rule 12

**Error handling** — `Result<T, Failure>` everywhere; no thrown exceptions in domain / application code.


### Rule 13

**Platform files** — `*.web.ts` / `*.ts` pairs use RN platform-extension resolution (e.g., `kv-store`).
Shared types between the pair live in one separate file — never declared twice.

### Rule 14

**File placement** — a module lives where its CONSUMERS put it: read by one page → that page's
folder; read by two or more pages → `base/`. The root layout is NOT a page — global shell chrome
it mounts (tab bar, toast host, web header, timers bar, splash) stays in `base/widgets/`.
Each routed page owns `src/presentation/app/<segment>/` with its route component in
`index.tsx` and parts in `body/` / `items/` / `sheets/` / `hooks/` / `model/` / `__tests__/` subfolders
(co-located files MUST sit in one of those folders — `check:structure` enforces it); shared widgets live
in a `src/presentation/base/widgets/<category>/` folder (never loose at the widgets root); a widget used by
only one page lives in that page's folder. Types extracted from a page file go to that page's `model/`;
in `base/*` they become a sibling file. New routes are always `app/<segment>/index.tsx` — a flat
`app/<segment>.tsx` will NOT register.

### Rule 14b

**Feature folders below presentation** — `domain/` / `application/` / `infrastructure/` feature
folders are grouped **by capability**, not left flat and not grouped by kind: `recipes/create/`,
`recipes/list/`, `recipes/taxonomy/` — never `recipes/use-cases/` or `recipes/stores/`. Each
capability folder holds its use case + state + store + deps + DTOs and its own `__tests__/`.
What the aggregate root owns (the entity, its repository interface, the main mapper) stays at
the feature root. Capability names match across layers. No per-capability barrel — imports stay
explicit deep paths. Split a feature folder once it passes ~a dozen files. See `architecture.md` §13a.

### Rule 14c

**Folders stay scannable — the 10 / 15 rule** — counting only the files DIRECTLY in a folder
(subfolders are the fix, not part of the count): **≤10 fine**, **11–15 soft limit** (the gate
prints a warning; find a grouping before adding another file), **>15 blocking** — split it.
`__tests__/` / `__fixtures__/` / `__mocks__/` are exempt: they mirror the code they cover.
The soft tier exists because some flat lists are forced by another rule (rule 1 puts one
`Failure` subclass per file), so whether a split helps is a human judgement, not a file count.
**Split by what files are FOR, never by what they ARE**: `tokens/sizing|typography|effects`, not
`tokens/objects|functions`; `model/taxonomy|validation|drafting`, not `model/types|helpers`.
Same principle as 14b — capability, not kind. See `architecture.md` §4a.

### Rule 15

**Imports** — always the `@layer/...` alias (`@presentation/...`, `@domain/...`, …). Relative `./`
imports are allowed only inside barrel `index.ts` files. Layer line: presentation → application/domain/core,
never infrastructure (exceptions: `src/infrastructure/constants/*`, `src/presentation/bootstrap/`, `*/di/` wiring).

### Rule 15b

**Keep the map fresh** — `PROJECT-MAP.md` is generated. After moving, adding or deleting
files, run `npm run map`; `check:structure` rule J blocks on a stale map. Never hand-edit it.

### Rule 16

**Structure gate** — `npm run check:structure` enforces rules 1, 6b (absolute `lineHeight`, bare
`multiline`), 8 (one hook per file), 14 (co-location + categorized widget roots), 14c (folder
file count), 15 (alias imports + the layer line), 15b (map freshness), 18 (`.tsx` over 300
lines), 21 (entity naming AND `*Interface` port naming), 22 (unguarded `console.*`),
23 (hand-rolled bottom sheets), 23b (`Modal` without `statusBarTranslucent`),
23c (background-audio capability), 25 (a routed screen with no analytics
name), 24 (rule AB: a screen that registers a screen line but no reading, so
`readScreen` has nothing to say about it; rule AC: an overlay pinned to the bottom edge
that takes typing but never reads the keyboard), 27 (rule AD: a library package that
imports from the app or names it), and the one-definition-per-vocabulary half of rule 5 (rule P) mechanically and must be green before any commit/PR. Its
`KNOWN_DEBT` list only shrinks; never add to it without user approval. **New rules land
here from rule 24** — a bug that a mechanical check could have caught should leave one
behind.

### Rule 17

**Ports over direct infrastructure** — presentation/application consume infrastructure capabilities
(storage, notifications, audio, …) ONLY through port interfaces resolved via DI, following the
repository-interface pattern (Evans 2003 p.55: infrastructure serves upper layers as SERVICES behind
interfaces). A new direct `@infrastructure` import is always blocking — never "temporarily" via
`KNOWN_DEBT`; that list only shrinks and its target is zero.

### Rule 18

**Smart-UI guard (screen size)** — a routed `index.tsx` is composition/orchestration only: target
≤ ~200 lines, zero business rules. Any `.tsx` over 300 lines is a blocking review finding (i18n
dictionaries exempt). A business rule discovered while editing UI moves down to application/domain
in the same PR — it never stays in the component (Evans 2003 p.57, Smart UI anti-pattern).

### Rule 19

**OOP & rich domain** — behavior lives with the data it belongs to: invariants and derivations are
entity / value-object methods (the `RecipeEntity.create()` pattern), not helper functions scattered in
stores or components. Encapsulation is mandatory: `private` constructor + static `create(): Result`,
`private readonly` fields, no public setters. Entities carry only identity-intrinsic state —
viewer-dependent flags belong in read models, not new entity props (Evans 2003 p.67). A primitive
that forms a "conceptual whole" and carries rules is promoted to a Value Object instead of being
re-validated in two places (Evans 2003 p.71).

### Rule 20

**Aggregate boundaries** — every domain entity is declared root-or-member in the Aggregates table in
`architecture.md`; a PR adding an entity must update that table. Cross-aggregate references are by
id only, never object references (Evans 2003 p.89-93).

### Rule 21

**Naming suffixes** — three conventions keep declarations self-describing:
- **Port interfaces** — a contract the domain declares and infrastructure implements is named
  `*Interface` and lives in a `*-interface.ts` file (`RecipeRepositoryInterface` in
  `recipe-repository-interface.ts`). The suffix goes at the END, spelled out: a leading `I`
  is Hungarian notation that reads as noise at the point of use, and `i-` sorted every port
  away from the thing it describes in a file listing. **Enforced mechanically** by
  `check:structure` (rule O).
- **Entity props** — the shape an entity is built from is `<Entity>EntityProps` in a
  `*-entity-props.ts` file (`RecipeEntityProps` in `recipe-entity-props.ts`). It is
  exported (tests and mappers construct entities), so rule 1 gives it its own file;
  `RecipeProps` next to `RecipeEntity` read as a different concept than it was.
- **Value objects** — a class wrapping a validated primitive extends `ValueObject`
  (`shared-kernel`), which supplies value equality and `value`. It keeps its bare
  name (`Email`, not `EmailValueObject`): the base class already says what it is, and
  the suffix would repeat it at every use. Private constructor + static
  `create(): Result`, same as an entity.
- **Entities** — a class extending `Entity` is named `*Entity` and lives in a `*-entity.ts` file
  (`RecipeEntity` in `recipe-entity.ts`). **Enforced mechanically** by `check:structure` (rule G).
  Value objects (`Email`), DTOs and `*Props` interfaces are NOT entities and take no `Entity` suffix.
- **Bare type aliases** — a `type` alias that names a bare concept (a union/scalar shape with no
  existing role word) ends with `Type`: `RecipeSortType`, `PhaseType`, `TabType`. This is **scoped, not
  blanket** — do NOT suffix aliases that already carry a role word (`*Store`, `*State`, `*Status`,
  `*Key`, `*Result`, `*Variant`, `*Callback`, …), names already ending in `Type` (`MediaType`), or core
  primitives (`Result`, `Failure`). Because "bare concept" needs judgment, this half is enforced by
  `code-reviewer`, not the structure gate. Mappers follow the `Mapper` / `RequestMapper` contracts
  (architecture.md §Infrastructure), never a base class.

### Rule 22

**No unguarded `console.*`** — every `console.log/warn/error/info/debug` under `src/` must sit behind
`if (__DEV__)` (or an `enableLogging` option that is wired to `__DEV__`, as the HTTP client does).
**Enforced mechanically** by `check:structure` (rule K). Two reasons, both real:
- In a dev build an unguarded `console.error` / `console.warn` raises a **LogBox panel over the running
  app**. A batch of leftover favorites tracing did exactly this and read as a production crash.
- In a **release** build the call still runs — it writes to logcat / Console.app instead of the screen —
  so whatever you passed it leaks. The removed calls were logging user ids and saved-recipe ids.

Errors reach the user through `Result<T, Failure>` and the `failureContent` lookups (rule 12), never
through a log line. If a log is genuinely diagnostic, guard it; if it was scaffolding for a bug you
already fixed, delete it. Production error reporting is `recordCrash` (Crashlytics), not `console`.

### Rule 23

**Sheets and dialogs come from `base/widgets/`** — a modal is presented with
`BottomSheet` (or the `ConfirmSheet` / `FeedbackDialog` built on the same idea), never
with a hand-rolled `Modal`. That component is the single place that knows the
presentation is per shell: **a bottom sheet on mobile, a centred dialog on the web
shell**. A panel glued to the bottom edge of a desktop window has nothing to reach for
it, and its grabber promises a drag gesture a mouse never performs — so **there are no
modal bottom sheets on web**, and no screen re-decides that for itself.
**Enforced mechanically** by `check:structure` (rule L), which flags a `Modal` outside
`base/widgets/sheets/` that slides up or carries a top-only corner radius.

### Rule 23b

**Every `Modal` sets `statusBarTranslucent`** — without it an Android window in
edge-to-edge mode re-lays-out around the status bar as the modal opens, and the screen
underneath visibly jumps. `edgeToEdgeEnabled` is on, so this is not optional.
**Enforced mechanically** by `check:structure` (rule M). If you are writing a raw
`Modal` at all, re-read rule 23 first — the shared widgets already set it.

### Rule 23c

**No background-audio capability** — the app has no feature that plays audible
content while backgrounded, so `UIBackgroundModes: audio` must never reach the shipped
`Info.plist`. App Review rejected two builds over this (guideline 2.5.4). Deleting the
key from `app.json`'s `ios.infoPlist` does NOT achieve it: **`expo-audio`'s config
plugin defaults `enableBackgroundPlayback` to `true`** and re-adds the key on every
prebuild, so the config diff looks right while the artifact is unchanged. `expo-video`
does the same when `supportsBackgroundPlayback` / `supportsPictureInPicture` is on.
A timer finishing while the app is backgrounded is served by a scheduled local
notification, which is what Apple expects — not by holding an audio session open.
**Enforced twice**: `check:structure` (rule N) on the plugin options, and a CI step
that asserts on the *generated* Info.plist after `expo prebuild`. Config is not the
artifact; check the artifact.

### Rule 23c2

**HTTP verbs are methods, not strings** — call `http.get/post/put/patch/delete`;
`method: 'POST'` inside a config object made the verb a literal thirty-odd times over,
where a typo compiled and a wrong verb reached the backend. `request(config)` survives
for the rare call needing a full Axios config, and `RequestConfig` deliberately exposes
only `params` and `timeout` — a repository has no business swapping the adapter.

### Rule 23d

**A repository issues requests; it does not build them** — query parameters and
request bodies are named DTOs produced by a `RequestMapper`, never assembled inline
with a stack of `if`s. And **paging is a parameter, never a literal**: `page: 1`
written into a repository method meant the recipe feed fetched the first page for its
entire life and no type ever objected. A list endpoint takes the page from its caller,
returns the backend's envelope (`total` / `page` / `hasMore`), and its mapper is
covered by a test that asserts a requested page reaches the query — the test that was
missing when this shipped.

**One page shape.** `Page<T>` (`@domain/common/page`) is the only domain page,
`PageDto<T>` (`@infrastructure/network/paging/page-dto`) the only wire envelope, and
`toPage(dto, mapItem)` the only conversion — it derives `hasMore` from
`page * pageSize < total` and skips an unreadable row (a list that must fail whole maps
its items strictly first, then passes them through `toPage` with `ok`). Every list once
had its own envelope (`RecipePage`, `CreatorPage`, `CommentPage`, `PagedDrafts` and their
DTO twins) and they drifted — half carried `hasMore`, half made each caller recompute
it. Page sizes are named constants in `infrastructure/constants/api/api-paging.ts`.
**Every list screen pages on scroll** (`FlatList onEndReached`) through its store's
paging — `PagedList<T>` + `PagedListLoader` (`application/store/paging/`) where
the list fits it — never by loading one big page. **Enforced mechanically** by
`check:structure` rule AK, judged by the body rather than the name (half the old
envelopes were `*ListDto` / `*Response`): an exported interface or type whose own body
names `total` and `pageSize` or `hasMore`, other than the generic two, fails the gate.

### Rule 23e

**An ad needs a screen with something on it** — a placement may only sit on
a screen showing content the user came to read. In this app that is the recipe
feed, and nothing else. Wait screens (the generate checklist, the import
queue), forms, auth and settings screens carry no publisher content, and an ad
on one is a policy violation rather than inventory — AdSense served notice on
recipely.net for exactly this. **The web shell never loads an ad script**:
`+html.tsx` wraps every route, so a loader there runs on `/login`,
`/settings` and `/verify-code` too, and since the site declares no unit of
its own, every ad it served was an Auto Ad on one of those pages. A web ad
is added to the page that earned it — the site now declares ONE AdSense
display unit and the feed is where it sits, with the loader fetched by
`mountAdsenseUnit` alongside the `<ins>` it serves so the script cannot
reach a page that has no ad on it. **Enforced mechanically** by
`check:structure` (rule T), whose placement allowlist is a one-line diff
someone has to justify.

### Rule 23f

**Every route is publisher content or is hidden from crawlers** — rule 23e
governs where an ad SITS; this governs what Google can reach, and the notice
is judged per site. The origin used to end its hosting config in a catch-all
rewrite, so every url on it — `/asdfqwer`, `/wp-admin`, `/login.php` —
answered **200** with the empty app shell: an unbounded supply of screens
with no content, which is the notice's own wording. So a route is in exactly
one of two states: listed in `public/sitemap.xml` (content), or `Disallow`ed
in `public/robots.txt` (a form, a wizard, an account page). Neither, or
both, fails the gate. A `[param]` route is content when its parent is listed
AND `firebase.json` rewrites it — a dynamic route with no rewrite answers
404 to a real visitor, the same mistake pointing the other way. Unknown
paths reach Firebase's `404.html`, which `emit-hosting-404.mjs` copies from
the app's own `+not-found` export. **Enforced mechanically** by
`assert-crawlable-surface.mjs`, in the `check:structure` chain.

### Rule 24

**A bug fix ships the test that would have caught it** — this is how the repo gets
harder to break instead of merely getting patched. Three steps, in order:

1. **Write the regression test.** It must fail against the unfixed code — a test that
   passes either way documents nothing. Name it after the SYMPTOM the user saw
   ("an ingredient row split 'yumurta' across the badge and the name"), not the
   mechanism, and say in a comment what was wrong. The next reader is someone deciding
   whether they may change that line.
2. **Ask whether a gate could have caught it.** Prefer, in this order: a
   `check:structure` rule (mechanical, catches it in every future file — the exit
   dialog's missing `statusBarTranslucent` is exactly this), a coding standard here, a
   type that makes the state unrepresentable. Not everything qualifies; a race
   condition does not become a lint rule.
3. **Record the CLASS, not the incident**, in [`docs/regressions.md`](regressions.md)
   — one line: symptom, root cause, what now prevents a recurrence. Git history already
   holds the incident; that file holds the lesson, and it stays short enough to read in
   one sitting.

Proportionality applies: a typo or a copy tweak needs none of this. A wrong behaviour a
user reported needs at least step 1. The goal is that the four gates — lint, `tsc`,
`jest`, `check:structure` — find the next one of these BEFORE anyone takes a build.

### Rule 25

**Every routed screen reports its own name to analytics** — a new
`app/<segment>/index.tsx` adds a row to `SCREEN_BY_PATH` in
`presentation/bootstrap/use-screen-tracking.ts`, named after the route's exported
component (`RecipeListScreen`), with the name itself in
`infrastructure/constants/analytics/analytics-screen.ts`. Skip it and the screen does
not go unnamed — it goes under the name the PLATFORM invents, which is one
`MainActivity` for all of Android and one shared `<title>` for the whole web export, so
it silently merges with every other unmapped screen. A screen name is a join key like
an event name: rename one only on purpose. Routes that render nothing but a `Redirect`
are excluded — a view logged for them counts an impression nobody had. The
two halves of the wrapper (`analytics-service.ts` / `.web.ts`) bind to
`AnalyticsServiceInterface`, because nothing else type-checks a platform pair
against itself: dropping a method from the web half compiled, linted and
passed every suite while the web build silently stopped reporting.
**Enforced mechanically** by `check:structure` (rule AA), which also holds
`firebase.json`'s automatic-screen-reporting switch off — with it on, Android
reports its one Activity alongside the real names.

### Rule 26

**Every file in the repo is written in English** — docs, plan boards, progress
notes, comments, doc blocks, test names, commit messages. The conversation
happens in Turkish and that is fine; the repository does not follow it. The
only Turkish in the tree is DATA, never prose: user-facing copy under
`src/presentation/i18n/locales/`, store metadata under `fastlane/metadata/tr/`,
and test fixtures whose purpose IS the non-ASCII behaviour — the envelope
parity vector exists precisely to fail a UTF-16 implementation, so replacing
its Turkish with ASCII would delete the test. The line is what the text is FOR:
a sentence explaining something is prose; a sentence being encoded is data.

This is not a style preference. `CLAUDE.md`, `architecture.md` and every
identifier in `src/` are English, so a Turkish document about them cannot be
grepped alongside the thing it describes — `docs/os-assistants-plan.md` spent
four phases describing `check:structure` rules that no search for "rule W"
would ever have turned up from it. A file that half the future readers of this
repo cannot read is a file that gets re-derived instead of read.

**A quotation is a citation, not prose.** An English sentence that quotes what
the user said (`"konuşurken beni dinlemiyor"`), the word the assistant hears
(`"beğen"`), or the copy a screen shows is doing its job — the evidence IS the
string, and paraphrasing it as "the Turkish word for like" would make the
comment worse. Do not "translate" those; a grep for Turkish characters finds
them and they are not what this rule is about.

**When editing a file that is still Turkish, convert the part you touch
rather than matching its language.** Remaining debt: the Turkish rows in
[`docs/regressions.md`](regressions.md).

### Rule 27

**The assistant library is a separate repository** —
[Recipely-Team/live-assistant](https://github.com/Recipely-Team/live-assistant),
published to npm as `@live-assistant/*`. This app is one of its consumers and
installs it like any other dependency: `core`, `gemini` and `audio`, because
it draws its own assistant UI and takes neither the widget nor the React
bindings.

**A change the library needs is a PR to that repository and a release**, the
same as the backend — the two repos ship independently, so never assume a
library export exists because the app wants it. Its own gates (lint,
typecheck, build, the suite, and a gate that packs every package and requires
what it packed) run there.

What belongs on each side is the line that made the split worth doing: the
library knows nothing of any app that installs it, and Recipely's specifics —
the backend's single `runAction` tool with an `action` word, its failure copy,
its token route — live in the app's ADAPTER under
`src/application/assistant/`, which is exactly the file every other
integrator writes. The first extraction shipped `runAction` inside the Gemini
adapter as if every consumer declared the same tool; a library that only fits
its first user is not a library.

`check:structure` rule AD stays, holding the same contract for any
`packages/` directory that reappears here: no `@layer/*` import, no relative
path out of its own folder, no file naming Recipely. It is inert while there
is none, which is the intended state.

### Rule 28

**Design happens in Claude Design first, and is checked back against it after** —
the prototype is the visual source of truth, not a document about it.

**The prototype:** [Recipely Prototype](https://claude.ai/artifact/QdaiBE4vRNGxzLEpRk8HCk).
It carries the real screens (Onboarding, Login, Register, Reset, Recipes,
Detail, My Recipes, Create (AI + Manual), Profile, Notifs, Settings, IG paste
link, IG importing, Alarm, Search), and its TWEAKS panel switches platform
(Auto / Mobil / Web), mode (System / Light / Dark), language (English /
Türkçe) and the four theme palettes — so a design is reviewed in every
combination it will actually ship in, before a line of it is written.

Three steps, in this order, for anything with a visual surface — a new
screen, a new widget, a badge, a state nobody has drawn yet:

1. **Draw it in the prototype.** Not a description of it, not a token table:
   the thing itself, on the screen it belongs to, in the prototype.
2. **Then write it down.** `src/presentation/design-spec.md` records the
   tokens, the contrast measurements and the reasoning, so an implementer
   does not have to re-derive them from pixels. The spec explains the
   prototype; it does not replace it.
3. **Then build, and go back and compare.** Open the same screen in the
   prototype beside the built one and check them against each other. "Tests
   pass" is not the same claim as "it looks like the design."

**A written spec is not a design.** The provenance badge was specced into
`design-spec.md` and implemented from there without the prototype ever being
opened — a token table dressed up as a design decision. It may even have been
a good badge; it was not the designed one, and nobody could tell by looking at
the repo. If the prototype link is dead or missing, that is a reason to STOP
and ask for it, not a reason to substitute something else and call it the
design.

This is the mechanical half of a standing instruction that predates it —
*"designdan tasarımı al, kafana göre saçma tasarım yapma."* Inventing
measurements at the call site is the same fault whether it happens in a
component or in a markdown file.

### Rule 29

**Performance is guarded by machines, not by memory.** Each way the app has
been slow is a check that fails, so the same slowness cannot come back quietly.

The incidents behind it, measured with the React Profiler before the React
Compiler and the selector work: one level tick in the voice assistant
re-rendered the whole panel (124 ms on a phone; now 9 ms), a save on the feed
re-rendered every card (4 ms; now 2 ms), and 11 of the 17 lists kept
FlatList's default of twenty-one screens of rows mounted even though rule 6c
already said not to. Nothing checked rule 6c, so it was not followed.

What is checked:

| Check | Catches | Where |
|---|---|---|
| React Compiler on, Rules of React clean | components that re-render because nothing memoized them | `assert-react-compiler.mjs`, eslint `react-hooks/*` (rule 8) |
| **AZ** — a `useStore` selector returns a stored value | a selector that builds an array, object, Set or Map, which re-renders on every store change and can loop | `check:structure` |
| **AY** — every list sets `windowSize`, `initialNumToRender`, `maxToRenderPerBatch` from `ListConstants` | lists that mount screens of rows nobody sees | `check:structure` (with rule R) |
| **BA** — `useNativeDriver: false` carries `// JS driver: <why>` | animations moved onto the JS thread without a reason | `check:structure` |
| Render-count tests | a hot interaction that starts re-rendering more than it did | `*-renders.test.tsx` beside the screen: assistant level, recipe-detail interactions, feed save, notification mark-read |
| Web bundle budget | JavaScript that grew without anyone deciding it should | `assert-bundle-size.mjs` in `npm run build:web` |

How to work with it:

- **A performance fix ships a render-count test**, under rule 24, named after
  the symptom ("a save re-renders the one bookmark, not the feed"), using the
  Profiler `onRender` counter the existing `*-renders.test.tsx` files use.
- **Derive in render, not in the selector.** Select `s.items`, then
  `items.filter(…)` in the component: the compiler memoizes it.
- **Raising the bundle budget is a decision**, made in the PR that needs it,
  with the reason in the description, like a coverage minimum.
- **Measure before and after** with the React Profiler when a change touches
  a list, a store selector or an animation, and put the numbers in the PR.

### Rule 31

Layout follows the reading direction. Arabic was translated for months but shown as "coming soon",
because the app could only be laid out from the left. The five waiting languages opened on 2026-12-30.

- **The app's language decides, not the device's.** The root `LayoutDirection` sets the direction from
  `useIsRightToLeft()`, so switching language mirrors the app at once; `I18nManager.forceRTL` needs a restart
  and follows the device. On the web the document carries `dir` and `lang` too, because dialogs open outside the root.
- **Text sits on the reading side.** Browsers place a line by its first letter, so `ReadableText` pins a Latin
  recipe name to the right of an Arabic card, and a line holding Arabic letters reads from the right.
- **Letters that join are never spaced** (Arabic, Hindi): `ReadableText` drops `letterSpacing` for them.
- **Some things never mirror**: a paged photo strip, a chart's time axis, the games.
