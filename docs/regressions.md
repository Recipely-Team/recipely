# Regressions — what broke, and what stops it next time

This file is the lesson, not the incident. Git history already records every bug and
its fix; what it does not record is the *class* of mistake, or which guard now catches
it. That is what belongs here, one row at a time.

Written per [CLAUDE.md rule 24](../CLAUDE.md). The discipline is:

1. a regression test that **fails against the unfixed code**,
2. a mechanical guard if one is possible — a `check:structure` rule beats a written
   standard, and a type that makes the state unrepresentable beats both,
3. a row here naming the class.

The point is that the four gates — `npm run lint`, `npx tsc --noEmit`, `npx jest`,
`npm run check:structure` — catch the next one of these before anyone takes a build.
A bug that only a device can find is a bug we pay for twice.

Keep this file short. If a row stops teaching anything, delete it.

---

## Data sources

**A search that only looked at what the phone had already loaded.**
The diary's Add food sheet (and the assistant's `logFood` / `searchFood`) filtered the
recipe stores already in memory — my recipes, saved, the loaded feed — so a recipe the
user created a minute ago, or one beyond the feed's first page, could not be found.
*Guard:* the sheet and the assistant search the server (`GET /diary/foods/search`
through `foodSearchStore` / `SearchFoodsUseCase`); the client-side matchers were
deleted, so there is nothing local left to filter. Covered in
`add-food-pick-step.test.tsx` and `use-assistant-diary-actions.test.tsx`.

*The class:* **a list that answers "what exists" must come from the source of truth,
paged — never from a snapshot another screen happened to load.**

**A DTO and its test fixture written from the client's types instead of the wire.**
`RecentFoodProductDto.perUnit` was typed `{ calories, … }` like the entry DTOs, and the
repository test built its fixture from that same type — so the test agreed with the bug.
The server sends `{ kcal, … }`; every recent product row failed mapping and was skipped.
*Guard:* `foods-wire-contract.test.ts` parses JSON text copied from the wire contract
(`infrastructure/diary/foods/__fixtures__/foods-wire-samples.ts`) through the
repository, so a DTO that disagrees with the server drops a row the test counts.

*The class:* **a fixture typed by the DTO it tests can only confirm the DTO.** Fixtures
for a wire shape are the contract's JSON, parsed as `unknown`.

**A new route without a root-stack declaration got the stack's default header.**
The Instagram automations pages shipped without `<Stack.Screen … headerShown: false>`, so
an Android build showed the raw route name ("automations/edit/index") in a bar above the
page's own header. No test renders the navigator, so nothing failed.
*Guard:* `check:structure` rule AL — every `app/**/index.tsx` page must be declared by the
`_layout.tsx` that owns it, and the declaration must hide the header (`headerShown: false`
or `TAB_SCREEN_OPTIONS`).

*The class:* **a default the framework draws when you say nothing.** Make the "say
something" a gate, not a habit.

**A media cell that only drew its image was invisible without one.**
The rule editor's post picker came up empty on a device: images arrived with a null
`thumbnailUrl`. The tile drew nothing but `RecipeImage`, and with no URI `RecipeImage`
renders `RecipePlaceholder` *without* the `absoluteFill` style the tile passed for the
image — so the placeholder had no size inside the `aspectRatio` tile and the cell was
blank (reopening showed only the one Reel that had a cover). The mapper also dropped a
post of an unknown media type.
*Guard:* the tile paints its own background and a media-type glyph and only renders
`RecipeImage` when there is a cover; the mapper keeps every post with an id. Covered in
`post-step.test.tsx` and `instagram-repository.test.ts`.

*The class:* **a cell whose only content is optional data.** Every cell draws a visible
frame of its own; the data decorates it.

---

## Async UI

**A response arriving out of order overwrote a newer one.**
Search-as-you-type keeps several requests in flight and the network is free to answer
them in any order, so the *last-arriving* answer won: a slow request for `kek` landing
after a fast one for `kekli` left the list showing results for a query the user had
already typed past.
*Guard:* `configureRecipeListStore.load` stamps each call with a sequence number and
only the newest may write. Covered in `recipe-list-store.test.ts` with a deferred
promise per request. **Any store that loads from a user-driven, debounced input needs
this** — the pattern is not specific to search.
The same shape without a debounce: Edit Profile's focus refresh of the creator claim
could read the claim before a send changed it and answer after, putting the old claim
back — on screen, and on disk, since the repository saved the session before the store
decided to drop the answer, so a cold start restored it. *Guard:* on screen,
`configureAuthStore` drops a refresh when a request / remove was in flight as it
started or started while it ran ("a focus refresh that started before a request…" and
"…started while a request was in flight…", `auth-store.test.ts`); on disk,
`CreatorClaimRepository.refreshCreatorClaim` writes only if the stored claim is still the one
it read before the GET ("a cold start after the race restores the request's claim",
`auth-repository.creator.test.ts`). **Dropping an answer in the store does not undo a
write the layer below already made.**
The same shape with the wrong key: the creator page's follow answer was matched to the
page by user id, so after `clear()` and a reopen of the same creator an old refusal
rolled back a new tap. *Guard:* `configureCreatorProfileStore` matches it to a counter
bumped whenever the page is replaced, not by a same-user re-read ("a refused follow
from before clear() does not undo a new tap on the same creator reopened",
`creator-profile-store.test.ts`). **Key a stale-answer guard on the thing that
changed, not on a value that can come back.**

**Rows were rendered as an answer to whatever question happened to be current.**
Search is a backend filter, so on the first keystroke the store still held the
unfiltered feed — and the search surface listed the whole catalogue as the match for
one letter. The state knew the rows but not what they answered.
*Guard:* the loaded state carries `query`, the search its rows answer, and the screen
hands rows over only while that matches what is typed. **A cache entry should carry the
question it answers**, not just the answer.

**A one-frame gap claimed to be idle.**
The debounce settles during render while the request is only marked in flight by the
effect that follows — one frame with no rows and nothing claiming to load, which is
long enough to flash "no results" at the start of every search.
*Guard:* the loading flag is derived from "do the rows answer the current query", not
from the debounce window. Derive loading state from **data identity, not from timers**.

**A pending debounce resurrected deleted data.**
"Leave without saving" sent the delete while the autosave timer armed by the user's
last keystroke was still pending; it fired afterwards and upserted the draft back into
the list it had just been removed from.
*Guard:* `useDraftAutosave` returns a `cancel()` the discard calls first, as a ref flip
rather than a state change — the delete goes out on the next line, before any
re-render. **A debounced writer needs a way to be called off**, not just to be unmounted.

**The site rendered a blank browser tab, with the right title in the same `<head>`.**
`+html.tsx` writes a correct `<title>`, and the shipped HTML carried TWO: Expo Router
mounts react-helmet-async at the root and it emits its own, seeded EMPTY, before
anything the shell writes. A browser reads the first, so `document.title` was `""` on a
page with 23 images and a full feed under it — which is what a "low value content"
judgement is made of.
*Guard:* `scripts/assert-page-titles.mjs`, run from `build:web` — every exported page
has exactly one `<title>` and it is non-empty. **Both halves were individually correct
and only their ORDER in the output was wrong**, which is why no rule over the source
could have seen it: config is not the artifact, the same lesson rule N learned about
`Info.plist`. The first thing the guard did was find one more page.
*Dead end worth recording:* setting `title` in the navigator's `screenOptions` or via
`navigation.setOptions` does nothing here at all — Expo Router constructs its
`NavigationContainer` with `documentTitle: { enabled: false }`, precisely because
`expo-router/head` is the supported route. A fix that looks obviously right can be
disconnected from the thing it claims to fix; the export is what settles it.

**Find-or-create decided "missing" from a partial paged list.**
"Save it to Tacos" searched only the Save to sheet's loaded first page (20 collections); with Tacos
further down it created a second Tacos and the server answered "taken". A first fix that paged the
sheet's own list still created when the user's scroll was already loading the next page, or when the
sheet moved to another recipe mid-search.
*Guard:* `fileByName` reads later pages through the use case, never the sheet's list, creates only
after the last page, and answers `CancelledFailure` when the session or recipe changed.
`save-to-store-file-by-name.test.ts` ("a name past the first page"). **Any "find it, else make it"
over a paged list must read to the end — or ask the server by name — before creating.**

**A derived store did not follow a removal in its source store.**
Unsaving a recipe from its own page left the Collections strip's counts and covers stale until My
Recipes was focused again, although the server takes an unsaved recipe out of every collection.
Watching `savedIds` for missing ids was wrong too: a focus reload rebuilds them from page one.
*Guard:* `savedRecipesStore.unsaves` counts only real unsaves; `registerCollections` refreshes the strip
and an open collection page when it changes. `register-collections.test.ts`. **Follow an explicit
event from the source store, not a diff of a set that reloads.**

## Native / platform

**The phones ran the web microphone.** On Android (and iOS) the assistant said "Recipely
needs the microphone to hear you" with access already granted, never showed a permission
prompt, and played nothing. `@live-assistant/audio` maps its microphone and player to the
`.web.js` builds through package.json `browser`, and Metro reads `browser` on native too, so
`getUserMedia` — absent on a phone — failed and was reported as a denied microphone. An
earlier fix that added "Open settings" treated the symptom.
*Guard:* `metro.config.js` resolves that package without `browser` on native;
`scripts/assert-native-audio.mjs` (in `check:structure`) fails if a phone would resolve it
through `browser` or the web stops doing so. *The class:* **a package's `browser` field is a
web choice; check what the NATIVE bundle actually contains, not what the test runner loads.**

**A composer under the navigation bar.** The assistant's typing sheet sat at the bottom edge
with no room for Android's 3-button bar, which takes every touch: the box could not be
tapped and the keyboard never opened. *Guard:* `assistantSheetGeometry` takes the bottom
inset (`assistant-sheet-geometry.test.ts`); "Ask by typing" focuses the box.

**A `Modal` without `statusBarTranslucent` shifted the screen underneath.**
`edgeToEdgeEnabled` is on, so Android re-lays-out the window around the status bar as
the modal opens. Reported as "the layout jumps when I leave a draft". The dialog faded
rather than slid, so the existing sheet check (rule L) never looked at it.
*Guard:* `check:structure` rule **M** — every `<Modal>` under `src/` must set it. Adding
the rule immediately found two more files. See also [CLAUDE.md §23b](../CLAUDE.md).

**The navigator painted its scenes in a colour the app never uses.**
`ThemeProvider` was handed the stock `DarkTheme`, whose background is `rgb(1,1,1)`,
while every dark theme the app ships is a deep colour. The screens slide across that
container during a push, so the gap between them flashed black.
*Guard:* `navigationTheme()` derives the navigation theme from the active palette, plus
an explicit `contentStyle`. Covered in `navigation-theme.test.ts`. **A third-party
component with its own theme is a second source of truth** — adapt it, don't accept it.

**`replace` only replaces the top of the stack.**
Continuing without an account went `/onboarding` → push `/login` → replace `/recipes`
and left `[onboarding, recipes]`, so one back gesture returned a guest to the screen
they had just declined.
*Guard:* `enterApp()` pops to the root before replacing. **"Land here" and "replace this
screen" are different intentions**; only one of them is `router.replace`.

**Every tab route on the web threw React error #418 (hydration mismatch).**
An `@expo/vector-icons` glyph renders an empty `<Text />` until its font is registered,
and nothing registered the icon fonts before render. The static export therefore drew
every icon empty; in the browser the root TabBar (outside the lazily loaded screen)
mounted first, injected the `@font-face`, and the screen's own icons then hydrated as
real glyphs — on /recipes, /my-recipes, /settings and /diary, the routes with a TabBar.
**Anything whose first render reads global, mutable state** (a font registry, storage,
the viewport) differs between the prerender and the browser unless it is fixed up front.
*Guard:* `useIconFonts()` at the top of the root layout registers every family, so the
prerender draws the glyphs and ships the `@font-face` in `<head>`;
`use-icon-fonts.test.tsx` fails on an imported icon family it does not register, and
`scripts/assert-icon-fonts.mjs` (in `build:web`) fails on an app page without them.

**Every Android build failed on a Kotlin module while every gate was green.**
`@Volatile` was stacked twice on one field of the window-posture module; kotlinc rejects
a repeated non-repeatable annotation, but lint, tsc, jest and `check:structure` never
compile native code, so nothing ran it until a device build. **Native code under
`modules/` has no gate unless one is written for it.**
*Guard:* `check:structure` rule **AP** — no annotation applied twice to one Kotlin
declaration under `modules/`; the fix was proven with a local prebuild + `assembleDebug`.

**A back button that did nothing after a reload on the web.** Forgot-password called
`router.back()` unconditionally; a direct visit has no history. *Guard:* `canGoBack()` or
`replace(RoutePaths.login)` — "goes to login when there is no history to go back to"
(`forgot-password-screen.test.tsx`). **Every back on a routable page needs a fallback.**

**Swipe paging ignored right-to-left.** `useHorizontalSwipe` hard-coded "left is
forward", so Arabic paged cook-mode steps and the diary week against the mirrored UI.
*Guard:* `swipePageDirection(dx, I18nManager.isRTL)` (`swipe-page-direction.test.ts`).

**State shown by colour only, and a back button announced as the title.** The
notification All / Unread pills had no `accessibilityState.selected`; the header's back
button was labelled with the screen title. *Guard:* `notifications-a11y.test.tsx`.

**A text box pinned to a fixed `height`.** The auth hero (forgot / reset password) held
its title and subtitle in a `height`-pinned box over a gradient of the same height; at a
large font scale the subtitle spilled into the card. *Guard:* `minHeight`, with the
gradient wrapping the hero so it grows too — "lets the hero … grow with its text"
(`auth-hero-layout.test.tsx`); rule 6b.

**Copy memoised without the locale.** The shopping list's section labels were baked into
a `useMemo` keyed on the items only, so a language switch left them stale. *Guard:* the
labels are memo dependencies and the hook subscribes with `useLocale()` — "renames the
sections when the language changes" (`shopping-list-screen.test.tsx`). **A memo that
reads `t()` depends on the strings it reads.**

## Parsing and display

**A greedy quantifier ate half a word.**
The ingredient unit pattern was `[letters]{1,6}` with nothing anchoring it to a word
end, so `3 yumurta` parsed as the amount `3 yumurt` and the ingredient `a`.
*Guard:* a `(?![letters])` lookahead, and 11 tests in `parse-ingredient.test.ts` where
there had been none. **A greedy quantifier over letters needs a boundary**, and any
pure function that splits user text deserves a table of cases.

**Bailing out on an odd input silently removed a feature.**
The same parser gave up when the unit pattern consumed the whole line, so short
ingredients — indistinguishable from a unit — lost their amount badge entirely while
longer-named rows beside them kept theirs. Nothing looked broken; it looked
inconsistent.
*Guard:* it falls back to the amount alone. **An early return is a product decision.**

**A "lenient" reader that threw on a missing field.**
`readCreatorClaim` / `readCreatorTag` promised that an unreadable creator object reads
as "none", but the TypeScript DTO type is only a claim about the wire: a `creator`
without `handle` reached `CreatorHandle.normalize(undefined)` and threw inside `toUser`
(sign-in) and `loadSession` (cold start). *Guard:* both readers check each field with
`isString` from `shared-kernel` before calling the domain; the malformed
cases in `creator-mappers.test.ts` and `session-creator-claim.test.ts`. **A DTO type
is not a check** — a reader that promises leniency narrows the shape itself.

**Cook mode and the assistants showed different amounts from the recipe page.**
The servings / units choice was page-local state on the detail page, so cook mode's
ingredient sheet (and its "Add to shopping list"), the cook-mode assistant and the
recipe-page assistant all used the raw lines — the recipe's own servings, and
`# For the sauce` as an ordinary row or spoken word. *Guard:* the choice lives in a
session-scoped `portionChoiceStore` (cleared on sign-out) read through
`usePortionScaling` by every surface; assistants read `spokenIngredientLines`. Covered
by "lists and reads the ingredients the recipe page shows …"
(`cook-mode-screen.test.tsx`) and "reads the ingredients at the servings the reader
chose …" (`use-recipe-detail-assistant.test.tsx`), both red without it. **What the
cook sees, hears and buys is one set of lines** — a second surface derives from the
same state, never from the entity again.

**A spoken "log it" with a blank name logged a food called nothing.** `parseLogFoodArg`
trimmed the model's `name` only after checking it was non-empty, so `"  "` passed the
check and came out as `""` — the caller's "no name, use the open recipe" fallback tests
for `null`. *Guard:* a blank name is `null` (`nameOf`), pinned by "ignores a blank or
non-text name and a non-text date" (`parse-log-food-arg.test.ts`). **Normalise, then
test for emptiness** — never the other way round.

## Integration

**A URL the server gave us is not a file we can upload.**
The Instagram importer started returning a cover it had already stored
(`https://…/uploads/imports/<uuid>.webp`), so the editor showed a picture — and
publishing would have tried to upload it as though it were a device photo,
asking `FormData` for a file that was never on the device. The create route
already took a plain `image` field for exactly this, so nothing needed to change
server-side.
*Guard:* `isHostedMedia` splits the gallery, and eight tests across
`build-recipe-input` and `build-create-recipe-form-data` pin which half travels
as a file and which as a field. **When a payload gains a second provenance,
the code that consumes it has to learn the difference** — the two look
identical in the UI and identical in the type.

## Backend

**Search only matched the alphabet the developer typed in.**
Turkish written without diacritics found nothing (`sut` missed `Süt`, `pogaca` missed
`Poğaça`), and a multi-word term was one `LIKE` of the whole phrase, so `kakaolu kek`
matched and `kek kakaolu` did not.
*Guard:* one `folded()` SQL fragment applied to **both** sides of the comparison, and
per-word matching. Verified against the dev database, not only against a mocked Prisma
— the unit tests could not have told a valid statement from an invalid one.

## Store submissions

**A capability declared in `Info.plist` with no feature behind it.**
`UIBackgroundModes: ["audio"]` was carried for timer alerts, which Apple names as an
invalid use in guideline 2.5.4. Rejected at review, not at build.

**And the fix that fixed nothing.** The key was deleted from `app.json`'s
`ios.infoPlist` — and the next build was rejected for the same thing. `expo-audio`'s
config plugin defaults `enableBackgroundPlayback` to **true** and re-adds the key on
every prebuild, so the diff read correctly, the review notes read correctly, and the
artifact never changed. Two review cycles were spent on a config file nobody had
compared against its own output.
*Guard:* `check:structure` rule N on the plugin options, plus a CI step asserting on the
**generated** Info.plist after `expo prebuild`. **Config is not the artifact.** When a
build tool transforms your input, the guard belongs on the output — anything else
verifies your intent rather than what ships. Also worth naming: a fix that cannot be
observed anywhere except in the diff has not been verified at all.

---

## One word, written down in three places

**Symptom:** none visible — which is the point. `Failure.code` was typed `string`,
and the same vocabulary was spelled out independently by the failure classes
(`readonly code = 'conflict'`), the response mapper (`case 'conflict':`) and the
presentation copy table (`CODE_TO_KEY`). A typo in any of the three compiled
cleanly and fell through to the generic "something went wrong" wording at
runtime. The same shape repeated for store statuses (`'idle'` in eleven stores),
platform checks (`Platform.OS === 'web'` 33 times) and failure messages typed
inline at the point they were thrown.

**Root cause:** a vocabulary with no single definition. Each site was individually
correct, so nothing ever failed; the copies could only drift, never disagree
loudly.

*Guard:* `check:structure` rule **P** rejects a status literal outside
`store-status.ts` and a `Failure` built from an inline sentence instead of
`DiagnosticMessage`. `CODE_TO_KEY` is a `Record<FailureCode, …>`, so a code
without copy is now a compile error. `every-failure-has-copy.test.ts` asserts
every code and every backend `messageKey` resolves to a non-empty title and body
**in both languages** — the compiler can see that a row exists, not that it has
words in it.

**The lesson is about what "correct" hides.** Duplicated knowledge does not
announce itself the way a bug does: there is no failing case to find, only a
future edit that will update two of the three copies. Type the vocabulary so the
compiler holds the copies together, and where it cannot reach — a translation
file, a generated artifact — put a test on the output rather than the intent.

---

## A list that stops at one page, twice

**Symptom:** a user with more than 20 drafts saw 20 and no sign the rest existed —
no spinner, no end-of-list, nothing to scroll toward. Identical in shape to the
recipe feed, which had shipped the same defect and been fixed one layer down.

**Root cause:** `page: 1` written as a literal in the store, and the `total` the
repository returned thrown away on arrival. The repository was already correct;
the caller simply never asked for anything else, and no type objected because
`page` is a number and 1 is a number.

*Guard:* `drafts-paging.test.ts` asserts the SECOND request carries page 2, that
the rows append rather than replace, that `hasMore` closes when the list is
complete, and that a failed append leaves the loaded rows on screen. Verified
against the unfixed store: four of the six go red.

**The lesson is that fixing an instance is not fixing the class.** The recipe
feed was fixed by moving paging into the repository's caller; nobody asked which
*other* lists had the same shape. When a defect is found, grep for its shape
before closing it — every list, every `page:`, every discarded envelope.

**A third time: the notifications feed.** The store asked for one page (the backend's
default 20) and had no `loadMore`; the repository took raw `limit` / `offset` and
returned no `Page<T>`. *Guard:* the feed is a `PagedList` driven by `PagedListLoader`,
the use case owns `PageSizes.notifications`, `toNotificationsQuery` turns the page into
`limit` / `offset`. Covered by "shows notifications past the first 20 when the user
scrolls to the end" (`notifications-store.test.ts`) and the paging cases in
`notification-repository.test.ts`.

**A delete that shifted the pages.** `PagedListLoader.removeItem` kept `page`, so the
next page asked the old offset while every later server row had moved up one: delete
a draft, scroll, and the draft that slid into the loaded page was never shown. The
drafts store also had no session guard on `loadMoreDrafts`, so a next page landing
after sign-out published the previous account's drafts. *Guard:* the loader counts
removals and re-reads from the shifted offset (the overlap is de-duplicated by key) —
"a next page after deleting rows does not skip the rows that moved up"
(`paged-list-loader.test.ts`); the drafts store is now a `PagedListLoader`, whose
`reset` drops answers in flight — "a next page that lands after sign-out does not
publish" (`drafts-paging.test.ts`). Comment threads page through one loader per
recipe — "a comment deleted before 'load more' does not hide the next comment" and "a
comment posted before 'load more' does not show an older comment twice"
(`comments-store.test.ts`).

**The same skip, bypassing the loader.** The shopping list rewrote its own rows on a
delete or a tick and never told its `PagedListLoader`, so `removed` stayed 0: delete a
line on page 1 — or tick one, which the server moves to the checked tail — and the next
page skipped the line that moved up. *Guard:* every edit goes through the loader
(`removeItem`, or `rewriteItems`, which counts each row that leaves the window), and a
line that now sorts past the last loaded row waits for its page, so the window stays a
prefix of the server order. Covered by "a line deleted on page 1 does not hide the first
line of page 2" and "a line ticked on page 1 …" (`shopping-list-paging.test.ts`, against
a fake server that really moves rows), red without the fix. **A store that edits a
paged list edits it through the loader** — never its own `set`.

**A comment posted while its thread was loading vanished.** `upsertItem` does nothing
before a list has loaded, and the first page then landed without it. *Guard:* a post
into a thread that is not loaded reloads it — "a comment posted while the thread is
still loading shows once it loads" (`comments-store.test.ts`).

---

## A TODO comment that shipped as UI text

**Symptom:** the alarm screen rendered `⏰ // TO DO: 1 emoji constants
dosyasına taşınabilir.` to the user.

**Root cause:** the note was added inside JSX children, where `//` is not a
comment — it is literal text. It type-checked, linted and tested clean, because
by every tool's reckoning it was a perfectly valid string.

*Guard:* none mechanical; a JSX text node cannot be distinguished from intended
copy. What catches this class is rule 11 — every user-visible string comes from
`t()` — so a bare literal in JSX is already a review finding regardless of what
it says. Worth remembering: **a comment marker only means "comment" in some
positions**, and JSX children are not one of them.

---

## A constant nobody read, and a key nobody noticed

**Symptom:** none — and that is what made it dangerous. `SecureTokenStorage`
persisted the session under `'layerly.session.v1'`, a name left over from an
earlier project, written as a local `const` inside the class. Meanwhile
`SESSION_STORAGE_KEY = 'recipely.session.v1'` sat in the shared constants file
and **nothing imported it**. Every other key in the app is `recipely.*`.

**Root cause:** the implementation bypassed its own constants file, so the two
could not disagree loudly — one was simply unused. A dead-code sweep is exactly
the moment this gets "tidied up" by pointing the class at the constant, which
would have **signed out every user holding a session**, with nothing failing in
CI to say so.

*Guard:* `session-key-migration.test.ts` — a session written under the legacy key
is still readable, is moved to the current key on first read, is not consulted
once a current session exists, and both keys are cleared on sign-out.

**The lesson is that an unused export is a question, not a verdict.** Deleting
it is one answer; the other is that something is reading a value it should have
imported. Ask which before reaching for the delete key — the dangerous
duplicates are the ones where only one copy is live.

---

## A user's own "no" reported as an error

**Symptom:** tapping "Continue with Google" (or Apple) on the login screen and then
dismissing the sheet without picking an account showed the form's error banner —
*"Bir şeyler ters gitti."* Nothing had failed; the user had simply changed their mind.

**Root cause:** the sign-in providers answered every non-success outcome with
`UnknownFailure`, so a dismissed sheet was indistinguishable from a broken one by the
time it reached the screen. Presentation had no channel on which to tell them apart
and did the only thing it could — render the generic "something went wrong" copy.

*Guard:* the vocabulary itself. `CancelledFailure` / `FailureCode.Cancelled` is now a
member of the failure vocabulary in its own right, the providers map both SDKs'
cancellation signals onto it, and `FailureCode` is a closed union — so a screen that
wants to stay silent has something to ask about, and nothing can quietly collapse back
into `unknown`.

**The lesson: an outcome the user chose is not an error, and the layer that knows
which it was has to say so.** Whenever an SDK, sheet, or picker can be dismissed, ask
what the abandoned path returns before assuming the `Failure` channel means something
broke. No mechanical rule can spot this one — the shapes are identical and only the
meaning differs.

---

## "Nothing here yet" said before the answer arrived

**Symptom:** opening My Recipes on a cold start showed an empty screen — the icon and
*"No saved recipes yet"* — for a moment, then filled in with the rows. The screen told
the user they had nothing and then contradicted itself. Nothing shimmered in between.

**Root cause:** the screen decided what to render by asking `items.length === 0`, a
question with the same answer before the request comes back and after it comes back
empty. Two of the three tabs had no load status to ask instead: `createdRecipesStore`
tracked no state for `loadMyRecipes`, and the saved grid was fetched by the screen
itself through a use case, so the store never knew a load was in flight.

*Guard:* the type. Both stores now carry an `Idle | Loading | Loaded | Error` state,
the fetch moved into the store that owns the rows, and `isFirstLoad(status, count)` is
the single predicate the list branches on — so "unanswered" and "empty" can no longer
be spelled the same way. `my-recipes-list.test.tsx` pins the skeleton branch over the
empty one for all three tabs.

*And the trap inside the fix:* a status that is re-entered on EVERY call cannot say
"first load". The first cut set `Loading` unconditionally, and this screen reloads all
three tabs on focus — so an empty tab flashed empty → skeleton → empty on every visit,
and a pull-to-refresh swapped out the `ScrollView` carrying the `RefreshControl`
mid-gesture. A list that is already `Loaded` now stays `Loaded` while it reloads, which
is the convention the recipe feed already used (`isRefreshing` / `isLoadingMore` live
INSIDE `Loaded`). An `Error` with nothing to fall back on renders the failure, not the
empty state — otherwise an offline cold open tells the same lie for a different reason.

**The lesson: an empty array is not an answer.** Any list that can render an empty
state needs a status that separates *nothing yet* from *nothing at all* — and the
status belongs to the store that owns the data, not to the screen that happens to
call the use case. A screen that fetches for itself cannot tell the difference.

---

## A tap that opened the wrong screen and sat there

**Symptom:** tapping a draft — in the My Recipes drafts tab, or the "pick up where you
left off" card — landed on the AI-generate prompt screen and waited there before the
draft finally appeared. It read as the wrong screen having opened, or as the tap not
having registered; on a slow connection it lasted seconds.

**Root cause:** `useRecipeGeneration` initialised every mount to the `prompt` phase and
only moved to `preview` after the `getDraft` request resolved. The phase a screen waits
in is the screen the user sees, and this one was waiting in a phase that means
something else entirely — an unrelated, fully interactive AI form.

*Guard:* `Resuming` is now a phase of its own, entered from the initial state when
`?draftId=` is present (and again inside the effect, for the `router.replace` the
resume card does), rendering a skeleton of the editor. A draft that cannot be read
falls back to `prompt` with a toast, so the wait always ends.

**The lesson: an async load must not borrow another state's screen while it waits.**
When a mount has to fetch before it can show its real content, the loading phase is
part of the state machine, not a gap in it — and the `?param=` that triggers the fetch
is known synchronously, so the first frame already has everything it needs to say
"loading" instead of guessing.

---

## An answer that outlived the session that asked for it

**Symptom:** none reported — found while reviewing the fix above, which is the only
reason it is here.

**Root cause:** `loadSaved` / `loadMyRecipes` / `loadDrafts` publish whatever comes
back, whenever it comes back. Signing out while one is in flight runs
`clearSessionCaches()` — and then the late response repopulates the store it just
emptied. For favourites that is the worst case: `savedIds` drives the bookmark on
every recipe card in the app, so the signed-out session (and the next user, until
their own load answers) shows the previous account's saves.

*Guard:* each of the three stores keeps a session counter that `clear()` bumps; a load
captures it before awaiting and drops its answer if it no longer matches. Each store's
suite holds a "discards a response that started before the session ended" case.

**The lesson: `await` is a place where the world can change.** Any store write after an
await has to ask whether the thing it is writing into is still the thing it was asked
about — and "the user signed out" is the version of that question with teeth, because
the data belongs to someone else. Related: [Session Cache Reset](../CLAUDE.md) — a new
user-scoped store must be registered in `clearSessionCaches`, and now also needs this
guard.

**The same class, one layer down: the claim written into the next user's session.**
A creator-claim request / remove / refresh (and a profile or avatar save) rewrites the
session user in secure storage once it answers. Checking only "is someone signed in"
let an answer for user A that landed after A signed out and B signed in put A's claim
on B's persisted session and on screen. *Guard:* the issuing user id is read when the
call starts and compared when it lands — `replaceSessionUser(storage, issuerId, …)`
refuses a different user, and `configureAuthStore`'s `applyClaimResult` drops the
answer. Covered by "does not write the first user's claim into the next user's
session" (`auth-repository.creator.test.ts`), "does not put the previous user into the
session of whoever is signed in now" (`auth-repository.update-profile.test.ts`,
`auth-repository.upload-avatar.test.ts`) and "a claim answer for the previous user does
not land in the next user's session" (`auth-store.test.ts`).

**Again in the notifications store**, which had no guard: a feed answer in flight at
sign-out wrote the previous account's notifications and badge back after `clear()`.
*Guard:* the shared toolkit, not another hand-rolled counter — `PagedListLoader.reset()`
drops the list answer and a `RequestEpoch` (`application/store/request-epoch.ts`;
`KeyedRequestEpoch` for per-id requests) drops the badge write. Covered by "a feed
answer that lands after sign-out does not refill the cleared feed or badge"
(`notifications-store.test.ts`), red against the unfixed store. New store code guards
with these instead of `let session` counters.

**And in the comments store**, whose hand-rolled pager had neither guard: a thread
answer landing after sign-out refilled the cleared `byRecipe`, and an older load
answering after a newer one overwrote it. *Guard:* a `KeyedRequestEpoch` per recipe on
`load` / `loadMore`, invalidated by `clear()`. Covered by "a load answering after
sign-out does not bring the old thread back" and "an older load answering after a
newer one does not overwrite it" (`comments-store.test.ts`), both red without it.

**And in three writes the earlier guards missed**: the recipe detail store's `load`
(a late answer put the previous account's `likedByMe` back after `clear()`, and an
older answer could overwrite a newer one), the drafts resume card (`loadLatestDraft` /
`upsertDraft`), and a comment posted just before sign-out. *Guard:* a
`KeyedRequestEpoch` per recipe id in the detail store, a `RequestEpoch` for the resume
card, a session epoch in `addComment`. Covered by "a recipe answer that lands after
sign-out does not bring back the previous account's like"
(`recipe-detail-store-session.test.ts`), "a latest-draft answer that lands after
sign-out does not bring back the previous account's resume card"
(`drafts-store.test.ts`) and "a comment answer that lands after sign-out writes nothing
back" (`comments-store.test.ts`), all red without the fix. **Every write after an
`await` in a user-scoped store needs the guard — not only the list loads.**

**And in four more, found by review pass 2**: a draft save, a shopping add or tick or
edit, and a like toggle each wrote their answer after sign-out (into the next account's
list once it loaded), and a latest-draft answer in flight brought back the resume card
of a draft just deleted. *Guard:* `RequestEpoch.current()` — a session check that
overlapping writes share without cancelling each other, dropped by `clear()` — plus a
per-session set of deleted draft ids. Covered by "a draft save that lands after sign-out
does not join the next account's list", "a deleted draft's resume card does not come
back from a latest-draft answer in flight" (`drafts-store.test.ts`), "an add that lands
after sign-out does not join the next account's list" (`shopping-list-store.test.ts`)
and "a like answer that lands after sign-out does not write the old account's like
back" (`set-liked.test.ts`), all red without the fix.

---

## Two timers, one effect, and a checklist that never moved

**Symptom:** caught in review before shipping. The Instagram import screen's
four-stage checklist — the thing that exists to prove a two-minute wait is alive —
would have sat frozen at stage zero for the entire import.

**Root cause:** the 4 s status poll and the 9 s stage tick were created in ONE
`useEffect` keyed on the job object. Every successful poll stores a freshly built
`ImportJob` (the mapper allocates a new object even when nothing changed), so the
object's identity changed every 4 s, the effect tore itself down, and the 9 s
interval was destroyed before it ever fired. The perverse tell: it only advanced
when polling *failed*, because a failed poll writes nothing.

*Guard:* the effect is keyed on the job's `id` and `status` — the fields it
actually cares about — not on the object. `use-import-recipe.test.tsx` drives it
with fake timers through a fixture that deliberately returns a **new object from
every poll**, because that churn is the entire mechanism; a fixture reusing one
reference passes against the broken code.

**The lesson: an effect keyed on a value from the network is keyed on a new
object every response.** Depend on the fields you branch on, not the payload
they arrived in — and when an effect owns a timer, ask what happens to that timer
on the re-render you did not think about. Two timers with different periods in
one effect is the shape to distrust: the shorter one silently starves the longer.

---

## The close button that closed the app

**Symptom:** on a dev build, leaving a screen reached from a share intent or a
notification quit Recipely instead of returning to it.

**Root cause:** `router.back()` on the ONLY screen in the stack closes the app on
Android. Every close button in the app used it, which is correct for a screen you
pushed yourself — and wrong for one the OS pushed for you. A share intent or a
notification tap on a cold start makes that screen the entire stack, so its X was
an exit door.

*Guard:* `useGoBackOrHome(fallback)` asks `router.canGoBack()` and lands on the
feed (or the screen's own fallback: Profile, Login) when the answer is no. The UX
audit (2026-10-10) found the same dead end on recipe detail — the page most often
opened cold — notifications, settings, edit profile, register and verify-code; all
use the hook now, and `check:structure` rule AS fails any bare `router.back()`
under `app/` without a `canGoBack()` beside it.

**The lesson: a screen the OS can open is a screen that may be the whole stack.**
Anything reachable from a share intent, a notification, or a deep link cannot
assume there is a behind to go back to — and the failure mode is not a stuck
screen, it is the app disappearing, which reads to the user as a crash.

---

## Errors the user saw and Firebase never did

**Symptom:** none visible — which was the problem. A crash report existed for
`unknown` and `server` failures raised through **toasts only**, so a failure
shown as a full-screen error state (the feed, notifications, recipe detail, an
import) reached the user and nobody else. A render-time throw was worse: it
unmounted the tree, showed a blank screen or closed the app, and reported
nothing at all.

*Guard:* three things. `AppErrorBoundary` catches render throws, records them
with their component stack, and offers a retry instead of a dead end.
`useReportFailure` reports at every surface that shows a failure, once per
failure rather than once per render. And `FailureReporter` gained a second sink:
**every** failure is counted as an analytics event while only the unforeseen ones
become crashes — so "how often does this happen" has a home that is not the
inbox for "what did we not predict".

**The lesson: coverage is a property of the SURFACES, not of the reporter.** A
reporting helper wired into one of five places is a reporting helper that lies
about what it knows. When adding a channel for errors, enumerate the ways an
error can reach a user and check each one — and give handled-but-frequent
failures somewhere to go that is not the crash inbox, or the filter that keeps
crashes readable will be the filter that hides the trend.

---

## A field that hid the half that mattered

**Symptom:** pasting an Instagram link on a phone showed
`https://www.instagram.com/p/` and nothing else. The part that identifies the
post — the only part worth checking — had scrolled out of the single-line field,
so users went back to Instagram to copy it again, twice, before trusting it.

**Root cause:** a one-line `TextInput` in a row that also holds an icon and a
Paste button. A URL is longer than what is left, and a single-line field solves
that by scrolling, which silently chooses to show the *beginning* — the part
that is identical for every Instagram link and therefore carries no information.

*Guard:* the field auto-grows and wraps, so the whole link is readable at once,
and a validated paste is echoed back in short form (`instagram.com/reel/Cx1y2z3`)
under the field. `use-paste-import-link.test.tsx` pins the echo, including that
it stays silent mid-typing and withdraws when the link is edited away.

**The lesson: truncation is a decision about which half to hide.** A field that
scrolls shows the start; a filename, an id or a URL usually carries its meaning
at the END. Before pinning a text box to one line, ask which half a user would
check — and if the answer is "the end", let it wrap or echo what was understood.

---

## "Taslağı aç" opened a blank AI prompt screen

**Symptom:** a finished Instagram import offered *Open draft*; tapping it — or
tapping the completion notification — parked the user on the empty
create-with-AI screen for a moment and left them there. It read as if the import
had failed, and the recipe it had actually produced was nowhere in sight.

**Root cause:** a dead pointer that nothing kept honest. The import job stores
`draftId` for good, and its notification carries the same id — but **publishing
a draft deletes it** (`recipe_drafts` has no soft delete). So a user who opened
the import, published the recipe, and later returned by either route read a 404
on `GET /recipes/drafts/:id`. The screen treated that like any other read
failure — toast, drop the param, fall back to `Prompt` — which is right for an
offline read and wrong for a row that is gone: there is nothing to retry, and
the blank prompt answers a question the user did not ask. Two dev jobs on
2026-08-08 pointed at drafts that had already become recipes.

*Guard:* the resume path branches on `FailureCode.NotFound` and lands on My
Recipes' drafts tab with copy that says the draft is gone, instead of the AI
prompt; a deleted draft is normal use and is no longer reported as a crash.
`use-recipe-generation.test.tsx` → "a draft that no longer exists" pins all
three, and fails against the unfixed hook.

**The lesson: a stored id is a claim about the past, not a promise about the
present.** Any pointer that outlives the thing it names — a job row, a
notification, a deep link, a cached route param — will eventually be followed
after the target is deleted. Decide what "it is gone" should DO before shipping
the pointer, and make sure that answer is different from "it could not be read".

---

## Opening an imported draft deleted most of it

**Symptom:** an Instagram import finished, the recipe opened — and the cover was
missing, with the editor saying "no photo yet". The frame existed: it had been
extracted, converted and written to disk, and was being served.

**Root cause:** the editor's projection was treated as the whole truth. An import
writes `image`, `category`, `tags`, `mealType`, `tips`, `nutrition` and
`caloriesPerServing`; the create screen models none of them, and the app's own
`DraftRecipeSnapshot` type did not even declare them. So `snapshotToEditable`
read only `media` — never `image` — which is why the cover was invisible, and
`editableToSnapshot` wrote only the nine fields the editor knows. **Autosave
fires on open**, so simply LOOKING at an imported draft overwrote the rich
snapshot with the narrow one. Measured on dev: imported drafts that had been
opened held 9 snapshot keys, untouched ones held 16.

*Guard:* the snapshot type declares the import's fields; `editableToSnapshot`
takes the snapshot the editor was opened with and passes them through untouched;
`snapshotToEditable` seeds media from `image` when the editor has none, so the
cover is visible and can be replaced. `drafting-mappers.test.ts` → "an imported
draft opened in the editor" pins all of it and fails nine ways against the
unfixed mappers.

**The lesson: a partial view must not be saved as if it were the whole record.**
Any screen that edits a subset of a document — and then persists the subset —
deletes the rest, silently and on open rather than on save. If the editor cannot
show a field, it still has to carry it; and a type that omits the field is what
makes the deletion invisible to the compiler, so the type is the first thing to
fix.

---

## A lighter orange square on the dark-mode splash

**Symptom:** launching in dark mode showed the Recipely mark sitting on a
lighter orange SQUARE, floating on a darker orange screen. Light mode was fine.

**Root cause:** two things that were each correct alone. `expo-splash-screen`
bakes the configured `backgroundColor` into the generated `splashscreen_logo.png`
as an opaque plate — the source asset's corner is fully transparent, the
generated one's is opaque `rgba(238,137,65,255)`. Separately, `Theme.SplashScreen`
descends from a light theme, so Android's **Force Dark** algorithmically darkened
the splash WINDOW in dark mode — and Force Dark does not touch bitmaps. Sampled
from a device screenshot: the square was `#EE8941`, the surround `#A14900`, a
colour that appears nowhere in this repo. Both `values/colors.xml` and
`values-night/colors.xml` carried the right colour, which is why reading the
config proved nothing.

*Guard:* `plugins/withAndroidSplashForceDark.js` writes a `values-night/styles.xml`
that opts both launch themes out of Force Dark. It is a night override rather
than a patch to `values/styles.xml` because two earlier attempts —
`withAndroidStyles`, then a dangerous mod rewriting that file — both patched
`AppTheme` and both silently lost the item on `Theme.App.SplashScreen`:
expo-splash-screen writes that style after every mod a config plugin can
register. `plugins/__tests__` pins every item the override must carry, since an
Android style override replaces the whole style.

**The lesson: verify the generated file, not the plugin.** Every attempt here
looked right in its own return value and was wrong in `android/`, twice in a row.
A build-time transform is only as true as the artifact it produces — so read the
artifact, and when the thing you are patching is written by someone else's mod,
stop fighting the ordering and pick a file they do not own.

---

## Writing about the build marker triggered a build

**Symptom:** a merge to `dev` built and shipped both an Android APK and an iOS
IPA, minutes after being told to stop building iOS. The merge was a bug fix; no
one had asked for either build.

**Root cause:** the dev-distribution gate scanned the ENTIRE merge commit message
for `[dist]` / `[dist:android]` / `[dist:ios]`. The commit in question was the
one that made iOS opt-in, and its body explained the markers by name — so a
sentence *about* the feature was read as an *instruction* to use it. The same
paragraph that documented the change requested the thing it was documenting.

*Guard:* only the commit's **subject line** is scanned now, which is where a tag
belongs; a body can discuss the markers without invoking them. `CLAUDE.md` states
the narrower rule, and says why.

**The lesson: a trigger that matches free text will eventually match prose about
itself.** Anything scanned for a magic token — commit messages, PR bodies, chat
text, log lines — needs the token confined to a position that carries intent, not
merely a substring match. The failure is silent, arrives later, and looks like
someone else's mistake.

---

## A replaced framework context hid the file the framework reads

**Symptom:** on iOS, "Share to Recipely" from Instagram opened the app on
expo-router's **Unmatched Route** page showing
`recipely-dev://dataUrl=recipely-devShareKey?nonce=…`. The import never started.

**Root cause:** `+native-intent.tsx` — whose entire job is rewriting exactly that
URL — was correct and never ran. `route-context.js` replaces `expo-router/_ctx`
so co-located page code does not become routes, and its exclusion list was
copied from upstream's **web** context, which excludes `+native-intent`. The
native contexts admit it, because expo-router reads `redirectSystemPath` back
out of the context by key (`getLinkingConfig`). Excluding the file did not skip
a route; it unplugged a hook, silently, with nothing logged.

*Guard:* `check:structure` rule Q — every root `+file` the stock native context
would admit must be admitted by ours. Plus a unit test on the regex itself.

**The lesson: when you replace a framework's module, you inherit every use the
framework has for it, not the one you replaced it for.** A filter written to
answer "what is a route" was also answering "where is the linking hook", and the
second question had no error path — the feature simply behaved as if it had
never been written. Before narrowing a framework-owned collection, grep the
framework for who else reads it.

---

## The crash reporter was installed after the app had already started

**Symptom:** none visible — which is the point. Crashes were being lost with no
sign that anything was missing.

**Root cause:** three holes at once. `@react-native-firebase/crashlytics`
installs its global `ErrorUtils` handler and unhandled-promise-rejection
tracking inside its **module constructor**, and nothing constructed it until
`AppBootstrap`'s effect ran — so every throw before the first render went to
React Native's default handler and reached Firebase as nothing. On iOS the
library's config plugin is Android-only, so no dSYMs were ever uploaded and any
report that did arrive was unsymbolicated hex. And a process the system kills
outright — OOM, an ANR resolved by a kill, `SIGKILL` — runs no handler at all,
so it produced no report by construction.

*Guard:* `installCrashHandlers()` runs from `index.js` before
`expo-router/entry`; `plugins/withIosCrashlyticsDsym.js` adds the upload phase;
`CrashSentinel` reports a session that vanished without backgrounding, naming
the breadcrumb it died on, at the next launch.

**The lesson: instrumentation that is not itself verified is indistinguishable
from working instrumentation.** An empty Crashlytics dashboard reads as "no
crashes" and means "no reports". Anything whose job is to notice failure needs a
deliberate test that it fires — install it at the entry point, and prove a
report arrives before trusting the silence.

---

## The screen that crashed was not the screen with the bug

**Symptom:** on Android, tapping "Taslağı aç" on a finished Instagram import
closed the app — back to Instagram, and unopenable without force-quitting it.
Three sessions of reading the import and editor code found nothing, because the
defect was in neither.

**Root cause:** `removeClippedSubviews={Platform.OS === 'android'}` on the recipe
feed's `FlatList`. The prop moves child views in and out of the native hierarchy
outside React's reconciliation, which the New Architecture does not tolerate:
`IllegalStateException: addViewAt: failed to insert view [332] into parent [338]`,
thrown from `ReactClippingViewManager.addView` — the class that exists to
implement this prop, and the only code path in RN that re-parents behind Fabric's
back. The feed is the screen *underneath*: a share intent pushes the import over
`/recipes`, so when the stack transition to the editor finished, the feed
re-laid-out, re-clipped, and handed Fabric a child it had already parented
elsewhere. Opening the same draft from My Recipes never crashed — a different
list, without the prop, sits under that route.

*Guard:* `check:structure` rule R bans the prop outright; a regression test pins
the feed, asserted with `Platform.OS` forced to `'android'` — under Jest's default
`'ios'` the expression is already `false` and the test passes against the unfixed
code.

**It came back in v1.7.0 — with a different trigger.** "Open draft" crashed with the same
Fabric exception. This time the import screen cleared its job store BEFORE navigating, so it
re-rendered from "Recipe ready" to the empty paste view while the navigator was animating it
out. *Guard:* the store is cleared on unmount only; `use-import-recipe.test.tsx` ("leaving
does not repaint the screen on its way out") fails if a leave action changes what the screen
shows; the Maestro flow `07-open-imported-draft.yaml` proves it on a device. Separately, the
first fix had only DELETED `removeClippedSubviews`, and FlatList defaults it to ON on Android:
rule R now requires `removeClippedSubviews={false}` on every list, and the feed test asserts
`toBe(false)`. *The class:* **a screen on its way out must not change what it shows; and
removing a prop is not turning it off.**

**The lesson: a crash names where the process died, never what was asked of it.**
What broke the three-session deadlock was not more reading — it was breadcrumbs.
The trail stopped at `import: draft fetch started`, which placed the crash inside
a stack transition rather than in the fetch or the editor render, and that is what
turned attention to the screen below. Instrument the flow before theorising about
it, and suspect the neighbours of the screen you are looking at.

---

## The app sent a request the server was always going to refuse

**Symptom:** publishing a recipe with a photo from the camera roll failed with
"file too large".

**Root cause:** nothing between the picker and the multipart body ever looked at
the size. `ImagePicker` hands back the original capture — 4032px and several
megabytes on a recent phone — and `quality: 0.85` re-encoded it without touching
the dimensions, which is where the bytes are. Ten of those in one recipe cleared
any per-file limit and the proxy's whole-request cap as well.

*Guard:* `shrinkForUpload` bounds the long edge and re-encodes once, before the
URI ever reaches the editor — so the file the draft carries is the file that gets
uploaded. Covered by tests for both orientations, the already-small case, and the
failure path (which returns the original rather than losing the photo).

**The lesson: a client-side limit is not a duplicate of the server's, it is the
only one that can produce a good outcome.** The server can only refuse; the
client is the only place that can make the request acceptable in the first place.
Any upload path needs its own ceiling, chosen to sit under every limit along the
way — per-file, whole-request, and proxy — rather than matching whichever one
happened to reject it first.

---

## A build that only production ever ran

**The iOS release died in `pod install`, before compiling anything.**
A config plugin added the Crashlytics dSYM upload phase with
`inputPaths: ['${DWARF_DSYM_FOLDER_PATH}/${DWARF_DSYM_FILE_NAME}']`. `xcode` writes an
inputPaths entry into the pbxproj **verbatim**, and unquoted `${A}/${B}` is not one
plist token — CocoaPods stopped with `Array missing ',' in between objects`. The same
file already used the nested-quote form twice (`'"dwarf-with-dsym"'`, and every path in
the shell script); this one line missed it.

**Then quoting it revealed the actual bug.** With the entry finally parseable, Xcode
honoured it — and the archive failed with `Cycle inside Recipely`: embedding
`ShareExtension.appex` waits on the dSYM phase, the dSYM phase waits on the app's dSYM,
and the dSYM waits on the app being linked with the extension embedded. The fix was not
to quote the input but to **not declare one**: the upload script already receives the
dSYM path in its own arguments, so the declaration bought nothing and cost a dependency
edge. The plugin's own comment had said so all along — "the phase has to read it
afterwards rather than declare it as an input file" — while the code did the opposite.
A comment that contradicts the line beneath it is a bug report nobody filed.

The interesting part is neither failure, it is *why they reached production*. Dev iOS
builds are opt-in and default to false, so between the day the plugin landed and the
day it shipped to TestFlight, **no iOS job ever ran it**. Every gate was green the
whole time because no gate exercised that path. A branch that CI does not walk is not
covered by CI, however green the checkmarks are.

*Guard:* `plugins/__tests__/withIosCrashlyticsDsym.test.js` pins the phase to zero build
inputs and still asserts every emitted value is quoted; both fail against their
respective unfixed versions. And because config is not the artifact, both iOS jobs run
`plutil -lint` on the **generated** `project.pbxproj` right after prebuild, so a
malformed project is one line of CI output instead of a CocoaPods stack trace. Same
reasoning as the Info.plist background-audio assertion beside it.

*Class:* when a platform's build is opt-in, its plugins are untested until a release
runs them. Anything that rewrites a generated native project needs a check on the
generated file, in the job that generates it — and a run-script phase that declares a
build product as its input will deadlock any target that embeds an extension.

---

## A badge that moved while its list stood still

**Symptom:** a notification arrived while the Notifications screen was open; the bell's
number went up, the new row never appeared until a pull-to-refresh.

**Root cause:** the app-wide poller re-read only the unread count. The count and the
rows live in one store, but nothing tied the second to a change in the first.

*Guard:* `notifications-store.test.ts` → "a new notification while the list is open":
a changed count re-reads a loaded feed's first page, an unchanged one asks nothing.
**Two values that describe one thing refresh together, or the screen contradicts itself.**

## The notification that outlived what it pointed at, again

**Symptom:** an Instagram import finishes and notifies. Publish the draft it
produced, then tap that notification: an error, instead of the recipe that
exists. Reported from a device, not caught by anything.

**Root cause:** nothing recorded what the draft became. Publishing was two
unrelated calls — `POST /recipes` and then a client-side
`DELETE /recipes/drafts/:id` — and the server was never told the second was a
consequence of the first. So `Notification.draftId` kept naming a row that
publishing had removed, with no way to resolve it forward. A second, quieter
defect sat behind it: `Notification.target` read `draftId` **before**
`recipeId`, so even once the server knew the recipe, the draft would still have
won.

*Guard:* `fromDraftId` on create. The server repoints that draft's
notifications at the new recipe and deletes the draft in the same operation —
and **clears** `draftId` as it sets `recipeId`, so clients already in the field,
which read the draft pointer first, land on the recipe too. `target` now ranks
recipe above draft. Three cases in `notification-entity.test.ts` (two fail
against the unfixed getter), two in `build-create-recipe-form-data.test.ts`,
four in the backend's `create-recipe-use-case.test.ts`.

**The lesson is that this is the same class as ["Taslağı aç" opened a blank AI
prompt screen](#taslağı-aç-opened-a-blank-ai-prompt-screen), and the first fix
only handled the easy half.** That one taught the pointer to say "it is gone";
it never asked what the thing had *turned into*. A pointer whose target can be
transformed rather than merely deleted needs somewhere to record the
transformation — otherwise every consumer is left guessing, and the graceful
"it's gone" message is a dead end wearing good manners. When a fix handles
deletion, ask whether the target can also become something else.

---

## The strip the tab bar left behind

**Symptom:** moving between screens showed black bands — reported as "weird
things happen going from screen to screen". Visible on a device recording, not
in any test: during a push into a recipe, the area the bottom tab bar had
occupied went black for the length of the transition.

**Root cause:** the tab bar is a sibling of the `Stack`, not a navigator of its
own, and `RootTabBar` returns `null` the moment the route becomes a tab-less
one. So the strip is vacated *immediately* while the stack transition still has
250ms to run — and nothing was painting it. The root had no container `View`
with a background, and `expo-system-ui` was a dependency the app never called,
so the native window kept the platform default. What showed through was
Android's black.

The stack itself was innocent: `contentStyle` and the navigation theme were
both already derived from the palette, which is why this survived the earlier
"navigator painted its scenes in a colour the app never uses" fix. That one
covered the scene; nothing covered the space *outside* it.

*Guard:* a themed container `View` wraps the stack and the bars, and
`useWindowBackground` pushes the active background to the native window on every
theme change. Three cases in `use-window-background.test.ts` pin that it paints,
repaints on a theme switch, and does not repaint when nothing changed.

**The lesson: a component that unmounts instantly leaves a hole for as long as
the animation around it runs.** Mount and transition are not on the same clock —
React removes the node in one frame, the navigator keeps animating for another
fifteen. Anything that disappears on a route change needs to ask what is
underneath it during that gap, and the honest answer is "the platform default"
until something is deliberately painted there.

---

## The landing page picked a language without asking

**Symptom:** a Turkish visitor opening recipely.net/about for the first time got
the English page, with the header switch as the only way to find the Turkish
copy — on a site whose whole pitch that week was "nine languages".

**Root cause:** `landing.js` opened with `var startLang = 'en'` and consulted
only `localStorage`. The browser's own language was never read, so "no stored
choice" meant English rather than "ask the platform". The same function then
wrote every language it applied back to storage, including the default one — so
the first load silently froze the page's language, and a visitor who later
changed their browser language would never be re-asked.

*Guard:* `deviceLang()` walks `navigator.languages` in preference order and
falls back to English only when the page has no translation for anything the
visitor reads; `applyLang` persists only when a click passes `persist`. Six
cases in `public/about/__tests__/landing-language.test.ts`, two of which fail
against the unfixed script. The test evaluates the real `landing.js` in jsdom
rather than a copy of its logic — there is no module boundary to mock, and a
reimplementation would have passed while the shipped file stayed broken.

**The lesson: a default is not the same as a detection, and storage is not the
same as a decision.** Both halves of this bug are the same mistake made twice —
treating "nothing chosen yet" as an answer instead of a question. The app had
already solved it properly (`LocaleService`: stored choice > device language >
default); the landing page was written separately and never inherited the rule.
When a surface outside `src/` renders user-facing copy, it needs the same
precedence, not a plausible-looking shortcut.

*Second trap in the same fix:* `/about/assets/*` is served
`max-age=31536000, immutable` and the filenames carry no content hash, so a
returning visitor keeps the cached script for a year. The HTML is `no-cache`,
which makes the `?v=` query on the `<script>` tag the only thing that delivers a
change to them. **Editing an asset under `public/` is not shipping it** — bump
the query in the same commit.

## A screenshot drew the chrome it should have captured

**Symptom.** App Review rejected 1.0.43 (694) under guideline 2.3.10 — *"revise
the app's screenshots to remove non-iOS status bar images."*

**Cause.** The store frames drew their own status bar instead of letting the
capture carry the real one: `9:41` and `5G` and a battery, set in the app's
Plus Jakarta webfont rather than SF Pro, with the signal bars not rendering at
all and no wifi glyph — an arrangement no iOS device has ever shown. Because
the band was painted over the capture rather than above it, the fake clock also
sat on top of the recipe screen's back button and the `5G` on top of the
bookmark icon, which is how a reviewer spots a composite in one glance.

The band existed to make the mock look like a real device. It could only ever
fail at that: every glyph in it was a guess at another platform's UI, re-guessed
in whatever font the export happened to resolve.

**Now.** The hub draws no status bar — the band above each capture is an empty
spacer and the island is the only device chrome, which is real hardware and
carries no claim. `check:structure` rule S fails on a clock or a radio label
(`3G`/`4G`/`5G`/`LTE`) reappearing anywhere in `fastlane/store-hub/`.

*The wider lesson:* store assets are shipped artifacts and rot like any other.
The rejected PNGs predate the hub that generates them, so they also still
carried star ratings and invented review quotes that the hub's own README had
already banned under 2.3.7. **Re-export; never re-upload what is in the folder.**

## One flag answered two questions, and the iPad got the phone

**Symptom.** On a 13" iPad the app rendered the phone layout stretched across
the screen: one recipe card per row, the single-column recipe detail, bottom
sheets glued to the bottom edge of a tablet. The wide layout the web has had
for months never appeared, and the App Store iPad screenshot showed it.

**Cause.** `isWebShell = isWeb() && width >= BREAKPOINTS.desktop` was the only
question the layout context could answer, and 38 files asked it. But it bundled
two unrelated things: *is there room for the wide layout* and *is the browser
chrome mounted*. An iPad answers yes to the first and no to the second, so
every consumer — grids, the columned detail, the max-width caps, the sheet
presentation — took the phone branch. Nothing was broken; the question was.

**Now.** Two flags. `isExpanded` is pure width, so any platform past the
desktop breakpoint gets the wide content layout and a Split View pane loses it
again on its own. `isWebShell` keeps its name and its old definition and is now
only asked about browser chrome: the sticky WebHeader, the absent TabBar, the
absent safe-area insets. Deciding per call site is the work — the tab bar,
the native app header, the safe-area paddings and the web header's search and
sort fields all deliberately stay on `isWebShell`, because a tablet keeps its
native chrome.

*The general shape:* a boolean whose name describes a PLATFORM will be asked
questions about SIZE, and it answers them wrong on the first device that is one
without the other. Name the capability, not the platform.

## A DTO asserted a field the backend does not always send

**Symptom.** "undefined min" on the recipe cards and "undefined dk" on the home
hero, on the live web app and in the iPad screenshots being prepared for the
App Store. Dev never showed it, which is what made it look like a display bug.

**Cause.** `RecipeListItemDto` declared `totalTimeMinutes: number` — required —
and the mapper passed it straight through. Every type from the wire to the
screen therefore claimed a number while the value was `undefined`. The backend
simply has no timing for some recipes (AI-generated and imported ones); dev's
seeded catalogue happens to have it for all of them.

TypeScript could not catch this and never will: **a DTO is an assertion about
the wire, not a check of it.** Whatever the mapper does not verify, the type
system will confidently repeat all the way to the UI.

**Now.** The field is optional on the DTO, the entity carries `number | null`,
the mapper turns absence into `null` at the boundary, and the three cards hide
the time chip instead of printing what they were handed. Covered by
`recipe-mapper.missing-time.test`, which fails against the pass-through.

*The wider lesson, and the second time today:* a declaration that promises more
than reality delivers stays wrong until something checks it. The morning's
version was a boolean named after a platform being asked about size; this one
is a wire field named required that is not.

## A controlled input nobody reset

**Symptom.** In the AI create flow, sending a refine instruction left the text
in the field. The next instruction had to be typed on top of the last one.

**Cause.** `RefineDock` is a controlled input — `chatInput` and
`onChangeChatInput` belong to `useRecipeGeneration` — and `setChatInput` was
only ever wired to typing. Nothing on the send path asked for a reset, so the
value simply stayed. Every piece worked; no piece owned the clearing.

**Now.** `submitFreeText` clears after it submits. Deliberately there and not in
`onSubmit`: a quick chip sends its own instruction and must leave whatever the
cook has half-typed alone, and `onSubmitRefine` appends the sent text to the
transcript before the request goes out, so clearing loses nothing.

*The class:* with a controlled input, "the field empties on send" is a
behaviour someone has to implement — it is not what the widget does on its own,
and the bug is invisible in every unit that is individually correct.

## A floor and a ratio, arguing about the same row

**Symptom.** On the web home, as soon as the window was wide enough for the
three-column hero band, a strip of dead space — about 100px at 1200 — opened
under it. All three blocks ended on the same line and the page then held empty
until "Browse cuisines".

**Cause.** Two sizes for one row. `WebHeroSection` carried a per-breakpoint
`minHeight` (440 above 1200) while the featured card is sized by its own
`aspectRatio`. The flex split hands that card ~538px at 1200, so the ratio asks
for ~336 — and a wrap container hands the surplus to free space after the line,
not to the cards. The floor read as reasonable in isolation: it came from the
design's frames, which quote heights for viewports where the card is wide
enough to reach them.

**Now.** The row states no height at all; the featured card's ratio is the
band's single source of shape and the other two blocks stretch to it — which is
what the mini-card's own comment already claimed.

**The second bug, caught in review.** The first fix gave the loading placeholder
the same ratio and called it done. But the placeholder had never rendered the AI
slot — harmless while both states were pinned at 440, and a ~140px reflow the
moment the ratio was in charge, because the featured block is wider on a
two-block line and its height is now that width over the ratio. *Once a height
is derived, everything the derivation reads from becomes load-bearing:* the
placeholder has to reserve the same SLOTS, not merely the same ratio.

*The class:* [rule 6b](../CLAUDE.md)'s "divide by proportion; pin nothing" is
not only about a child fighting its parent — **a parent's floor and a child's
ratio are two sizes for the same box**, and they agree at exactly one width.
Design frames quote heights at the widths they were drawn at; translating them
into a floor rather than into the ratio is what carries the disagreement into
the code.

*Mechanical guard, considered and rejected.* A `check:structure` rule flagging a
`flexWrap: 'wrap'` container that also carries `height`/`minHeight` would land
green today and states something true (with Yoga's default `alignContent:
flex-start`, the surplus is always dead space after the last line). It is not
worth having: the offender here was an inline `{ minHeight: … }` object built in
the component body, not a `StyleSheet` entry, so a rule reading `StyleSheet`
blocks would have passed this very file — a guard that misses the case that
motivated it reads as coverage and is worse than none.

## A pair split one level too high

**Symptom.** The dev web deploy stopped going out. `Build Web (dev)` failed on
the commit that added the ad slots: *Importing native-only module
"react-native/Libraries/Utilities/codegenNativeComponent" on web from
react-native-google-mobile-ads*.

**Cause.** The ads SDK was already understood to be native-only — `AdsService`
had a `.web.ts` twin whose comment says, in as many words, that importing the
SDK on the web fails the build. But the split stopped at the service. `AdSlot`
imported `BannerAd` at module scope, and on the web `useAdsReady` answered
false, so the component rendered nothing and *looked* correct. Rendering
nothing is not the same as importing nothing: the bundler follows the import
either way.

Nothing local could see it. `tsc`, `jest` and `eslint` all resolve the native
file happily; only the web export walks the module graph the browser will get,
and it is not one of the four gates.

**Now.** `ad-slot.web.tsx` returns `null` and imports no SDK, with the shared
props in `ad-slot-props.ts` (rule 13). `check:structure` rule **T** makes the
pairing mechanical: a module importing a package on the native-only list must
be a `.web.*` file or have a `.web.*` sibling. Verified by deleting the new
file — the gate names it.

*The class:* **a platform pair has to be split at the module that IMPORTS the
native package, not at the one that owns the concept.** Splitting the service
answered "who decides whether ads run"; the bundler was asking a different
question, "who pulls this package into the graph", and the answer was a
component two layers up. When a dependency has no web target, trace every
module that names it — a conditional that renders nothing still bundles
everything.

## A 200 that was not the file

**Symptom.** AdMob would not verify app ownership: *"Bir app-ads.txt dosyası
oluşturmuş olabilirsiniz, ancak bilgileriniz eşleşmiyor."* Meanwhile
`recipely.net/app-ads.txt` answered **200**.

**Cause.** It answered 200 with the SPA's `index.html`. Hosting rewrites `**`
to `/index.html`, so a static file that is not there is not a 404 — it is the
app shell, with a success status and `text/html`. Every status-code check says
the asset is fine; only something that reads the body disagrees, which is
exactly what AdMob's crawler does.

The same rewrite had already done this once: `prune-web-export` deleted the
legal pages out of `dist` and /privacy quietly became the app shell.

**Now.** `public/app-ads.txt` exists, and `scripts/assert-public-assets.mjs`
runs at the end of `build:web`: every file in `public/` must exist in `dist/`,
or the build fails with the list. Existence in `dist`, deliberately, rather
than reachability over HTTP — reachability is the one question the rewrite
cannot answer honestly.

*The class:* **under a catch-all rewrite, "the URL responds" proves nothing.**
A missing asset and a working one are the same status code, so verify content
(or the artifact) rather than the response — and be suspicious of any check
whose passing condition a fallback route can satisfy by accident.

## A dependency that raised the floor under the native build

**Symptom.** Every Android build stopped compiling the moment ads were merged:
`:react-native-google-mobile-ads:compileReleaseKotlin FAILED` — *play-services-ads
25.4.0 … metadata is 2.3.0, expected version is 2.1.0*.

**Cause.** AdMob's native SDK is built with a newer Kotlin than Expo SDK 55
pins, and a Kotlin compiler refuses metadata from a version above its own. The
requirement arrived from the JavaScript side: `npm install` succeeded, and
`lint`, `tsc`, `jest` and `check:structure` were all green, because **none of
the four gates compiles a line of Kotlin**. Worse, mobile builds are opt-in on
`dev`, so a native dependency can sit merged and never once be built.

**The wrong fix, and what it taught.** Raising `android.kotlinVersion` to 2.3.0
looked like the direct answer. It moved the kotlin-stdlib *dependency* and left
the *compiler* at 2.1.0, so the build got worse rather than better: every RN
library failed, `react-native-safe-area-context` included, on *"compiler version
2.1.0 can read versions up to 2.2.0"*. The compiler version is not a build
property — moving it is an SDK upgrade.

That error line is also the measurement nobody had: the ceiling is **2.2.0**.

**Now.** `react-native-google-mobile-ads` is held at 16.0.0, which declares ads
24.6.0 with UMP 3.2.0 — a pair the library ships together, and one a
`resolutionStrategy.force` on either half would have split. Verified by an
Android build on the branch before the merge, not after.

*The class:* a package added to `package.json` can raise the floor under a
toolchain no JS gate touches, and "it installed and the tests pass" says nothing
about whether it compiles. No new mechanical gate — compiling native code is
not something the four can do. The guard is procedural: **ask for a real
Android build in the same session that adds a native dependency**, and read the
compiler's own version ceiling out of the failure before choosing a fix.

---

## Ads that never appear look exactly like ads that were never allowed

**Symptom.** The production Play build (1.0.47) showed no ad anywhere — not an
empty slot, no slot at all — while the dev build served test banners fine. AdMob
reported **zero requests**, so nothing on the console side could say why either.

**Root cause, in two halves, both of them "the reason was discarded".**

`AdSlot` handled a failed banner as `onAdFailedToLoad={() => setFailed(true)}`.
The SDK hands that callback an error whose message carries the code, and the
code is the entire diagnosis: **3 (no fill)** is a healthy account with no
inventory yet and needs patience, **1 (invalid request)** is a wrong unit id or
an app id that never reached the manifest and needs a fix. Both rendered the
same nothing.

`AdsService` cached the result of its one consent gather for the whole session
(`this.pending ??= this.run()`). A gather that **threw** — offline at launch, a
console still being configured — was stored as the same `false` a user who
declines produces, so one transient failure at launch silenced every slot for
the rest of the session and every later mount read the cached refusal instead of
asking again. "Could not ask" and "was told no" are different answers and only
one of them is final.

**Now.** The banner's error message goes to Crashlytics as a non-fatal, once per
unit per session (a feed carries a banner every ten rows; the first report has
the whole message). A gather that throws is reported, falls back to the consent
already stored on the device — the same `canRequestAds` Google's own sample
consults in its failure listener — and leaves nothing cached, so the next slot
retries. A refusal that the flow actually *returned* is still cached.

**And the retry had to be bounded before it shipped.** `prepare()` is called
from `useAdsReady`, which runs on every `AdSlot` mount — and a slot is a
FlatList row, so windowing remounts it every time it scrolls back into view. A
retry with no ceiling would have fired a native consent call *and* a crash
report per row for as long as a device stayed offline: the same flood the slot
half of this change dedupes against, one file over. Three attempts per session,
each failing step reported once.

*The class:* **a silent fallback with no reporting is untestable in production —
and "just retry" is a flood whenever the caller is a list row.**
Rendering nothing was always the right thing for the user to see; it was never
the right thing for us to see. When a code path's whole job is to fail quietly,
the failure has to leave somewhere else — a non-fatal, a counted event — or the
next outage arrives with the same single fact it had this time: "it doesn't
work." No new mechanical gate fits: no `check:structure` rule can tell a
deliberately-empty catch from a negligent one. The guard is the pair of
regression tests, and the standard is stated here.
---
## A button that promised a notification and only closed the screen

**Symptom.** After sending a reel to the importer, "Got it — notify me" produced
nothing: no notification when the import finished, none when it failed, and the
result only ever appeared as a number on the in-app badge.

**Cause.** Three things were true at once, and only the third was missing.

The backend was complete: `complete-import-job` and `fail-import-job` both
write a notification row *and* send an FCM push. The foreground handler was
already set to show banners. What no one had written was the middle: the
button was wired to `onClose`. Nothing ever asked the OS for notification
permission, so a user who had not already granted it was promised something
their device would never deliver — and the app said nothing about it.

Registration made it worse in a way that hid the hole: it runs once per cold
start and **gives up silently** when permission is missing, so even a user who
granted permission later had no token until the next launch.

**Now.** The button asks for permission at the moment it makes the promise —
which is also the moment the request makes sense to the user — and on a grant it
re-triggers registration through `ensurePushRegistration`, the same
mutable-handler seam the composition root already uses for `onSessionExpired`.
A refusal is said out loud instead of swallowed. `use-import-recipe.test` pins
all three and fails against the old wiring.

*The class:* **a promise in copy is a feature, and features have to be built.**
"You can close the app, we'll notify you" reads as a description of existing
behaviour, so nobody goes looking for the code that makes it true. When copy
asserts something, find the line that keeps it — and when a permission-gated
capability gives up silently, the giving-up is the part that needs a voice.

*Still true, deliberately:* iOS receives no push at all. `push-token-registrar`
returns early there because the backend addresses devices through FCM and an
APNs token needs `@react-native-firebase/messaging` plus a native rebuild. That
is a native dependency, and the call was to fix what exists rather than add one.

## Ads on screens with nothing on them

*Symptom:* AdSense served a policy notice on recipely.net — "ads shown on
screens with no publisher content", the category that also covers screens under
construction and ones used for navigation or behavioural purposes.

*Root cause:* two, of the same shape. `+html.tsx` loaded the AdSense script into
the shell that wraps **every** route, and the site declares no ad unit of its
own — so every ad it ever served was an Auto Ad placed on `/login`,
`/settings`, `/verify-code`, `/onboarding` and the rest. In the app, `AdSlot`
sat on the generate checklist and the import queue: a spinner, a stage list and
a progress bar, which is the same violation under AdMob's wording of the rule.
Both placements were argued for on product grounds — "the longest wait in the
app is where a banner is worth its space" — and the argument was about the user,
never about whether the screen had content to put an ad beside.

*Now:* the loader is gone from the shell, and both wait-screen banners are gone.
The feed banner stays: recipes are publisher content. `check:structure` rule T
fails on an AdSense loader anywhere under `src/` and on `<AdSlot>` rendered
outside an allowlisted placement, so the next one is caught before it ships.

*The class:* **a placement is a policy decision before it is a product one.**
"Where would an ad be least annoying?" and "may this screen carry an ad at all?"
are different questions, and the second has to be asked first — a wait screen is
the most tempting answer to the first and a forbidden answer to the second.

## The web served no ads at all, because nothing declared one

*Symptom:* AdSense reported recipely.net as approved and "preparing to serve",
and no ad ever appeared on the site.

*Root cause:* the fix for the previous entry removed the Auto Ad loader from
`+html.tsx` and left nothing in its place, because the site declared no unit of
its own — `ad-slot.web.tsx` rendered `null` and `AdsService` (web) answered
`false` to every request, so the feed built no ad rows either. Approved
inventory with no unit on the page serves nothing.

*Now:* the feed carries one AdSense display unit. `mountAdsenseUnit` builds the
`<ins>` and fetches the loader *with it*, so the script only ever runs on a page
that has an ad to show — never in the shell, which is what `check:structure`
rule T still fails on. The unit id arrives as `EXPO_PUBLIC_ADSENSE_WEB_FEED_SLOT_ID`
and only on the production deploy; blank means no element at all.

*The class:* **removing a policy violation is not the same as shipping the
compliant version of it.** The first half — take the ads off the pages that may
not have them — is what stops the notice, and it is the half that feels
finished. Nothing serves until someone does the second.

## The feed banner ran edge to edge while every card beside it was inset

*Symptom:* the ad between two recipe cards touched both screen edges, on both
platforms.

*Root cause:* an anchored adaptive banner asks the SDK for a size and defaults
to the DEVICE width, then renders at that width regardless of the padding on
its container. The list's `paddingHorizontal` had nothing to push against.

*Now:* the width is REQUESTED — `useFeedRows` publishes `mobileFeedRowWidth`
beside the unit id, `AdSlot` passes it to `BannerAd`, and the SDK returns a
creative built for it. The list's gutter is named (`MOBILE_FEED_GUTTER`) so the
two cannot drift. Clipping or scaling the view instead would alter a served ad,
which is what the network's policy forbids — so the slot carries no corner
radius however card-like its neighbours.

*The class:* **a native ad view is sized by what you asked the network for, not
by the box you put it in.** Layout props are a suggestion to something that
already decided its own dimensions.

## Every banner arrived a beat after the row it belongs to

*Symptom:* on every device, an ad appeared visibly later than the feed row
holding it, then pushed the content below it down.

*Root cause:* `useAdsReady` started at `false` and re-awaited `prepare()` on
every mount, even though `useAdsWarmup` had settled that answer at launch. So
each slot rendered `null`, resolved an already-resolved promise, set state, and
only then mounted the banner — a full render and a native view creation before
the ad request even left.

*Now:* a yes is remembered for the session and seeds the hook's initial state,
so the request leaves on the row's first render. A **no** is deliberately not
remembered: `AdsService` already tells "the user refused" from "nobody could be
asked" and retries only the second, and caching `false` in front of it would
turn one offline launch into a session with no ads.

*The class:* **an answer that is settled for the session should not be
re-awaited per consumer.** `await` on a resolved promise still costs a render,
and a render is exactly the beat a user sees.

## The permission the config asked for twice and the build shipped zero times

Turning the microphone on for the voice assistant, `app.json` named it in two
places: `react-native-audio-api`'s `iosMicrophonePermission` and, when that
produced nothing, a literal `ios.infoPlist.NSMicrophoneUsageDescription`. The
generated Info.plist carried neither.

*Why:* `expo-audio`'s config plugin runs `createPermissionsPlugin`, which
**deletes** `NSMicrophoneUsageDescription` when its own `microphonePermission`
is `false` — and it was, deliberately, from back when the app had no microphone
feature. A plugin that removes a key beats every plugin and every static entry
that merely sets one. iOS denies the first microphone access outright when the
purpose string is missing, with no prompt and nothing to show the user, and App
Review rejects a missing purpose string on its own.

*Now:* `expo-audio` is the single owner of the microphone. `check:structure`
rule N rejects the inert spelling on the other plugin by name, and requires
`microphonePermission` to be a non-empty string whenever `recordAudioAndroid`
is on. CI asserts the usage string is present in the **generated** plist,
beside the assert that has guarded `UIBackgroundModes` since §23c.

*The class:* **when two plugins touch one key, the one that removes it wins,
and a config that names something twice can still ship it zero times.** The
same lesson as §23c read backwards: there, config said no and the artifact said
yes. Check the artifact, in both directions.

## Two capability switches that default to on

`react-native-audio-api` was added for microphone streaming. Its config plugin
defaults `iosBackgroundMode` to true — adding `UIBackgroundModes: audio`, the
exact key that cost two App Review rejections under guideline 2.5.4 — and also
defaults `androidForegroundService` to true, declaring a mediaPlayback
foreground service and requesting the two `FOREGROUND_SERVICE` permissions Play
requires a written justification for. Neither was mentioned in the library's
README; both were found by reading the plugin.

*Now:* rule N covers this plugin too: both switches must be explicitly false,
and `androidPermissions` must be listed explicitly, because the default list
carries the foreground-service permissions even when the service is off. A bare
`"react-native-audio-api"` string with no options object is rejected outright,
since that spelling silently means every default.

*The class:* **read the config plugin, not the README, before adding a native
dependency.** The capability a library grants itself by default is the one
nobody writes down, and it lands in the artifact rather than the diff.

## A transport that connected, sent its setup, and heard nothing forever

The Live API transport passed every unit test — handshake, tool calls,
resumption, interruption ordering — and against the real server it would have
reached `setupComplete` never.

*Why:* the API sends its JSON in **binary** WebSocket frames, not text ones,
every frame including `setupComplete`. The transport read `typeof data ===
'string'` and dropped everything else as unparseable. The fake socket in its
tests sent strings, because that is what a fake naturally does, so the bug was
invisible from inside the suite.

*Now:* the socket asks for `arraybuffer` and the decoder accepts a string, an
`ArrayBuffer` or a typed-array view. The fake socket delivers **binary**, like
the real one, so the whole suite goes red without the fix rather than one test.

*The class:* **a fake that is more convenient than the real thing tests the
convenience.** Where a protocol has a wire format — framing, encoding,
endianness — the double has to reproduce it, or the suite is green about
something nobody ships.

## The setup nobody was listening to

The client built the session's whole configuration — system instruction, the
single `runAction` tool and its action enum, modality, transcription, sliding
window, resumption handle — and sent it in the setup frame. Measured against the
live API, none of it had any effect.

*Why:* with an ephemeral token, the setup baked in at mint time is
authoritative and the client's setup frame is a trigger whose contents are
discarded. Sending the full setup and sending `{ model }` produced sessions
identical down to the prompt token count. Worse in the other direction: a token
minted without tools, connected by a client that declared them, ran a session
with **no tools at all** and no error to say so — the assistant simply never
acted, and every explanation for that points at the prompt.

*Now:* the system instruction, tool list and action enum live on the backend
that mints the token; the client sends `{ setup: { model } }` and nothing else.
`languageCode` and the resumption handle are arguments to the mint. The mapper's
tests assert the deliberate **absence** of everything the plan had put there,
with the measurement written down beside them.

*The class:* **when a server takes the same configuration by two routes, find
out which one it obeys before writing the one that is easier to reach.** A
config that is ignored fails silently and looks, in code review, exactly like a
config that works.

## "You have used today's minutes" — to a user who had used none

The assistant panel told the user their daily voice allowance was spent. The
backend was simply unreachable; they had spent nothing, and the advice that came
with it — come back tomorrow — was wrong twice over, since an outage can clear
in a second.

*Why:* a refusal and an outage both land on the same `Unavailable` status. The
panel read the status and then guessed the reason, defaulting to the user's own
limit because that is the common case. The reason it needed was right there and
`null`.

*Now:* the choice is a pure function with the rule written into it — only a
STATED reason may claim a limit, everything else says voice is off without
saying why — and its test asserts the outage case is not the limit copy.

*The class:* **when two causes collapse into one state, the state cannot pick
the message.** A default that names the likelier cause reads as certainty to
the user, and it is the unlikelier cause that most needs the truth.

## A floating dock that landed on the tab bar

The assistant pill sat squarely over the third tab and swallowed taps meant for
it, on every phone-width screen that has a tab bar.

*Why:* it docked to the safe-area inset alone. The safe area describes the
hardware, not the app's own chrome, and this app draws a tab bar above it. The
timers bar had already solved exactly this and its computation was three files
away.

*Now:* the pill adds `controlSizes.tabBar` when a tab bar is actually present —
and only then, because routes without one (onboarding, auth, detail) would
otherwise float the pill off the screen edge.

*The class:* **the safe-area inset is not the bottom of the app.** Anything
docked to the bottom edge has to clear the chrome the app itself mounts there,
and the second widget to learn this should have copied the first.

## An assistant that could talk about the app and do nothing to it

The voice assistant shipped its transport, its session, its registry and its UI,
and answered every single tool call `unavailable_here`. Twenty-three actions
were offered to the model; zero had a handler. It transcribed, it decided, it
issued the command — and nothing happened, on any screen.

*Why:* the registry is deliberately open — screens register what only they can
perform — and nothing anywhere said the set had to be complete. Every gate was
green, because an empty registry is a valid registry.

*Now:* `check:structure` rule U compares the action vocabulary against every
`useAssistantAction` registration and blocks on a word nothing answers. Two
actions the plan invented were deleted rather than implemented — `writeBio`
duplicated `updateProfile`, and `repeat` is something a model does without a
tool.

*The class:* **a registry with no required members is a feature with no
required parts.** When the thing being built is a *set* of capabilities, the
completeness of the set is the requirement, and it needs a check of its own —
the individual pieces all passing says nothing about it.

## A hands-free assistant whose safety gates needed a hand

Every destructive action correctly stopped and asked — publish, delete, share,
attach a photo, accept a refine. None of them could be answered by voice. The
assistant is built for someone whose hands are covered in flour, so "shall I
publish it?" followed by a sheet only a thumb could dismiss was worse than not
asking: it stranded the user mid-task with a modal they could not clear.

*Why:* the confirmations were added as a safety property and reviewed as one.
Nothing about them was wrong in isolation — a `ConfirmSheet` is exactly right —
and the gap only exists in the scenario the feature is FOR, which no unit test
describes.

*Now:* `useAssistantConfirmation` registers a `confirm` / `cancel` pair for as
long as a sheet is open, and every sheet the assistant can raise uses it. The
gate is not weakened: a tool call happens because the user said yes, out loud,
to a question they were just asked about a sheet in front of them — the same
loop as a tap, with a different limb. Registration is scoped to `visible`, so a
stray "yes" with nothing pending answers `unavailable_here`.

*The class:* **a safety gate has to be answerable in the same modality it
interrupts.** Adding a confirmation to a voice flow and leaving it touch-only
does not make the flow safer, it makes it unusable — and the failure is
invisible to every test that does not act out the scenario.

## The action that worked until you visited the screen that also implements it

Opening My Recipes once and going back left "open the lentil soup" answering
`unavailable_here` everywhere, for the rest of the process — even though the
always-mounted assistant pill implements that action from anywhere.

*Why:* the action registry held one handler per key. A screen that implements
an action the pill already implements overwrote it on mount, and on unmount its
cleanup deleted the key. Nothing re-registered the outer handler:
`useAssistantAction`'s effect depends on the action and the registry, neither of
which changes. The one test that existed covered the opposite ordering — a
screen unmounting AFTER its replacement registered — so the normal case, where
the screen underneath stays mounted and should get the action back, was the
untested one.

*Now:* each key holds a stack. `register` pushes and returns a pop that removes
that handler wherever it sits; `run` dispatches to the top. Five actions are
implemented by two screens each, so this was five latent instances of the same
bug.

*The class:* **an override needs a way to hand back what it shadowed.** A
single-slot registry can express "this screen wins now" but not "and the other
one wins again afterwards", and the second half is the one nobody writes a test
for.

## Two confirmations, and the wrong one answered "yes"

On the create screen a user could ask for a refine, then ask to publish, read
the publish sheet, say "evet" — and have the AI's rewrite accepted instead. The
draft was silently replaced, nothing was published, and the model announced a
successful publish because the handler answered `ok`.

*Why:* both sheets registered `confirm`/`cancel` on the same keys, and the
winner was whichever effect re-ran last. Effect order tracks state changes, not
what is drawn on top — the refine proposal arriving after the publish sheet
opened took the word from a modal covering it. The hook's own doc block claimed
"the newest sheet wins, which is the one on top", which was not true and read
as though it had been thought about.

*Now:* a screen offers at most one confirmation at a time and decides which is
pending; the hook documents that as a requirement of its callers rather than a
property it provides.

*The class:* **registration order is not z-order.** Any "the topmost one wins"
claim made by something that cannot see the layout is a guess, and the guess is
wrong exactly when two things are pending — the only case that matters.

## Two ingredients in one breath, one row in the draft

"Add two eggs and 200 g of flour" left the draft holding the flour and a blank
row. The eggs were gone.

*Why:* the model sends both as tool calls in one frame, and the session queues
them so a later call sees what an earlier one did. It does not — not across a
React render. The queue chains microtasks; the re-render for the first
`onAddIngredient()` is a macrotask, so the second handler still read the
pre-render length and both writes landed on the same index. Adding a row and
filling it were two state updates.

*Now:* `onAddIngredient(value)` appends and fills in one update. The "+" button
still calls it with nothing, which is what a person tapping it wants.

*The class:* **serialising async work does not serialise the renders it
causes.** A queue that guarantees ordering between handlers guarantees nothing
about the state they read, and the gap is invisible whenever calls arrive one
at a time — which is every manual test.

## A safety list nothing read

`DESTRUCTIVE_ACTIONS` named the actions the assistant must never take on a
model's say-so, and no code anywhere imported it. `unsave` was on the list and
ran unconfirmed; the file documenting it said the opposite.

*Now:* it is `CONFIRMED_ACTIONS`, `unsave` raises a sheet like the rest, and
`check:structure` rule V fails the build if any member's handler does not
answer `awaiting`.

*The class:* **a declared invariant with no reader is worse than none.** It
reads, in review, exactly like a question that was asked and settled — so the
next person does not ask it either.

## The reconnect that was designed, documented, and never wired

The Live API drops its socket roughly every ten minutes by design, and the plan
answered that with a resumption handle: the server sends one, the client mints
a new token with it, and the conversation continues without paying for setup
and context again. The transport mapped the handle, the token port took it as a
parameter, the event union documented it — and the session store's `switch`
sent `Resumption`, `GoAway` and `Usage` to `default: break`. Nothing ever
supplied the handle. Every voice session died on a timer, silently, and looked
like the socket had failed.

*Why:* the path was built end to end EXCEPT the one line that consumes it, and
every piece that exists is individually correct. `default: break` is also the
right shape for an event union that will grow — it is what stops a server-side
release from breaking the app — so nothing about it reads as unfinished.

*Now:* a `goAway` marks the next close as a handover; the close reconnects on a
freshly minted token carrying the handle, with the microphone and the player
left running so the user hears a pause rather than a stop. `Usage` is kept too:
the whole design is shaped by token cost, and the number that measures it was
being discarded. Four tests cover it, and all four fail without the fix.

*The class:* **a `default` that swallows is invisible to every check.** Ports,
types and mappers all prove a value can travel; none of them proves anyone
reads it. Where a union's variants are the feature, each one wants a test that
asserts something happened — not merely that it type-checks.

## "Stop" during a reconnect opened a session nobody could end

Saying "stop" while the assistant was handing over to a fresh socket tore the
session down — and then, a moment later, opened a new socket anyway. The
microphone was already closed, so nothing was heard; the pill showed idle, so
nothing offered to end it.

*Why:* the reconnect awaits a mint and then a connect, and the user can speak
during either. Both awaits returned into a world where the session they belonged
to no longer existed, and neither checked.

*Now:* every start and every teardown bumps an epoch, and the reconnect
compares it after each await — returning if it changed, and closing the socket
it just opened if the change happened during the connect.

*The class:* **an await is a place the user can act.** Any async sequence that
outlives a user-cancellable operation needs to re-check that it is still wanted
after each suspension, not only before the first one — and the test for it has
to interleave the cancel, which no test of the happy path ever does.

## An optional parameter, and the "+" button pushed an event into a string array

Adding a value parameter to `onAddStep` so the assistant could append a filled
row broke the ordinary button beside it: the "+" is wired `onPress={onAdd}`,
and React Native calls `onPress` WITH the gesture event. Tapping it pushed a
`GestureResponderEvent` into `instructions: string[]`, which rendered as an
object in a `TextInput` and rode into publish.

*Why:* the prop is declared `() => void` at three levels between the button and
the hook, so a handler that accepts a first argument still satisfies every one
of them — TypeScript allows a function of fewer parameters where more are
expected, and this is the mirror of that rule. No test covers the "+" button.

*Now:* the blank append and the filled append are two functions.
`onAddIngredient()` takes nothing and can never receive anything;
`onAppendIngredient(value)` requires it. The hazard is structural rather than
patched at one call site.

*The class:* **never give an optional leading parameter to a function that is
handed to an event handler.** The event arrives in it, the types cannot see it
because fewer-parameter functions are assignable to more-parameter ones, and
the value that lands is an object where a string was expected.

## The innermost screen denied what the outer one could have done

While My Recipes was open, "open the lentil soup" for anything not in the
current tab answered `not_found` — even though the always-mounted handler
underneath can open any recipe by name or id. On the Drafts tab the list it
checked was not even the same collection, so the entire feed was unreachable by
voice from that screen.

*Why:* the registry dispatches to the topmost handler only. The code's own
comment claimed "the feed's handler takes over", which was never true — it read
as a described behaviour rather than an assumption.

*Now:* a handler can answer `notMine` and the registry tries the one beneath
it. A thrown handler does NOT fall through: that is a bug in that screen, and
promoting the one underneath would run the wrong thing and look like it worked.

*The class:* **a comment describing a fallback is not a fallback.** Where one
layer narrows what another could have answered, the narrowing needs a way to
say "not mine" — otherwise the more specific handler silently removes
capability instead of adding it.

## A confirmation on a screen that was not showing it

The create screen registered its publish confirmation regardless of phase,
while the sheet that renders it sits after three early returns. In the prompt,
resuming and generating phases, `publishDraft` opened an invisible confirmation
that still accepted a spoken "yes" — the user agreeing to something they could
not see. The exit and save-error sheets could likewise be on screen while the
refine proposal held the word.

*Now:* every confirmation is scoped to the phase that renders it and to the
absence of any sheet drawn above it.

*The class:* **a confirmation's registration must be conditioned on the same
thing its sheet is.** An early return that skips the render does not skip the
effect, and the gap between them is a gate that accepts answers to a question
nobody was asked.

## "You can keep typing" — into a field that went nowhere

Running out of the daily voice allowance is a normal outcome, and the panel
says so: it offers the text field as the way through. Typing into it wrote the
user's message into the transcript and dropped it. Out of budget there is no
socket, and `sendText` wrote to the socket.

*Why:* the text mode was designed as the fallback and built as a method on the
session. Everything about it worked while a session existed — which is exactly
when it is not needed. The one state it exists for is the one where its
dependency is absent.

*Now:* it is its own port with its own backend endpoint, one request and no
socket. The store uses the socket while a session is live (that turn carries
the conversation's context and a second contextless request would be slower and
dearer) and HTTP otherwise.

*The class:* **a fallback that depends on what it is falling back from is not a
fallback.** Build the alternative path against the absence it exists for, and
test it in that state — the happy path passes either way.

## Every difficulty and every filter would have failed, on Turkish first

`setDraftField difficulty=medium` compared `value.toLocaleUpperCase()` against
`Difficulty.MEDIUM`. On a Turkish device that produces `MEDİUM` — a dotted
capital I — which never matches. `'Italian'.toLocaleLowerCase()` is `ıtalian`,
which never matches the taxonomy key. The app's primary locale is Turkish, so
the devices this was built for are the ones it fails on.

*Why:* locale-aware casing is the careful-looking choice, and it is correct for
the other comparison in the same feature — matching "yoğurt" against a row the
user is reading. The two look identical and are opposite.

*Now:* `machineLower` / `machineUpper` for anything compared against a constant
or a key; `toLocale*` stays only where the text is something a person wrote.

*The class:* **case-fold by what the value IS, not by where the user is.** A
machine constant has no locale; folding it with one turns a comparison into a
coin toss decided by the device's language.

## The same Turkish word, a different trigger on every phone

**Symptom:** an Instagram trigger word typed as "İNDİR" on a phone set to English was stored as "i̇ndi̇r", seven characters with a combining dot after each `i`. It sat beside "indir" as a second word, the match preview missed a capitalised Turkish comment, and each `İ` cost one more character of the 40 allowed (found in the coverage pass, 2026-12-24).

**Root cause:** `DmKeywords` lower-cased with `toLocaleLowerCase()` and no locale. With the device default, `İ` becomes `i` + U+0307. Only a Turkish phone gives a plain `i`, and the backend's `foldText` already folds `İ` first, so the app was the one place that differed.

*Guard:* `dm-keywords-turkish.test.ts` (runs as an English device; fails without the fix). `check:structure` rule BI fails any `toLocaleLowerCase()` / `toLocaleUpperCase()` in `src/` with no locale. **Rule: a case change names its locale, or folds `İ` first; the device default is a different answer per phone.** This is the other half of "case-fold by what the value IS" above: person-written text still needs a fixed rule for `İ`.

## A freshness check that could not see a wrong generator

Two gate rules guarded the generated Siri phrases and Android shortcuts. Each
imported its generator, let it rewrite the files, and compared the output with
itself — so any output was "fresh" by construction. They could detect a file out
of step with the generator and never a generator that was wrong. The rule that
did check meaning walked only `.swift` and `.kt`, so it never read the generated
XML at all. A generator emitting `android:data` with no scheme therefore passed
every gate, and four launcher shortcuts shipped that appeared in the menu and did
nothing when tapped — `aapt2` had proved they were present, which is not the same
as launchable.

*Now:* the meaning rule reads the generated XML alongside the hand-written
native sources and refuses a link with no scheme or an unknown word, verified by
breaking each case.

*The class:* **regenerating a file proves it matches the code that wrote it, and
nothing else.** A freshness check and a correctness check are different
questions, and only one of them has an opinion about whether the output works.

## The gate that was promised in a comment and written nowhere

Two doc blocks on the OS-assistant catalogue told the reader that
`check:structure` enforced their invariants — that a destructive action could
never be marked headless, and that the native sources could not drift from the
vocabulary. Neither rule existed. One invariant was held by a jest assertion and
the other by nothing at all, while the comments read as though both questions
had been settled.

*Now:* rule **W** reads the Swift and Kotlin sources and refuses any `id`,
`action` or deep-link word that is not in the vocabulary it claims to come from;
rule **X** blocks a `CONFIRMED_ACTIONS` word marked headless. Both were verified
by breaking the tree and watching each one fail.

*The class:* **a comment that names a guard is a claim about the build, not a
note about intent.** It is read by the next person deciding whether they may
change that line, and a false one is worse than silence — silence makes them
check.

## Fourteen translations that compile away without a word

The Siri phrase catalogue was generated for every shipped language and the
project's `knownRegions` was still Xcode's default, `(en, Base)`. A localized
resource only compiles for languages the project lists, so thirteen of the
fourteen were generated, copied into the target, discarded at build time, and
Siri would have answered in English on every device. Nothing failed, nothing
logged, and the files were all present on disk. The same shape twice more: a
`values-id` folder is read by Android as the *region* Indonesia rather than the
language, which still uses the 1988 code `in`; and fourteen `.strings` files
registered individually all install to one bundle path, where the last one
copied wins.

*Now:* the plugin reads the shipped languages from `i18n/locales/` and widens
`knownRegions` itself, the language-code table names `in`/`iw`/`ji` where they
differ, the files go in as a variant group, and every claim was checked in the
BUILT artifact — `aapt2 dump resources` for the APK, `plutil` for the `.app`.

*The class:* **a localization that silently falls back is indistinguishable from
one that works, in every place except the one that matters.** Generating the
files proves nothing; only reading them back out of the built artifact does.

## An absent value, rendered as the word "null"

The Android launcher shortcuts are generated from the same catalogue that
describes the Siri intents. One entry — the open-ended one — deliberately has no
action: it carries a sentence for the assistant to interpret. The generator
interpolated it anyway and produced `assistant/run?action=null`, a deep link
asking the registry to run a word called "null".

*Now:* the link carries the catalogue id first and the action only when there is
one, which is also the shape an iOS App Intent writes into its queue — so both
roads feed one `perform` instead of two. Rule W checks that shape and refuses a
link with no id.

*The class:* **a template that interpolates an optional value has already
decided it is mandatory.** The absence has to be handled where the string is
built, because by the time it is a string it looks exactly like a value.

## The fallback that answered with silence

The text mode's failures were written to store state nothing rendered. Offline,
a rejected request, or a rate limit all produced the same thing: the user's
line in the transcript and nothing after it — the exact symptom the mode was
built to remove, reproduced by the mode itself.

*Now:* the panel reads `error` and says so, the send clears it, and the typed
turn runs through the same queue and the same epoch guard as a spoken one — so
two typed commands cannot race, and a reply arriving after sign-out is dropped
instead of appended to the next user's transcript.

*The class:* **an error written to state nobody reads is an error that did not
happen.** Setting it satisfies every review that checks the failure is handled;
only following it to a rendered pixel proves the user learns anything.

| Asistan "Bağlanıyor" der, sonra hiçbir şey olmaz | Minted token soketе hiç geçmiyordu: backend `wsUrl`'i tokensız döndürdü, istemci `credentials.token`'ı hiç okumadı. Bir tarayıcı WebSocket'i header koyamaz, yani kimlik ya query parametresidir ya da hiç yoktur. Kimliksiz soketin el sıkışması TAMAMLANIR, sunucu sonra kapatır — uygulamadan bakınca askıda kalmış bir bağlantıdan ayırt edilemez. | Sahte soket artık açıldığı URL'yi kaydediyor ve üç test kimliği doğruluyor (var mı, mevcut query'ye ekleniyor mu, encode EDİLMİYOR mu — isim `/` içeriyor ve encode edilmişini sunucu reddetti). Testlerin tamamı kimlik hiç kullanılmazken geçiyordu, çünkü sahte URL'ye bakmıyordu. |

| Sessize alınan oturum sekiz saniye sonra kendiliğinden ölüyordu | Sessizlik gözcüsü, sokedin bize karşı sustuğunu fark etmek için var. Sessize alınmış mikrofon hiçbir şey göndermez, dolayısıyla hiçbir şey geri gelmez — ve gözcü, kullanıcının "sesi aç" öneren bir düğmeye bastığı yerde ateşleniyordu. Oturum da gidiyordu, sessize alma durumu da, üstelik hiçbir bildirim olmadan. **Kullanıcının seçtiği sessizlik, toparlanılacak bir sessizlik değildir.** | Sessize alırken gözcü duruyor, açarken yeniden kuruluyor. İki test: sessize alınmış oturum 30 saniye sonra hâlâ canlı, sesi açılmış oturum ise ölüyor (ikincisi olmadan birincisi yanlış sebeple geçerdi — teardown asenkron olduğu için zamanlayıcıyı senkron ilerletmek yetmiyor, `advanceTimersByTimeAsync` şart). |
| Bir bileşen sevk edildi ama uygulamada ona ulaşan yol yoktu | Mini bar yazıldı, testleri yeşildi, kendi doküman bloğu onu "asistanın yaşaması gereken durum" diye tanımlıyordu — ve `setView(Mini)` çağrısı hiçbir yerde yoktu. Paneli kapatan tek düğme oturumu da kapatıyordu. Test paketi yeşil kaldı, çünkü test bileşeni doğrudan mount ediyordu: **bir bileşeni doğrudan kurgulayan test, ona giden yolun var olduğunu kanıtlamaz.** | Panel başlığı küçültme ile kapatmayı ayrı düğmelere böldü; küçültme oturumu canlı bırakıyor. Test, kullanıcının bulacağı erişilebilirlik etiketinden basıp iki geri çağrının karışmadığını doğruluyor. Yeni bir görünüm durumu eklerken sorulacak soru: ona hangi kullanıcı hareketi götürüyor? |

| Sohbet, altındaki ekranın dokunuşlarını yutuyordu | Asistan artık uygulamanın üstünde yüzüyor, arkasında panel yok. Sarmalayıcıya `pointerEvents="box-none"` koymak yetmedi: muafiyet yalnızca sarmalayıcıya işliyor, çocuk hâlâ isabet hedefi — ve o çocuk bir `FlatList`. ScrollView'ün temel stili `flexGrow: 1` olduğu için liste bütün bandı dolduruyor ve **balonlar arasındaki şeffaf boşluklar dahil** her dokunuşu kesiyordu. Gözden kaçmasının sebebi: boş transcript içerik boyutunda bir View döndürüyor, yani tek pass-through durumu tam da test ettiğim durumdu. | Liste turlarına göre boyutlanıyor (`flexGrow: 0` + daralan kapsayıcı), üstündeki boşluğu `pointerEvents="none"` bir ara alıyor. Doğrulama göz kararıyla değil isabet testiyle: `elementFromPoint` boş bantta sayfanın kendi içeriğini, düğmelerde düğmeyi döndürüyor. **Kural: yüzen bir katmanı boş durumunda sınamak hiçbir şey kanıtlamaz.** |

| Mikrofon izni kullanıcıya hiç sorulmadı | İzin `startVoice`'ın **son** adımıydı: token üretimi, soket ve oynatıcı hazırlığı ondan önce geliyordu. Daha erken bir adım düştüğünde izin istemine hiç ulaşılmıyordu — kullanıcı hiç sorulmadan "Bu istek ulaşmadı" görüyordu. Üstüne panel her `Failure`'ı o tek cümleye indirdiği için, on dört katalogda duran `micDenied` cümlesi hiçbir zaman ekrana gelmedi. **Sesli oturumun mikrofonsuz anlamı yok; o halde ilk sorulacak şey odur.** | `MicrophoneInterface.ensureAccess()` ayrı bir adım ve `startVoice`'ın ilk işi; reddedilirse token bile harcanmıyor ve `AssistantDenialReason.MicrophoneDenied` olarak bildiriliyor. Test: reddedildiğinde `calls.mints` boş kalıyor. Ayrıca yerli izin çağrısı `try` içine alındı — kütüphane `currentActivity`'yi zorla açıyor ve uygulama ön planda değilse cevap vermek yerine **fırlatıyor**. |
| Dev derlemesinde hata kendi adını söylemiyordu | `__DEV__` dağıtılan her artefaktta false — dev APK dahil, çünkü release modda derleniyor. Yani gerçek bir derlemeyi denerken hiçbir tanılama görünmüyordu ve iki tur "hata veriyor ama neden bilmiyoruz" ile geçti. | `IS_DEV_BUILD` (varyanttan okunur, `__DEV__`'den farklı) altında panel `Failure.message`'ı satıra ekliyor. **Asla davranış bu bayrağa bağlanmaz** — kullanıcının aldığından farklı davranan bir derleme hiçbir şey kanıtlamaz. |

| Sesli oturum "Audio output could not start: offset must be a finite non-negative number: -1" ile açılmıyordu | Kütüphanenin kendi imzası `start(when = 0, offset = -1)` ve kendi koruması negatif offset'i reddediyor — yani **tiplerinin davet ettiği argümansız çağrı her seferinde patlıyor**. Elle yazılmış bir sahte nesne her argümanı kabul edeceği için hiçbir birim testi bunu göremezdi: doğrulama bizim kodumuzda değil, kütüphanede. | `start` artık iki argümanı da açıkça geçiyor. Test, sahte bir düğüm yerine **kütüphanenin gerçek `start`'ını** kullanıyor (modül dosyası doğrudan require ediliyor; paket kökü Jest'te yerli modül arayıp fırlatıyor) — argümanlar düşerse test, cihazın verdiği mesajın aynısıyla düşüyor. **Kural: bir kütüphane çağrısını, o kütüphanenin kendi doğrulamasına karşı sına.** |
| Webde doğruladım, cihazda çıktı | Platform çiftlerinde tarayıcı `*.web.ts`'i, telefon `*.ts`'i çalıştırır — ortak satır yoktur. Asistanın ses yolunu tarayıcıda üç kez doğruladım; kırılan dosyaya hiç dokunmamıştım. | Yerli yarının artık kendi testleri var (`pcm-player.test.ts`, `microphone.test.ts`). **Kural: tarayıcıda yapılan doğrulama, `*.web.ts` dışındaki hiçbir şey hakkında kanıt değildir** — bir platform çifti gördüğünde hangi yarıyı sınadığını sor. |

| Başlamamış bir oturum canlı görünüyordu | `live` üç ayrı yerde `status !== Idle` diye yazılmıştı, ve `Unavailable` de `Idle` değil. Mint 404/401 döndüğünde panel **yeşil nokta + Sustur + Bitir** gösteriyordu — olmayan bir oturum için, üstelik oturumu başlatan düğmeye dönüş yolu bırakmadan. Emülatörde görüldü; tarayıcıda görülmemişti çünkü orada mint hiç denenmiyordu. | Tek bir `assistantIsLive` var: `Idle` ve `Unavailable` canlı değil, `Connecting` canlı (kullanıcı kurulmakta olan bağlantıyı iptal edebilmeli). Testi her durumu tek tek sabitliyor. **Aynı soruyu üç yerde ayrı ayrı yazmak, üçünün de aynı anda yanlış olmasının yoludur.** |

| Asistan kendi sesini duyup kendine cevap veriyordu | Telefon tezgâhta, hoparlörden çıkan ses mikrofona geri giriyor; model kendi cümlesini kullanıcının yeni komutu sanıp cevaplıyor ve bu sonsuza kadar sürüyordu. Kütüphanenin oturum ayarları **yalnızca iOS** (`iosMode`, `iosCategory`…), yani Android'de akustik yankı bastırmayı JS'ten açmanın yolu yok. | Kuyruğa alınan sesin süresi hesaplanıyor ve o bitene + kısa bir kuyruk payına kadar mikrofon **hiçbir şey göndermiyor**; kesme geldiğinde kuyruk boşaldığı için anında açılıyor. Bedeli: asistan konuşurken sesle sözünü kesmek çalışmıyor (Sustur ve Bitir çalışıyor) — kendi kendine konuşan bir oturumu zaten kesemezdin. **Kural: yankı bastırma yoksa, konuşurken dinleme.** |
| Duraklarsan oturum sessizce ölüyordu | `SILENCE_TIMEOUT_MS = 8_000` idi. Live API kimse konuşmazken hiçbir şey göndermez, yani yemek yaparken doğal olan her duraklama — adımı okumak, buzdolabına gitmek — ölü soketten ayırt edilemiyordu. Emülatörde görüldü: bağlandı, sekiz saniye sonra hiçbir açıklama olmadan yok oldu. | 90 saniye (sınırsız olamaz: açık oturum heartbeat ile günlük hakkı yiyor) ve süre dolunca transcript'e "Durdu" rozeti düşüyor — sessizce kaybolmuyor. |
| Hatadan sonra başlatma düğmesi ilk basışta çalışmıyordu | Hem kanca hem mağaza "Idle mi?" diye soruyordu; başarısız oturum `Unavailable` bırakıyor, o da Idle değil — dolayısıyla ilk basış **durdurma** çağırıyordu. Kullanıcı aynı düğmeye iki kez basmak zorundaydı. Emülatörde sayarak görüldü: tek dokunuşta 0 istek, ikincisinde 1. | İkisi de `assistantIsLive` soruyor. **Aynı soruyu iki katmanda ayrı ayrı yazmak, ikisinin de aynı anda yanlış olmasının yolu.** |
| Asistan giriş ekranında görünüyordu | Kök yerleşimde bir kez mount ediliyor ve rotaya bakmıyordu. Şifre yazamayacağı bir ekranda durup yazacakmış gibi görünüyordu. | `useAssistantIsOffered`: onboarding/login/register/forgot-password/verify-code'da hiç render edilmiyor, her biri testli. |
| Şef düğmesi akışın filtre düğmesini örtüyordu | İkisi de sağ alt köşede, aynı yükseklikte. Asistan uygulama geneli olduğu için ekranın kendi yüzen kontrolünden habersizdi. | `useAssistantFloatingClearance` — `useTabBarState` ile aynı desen: yol bazlı. Emülatörde görsel olarak doğrulandı. |

| Ses çıkışı, cihazın çalışmadığı bir hızı dayatıyordu | Bağlam `new AudioContext({ sampleRate: 24000 })` ile açılıyordu — modelin gönderdiği hız. Android'in ses HAL'ine çalışmadığı bir hızı sormak; kabul edebileceği, sessizce reddedebileceği ya da **çökebileceği** bir istektir. Bir Xiaomi'de `libaudioclient.so` içinde SIGSEGV bildirildi (sembolsüz, o yüzden kanıt değil güçlü şüphe). Yanında yatan gerçek hata: `createBuffer(..., context.sampleRate)` 24 kHz örnekleri bağlamın hızıyla etiketliyordu — **sadece bağlamı zorla eşitlediğimiz için doğru çalıyordu**; cihaz başka bir hız verse ses yanlış hızda çalardı. | Bağlam donanımın istediği hızda açılıyor, örnekler `resample` ile ona uyduruluyor (mikrofon yolunun zaten kullandığı fonksiyon) ve tampon gerçek hızıyla etiketleniyor. Test bağlamı bilerek 48 kHz: 2400 örnek girip 4800 çıkıyor. **Kural: yerli ses katmanına bir yapılandırma dayatma — ne verdiğini sor ve ona uy.** |

| Bağlanırken "Bitir"e basmak hiçbir şey yapmıyordu | `startVoice` beş şeyi `await` ediyor ve hiçbirinden sonra oturumun iptal edilip edilmediğine bakmıyordu. `Connecting` bilerek canlı bir durum (kullanıcı kurulmakta olan bağlantıyı iptal edebilsin diye), yani Bitir ekranda. Basıldığında `teardown` henüz açılmamış şeyleri kapatıyor, sonra `startVoice` kaldığı yerden devam edip **soketi açıyor, mikrofonu açıyor, faturalandırmayı başlatıyor**. Üstelik `heartbeat` tek değişken olduğu için üst üste binen iki başlatma, birincinin zamanlayıcısını asla temizlenemez hale getiriyordu. | `epoch` ilk `await`'ten önce artırılıyor, `startedAt` yakalanıyor ve beş noktanın her birinde `abandoned()` kontrolü var; her iptal o ana kadar açılanı çıkış-önce sırasıyla bırakıyor. Koşum her adımı ayrı ayrı askıda tutuyor — **temizlik kodu içeren dört nokta daha önce hiçbir testte çalışmıyordu**, yani yanlış bırakma sırası yeşil geçerdi. |
| `connect` sonsuza kadar bekleyebiliyordu | Yalnızca `Ready`, hata veya kapanma ile sonuçlanıyordu; açılıp sonra susan bir soket promise'i süresiz asılı bırakıyordu — bu sabah başladığımız semptomun ta kendisi. Mikrofon ondan **sonra** açıldığı sürece bedeli yoktu; sıralamayı düzeltip mikrofonu öne aldığımda bu, **açık ve kayıt yapan bir mikrofonun süresiz tutulması** oldu: kayıt göstergesi yanıyor, sessizlik gözcüsü henüz kurulmamış, hiçbir şey saymıyor. | 15 saniyelik sınır, `NetworkFailure` ile sonuçlanıp soketi kapatıyor. **Ders: bir cihazı soketin önüne almak, soketin sınırsız beklemesini cihaz sızıntısına çevirir.** |
| Webde mikrofonu reddetmek "istek ulaşmadı" diyordu | Reddi **nerede olduğuna** göre ayırt ediyordum: yerlide istem `ensureAccess`'te olduğu için `start`'ta düşen her şey başka bir sebep demek. Webde öyle değil — tarayıcı önceden sormaya izin vermez, istem `getUserMedia`'nın içindedir. Yani Block'a basan kullanıcıya ağ hatası tekrar denetiliyordu ve `micDenied` o platformda tamamen ulaşılamaz olmuştu. | Ret artık **türüyle** tanınıyor: `FailureCode.Forbidden`. Tarayıcının `NotAllowedError`/`SecurityError`'ı buna eşleniyor. `microphone.web.ts`'in ilk testleri de bununla geldi — o dosyanın hiç testi yoktu ve tarayıcıda yaptığım her doğrulama tam olarak orayı çalıştırıyordu. |

| Asistanın her cevabı kelime kelime ayrı baloncuk oluyordu | Transkripsiyon **akış halinde** gelir; her parçayı yeni satır olarak eklemek tek bir cümleyi "Baklava" / "yapay" / "zeka" / "tarafından" diye bir sütuna çeviriyordu. Konuşmanın akıcı görünmemesinin büyük kısmı buydu. | Aynı konuşan tarafın parçaları açık satıra ekleniyor; sıra `turnComplete`, konuşanın değişmesi ya da kesilme ile kapanıyor. Parçalar kendi boşluklarını taşıdığı için geldiği gibi birleştiriliyor. Bu arada olayın `final` alanının **hiçbir zaman true olmadığı** ortaya çıktı — mapper her yerde false yazıyordu, hiçbir üretim kodu okumuyordu ve testler true geçerek uygulamanın ulaşamayacağı bir durumu sınıyordu. Alan silindi: **kimsenin sağlamadığı bir garantiyi belgeleyen alan, yokluğundan daha kötüdür.** |

| Asistanın "hangi ekrandaysan oradan çalış" yedeği, kullanıcının zaten durduğu ekranın ikinci kopyasını açıyordu | Yedek, kayıt defterinin normal yığınına konmuştu ve "en dışta" olması yalnızca React'in efekt sırasının tesadüfüydü: çocuklar ebeveynlerden **önce** boşaltılır, yani kökle aynı commit'te mount olan bir ekran önce kaydoluyor ve yedek en içe düşüyordu. Uygulama doğrudan o ekrana açıldığında (web yenilemesi, bildirim, derin bağlantı) yedek önce cevap veriyor, zaten açık olan ekranı tekrar push ediyordu — geri tuşu artık oradan çıkmıyor. | Kayıt defterinde ayrı bir **yedek katmanı** var; yığın tükendikten sonra bakılıyor, yani "en son" mimari olarak doğru, bir layout dosyasındaki satır sırasına bağlı değil. **Kural: görünmez bir davranışı, birinin z-order için değiştirebileceği bir satıra dayandırma.** |
| Var olan bir şey istendiğinde yenisini uyduruyordu — ikinci kez | "Aynısını üret"i tariflerde düzelttim, aynı commit'te taslaklarda geri getirdim: taslak eylemleri oluşturma ekranına haritalanmıştı ve o ekran varışta **yeni boş bir taslak** yapıyor. Yani akıştan "iki yumurta ekle" demek, boş bir editör açıp içine iki yumurta koyuyordu. | Öznesi olmayan hiçbir eylem haritada değil. **Ölçüt: eylemin öznesi zaten var mı?** Profil bir tane, ayarlar bir tane, bildirimler bir tane — oraya gidip yapmak, kullanıcının parmağıyla yapacağının aynısı. Taslak ve tarif eylemlerinin öznesi seçilmeden yoktur, ve onu yaratmak bir tahmindir. |

| Asistana yazarak sorunca 10 saniyede "Bu istek ulaşmadı" diyordu | Yazma yolu `DEFAULT_REQUEST_TIMEOUT_MS` (10 sn) kullanıyordu — oysa bu bir **model çağrısı**, veritabanı sorgusu değil. Repoda tam bunun için `AI_REQUEST_TIMEOUT_MS` (90 sn) zaten vardı ve bu çağrı onu hiç istememişti. İstek yanıt gelmeden iptal ediliyor, ekran ise asistanın hâlâ üzerinde çalıştığı bir soru için "ulaşmadı" diyordu. | İstek AI zaman aşımını açıkça istiyor; testi hem bunu hem de o değerin düz bir sorgudan belirgin şekilde uzun olduğunu sabitliyor. **Kural: bir modelden cevap bekleyen çağrı, bir tablodan cevap bekleyen çağrıyla aynı sabrı paylaşmaz.** |

| Asistan "Aradı · baklava" diyordu ama webde hiçbir şey aramıyordu | Arama, akışı `?q=` ile açıyor ve o parametre ekranın **kendi** `search` state'ine yazılıyordu. Ama aynı dosyada tek satır var: `const effectiveSearch = isWebShell ? webSearchQuery : search;` — yani webde okunan alan üstteki ortak başlığın alanı. Parametre okunmayan yere yazılıyor, işleyici başarı döndürüyor, transcript'e "Aradı" rozeti düşüyor ve akış hiç kımıldamıyordu. **Bir işleyicinin `ok` dönmesi, işin görüldüğü anlamına gelmez.** | Parametre iki alana da yazılıyor; hangisinin okunacağını kabuk belirler. Test, web alanına yazıldığını sabitliyor ve düzeltme olmadan düşüyor. Arama da `push` yerine `navigate` kullanıyor — kullanıcı zaten akıştayken push, yalnızca sorgusu farklı ikinci bir kopya yığıyordu. |

| Arka arkaya söylenen iki şey tek baloncukta birleşiyordu | Baloncuk birleştirmesi turu yalnızca `turnComplete`, konuşanın değişmesi ve kesilmeyle kapatıyordu. Araya cevap girmeyen iki söyleyiş arasında hiçbir olay yok, dolayısıyla ikisi birleşip "…ekrandakiEkrandaki ilk tarif" diye okunuyordu. API bir turun içinde sınır işaretlemiyor. | Parça akışında 1,2 saniyelik boşluk turu kapatıyor — bir söyleyişin parçaları kesintisiz gelir, bu yüzden **duraklamanın kendisi tek sınırdır**. İki test: boşluktan sonra yeni baloncuk, parçalar akarken tek baloncuk. |

| Asistanın eylemleri, o ekranda anlamlı olmadıkları hâlde kayıtlıydı | Oluşturma ekranı taslak eylemlerini **prompt fazında da** kaydediyordu. Orada editör yok: "iki yumurta ekle" kullanıcının göremediği bir nesneye yazıp başarı diyordu, `publishDraft` ise onay sayfası açılacakmış gibi `awaiting` dönüyordu — ama o fazda sayfa hiç render edilmiyor, dolayısıyla kullanıcının söylediği "evet" hiçbir şeye çarpmıyordu. Aynı dosyadaki iki onay zaten `isPreview` ile korunuyordu; eylemlerin kendisi korunmuyordu. | `useAssistantAction` artık bir `isEnabled` alıyor ve taslak eylemleri onaylarla aynı koşula bağlı. **Kural: bir eylem, o ekranda anlamlı olduğu sürece kayıtlı olmalı — "ekran açık" ile "eylem anlamlı" aynı şey değil.** |
| "İkinciyi aç" hata ekranına götürüyordu | Akıştaki `openRecipe` yalnızca ada göre eşleşiyor, eşleşmezse argümanı **id sanıp** deniyordu. "2" hiçbir tarif adına uymadığı için `/recipes/2` açılıyor ve var olmayan tarif ekranına düşülüyordu. | Sıralı referansı zaten çözen `rowAt` kullanılıyor, ve id denemesi yalnızca gerçekten id'ye benzeyen argümanlar için yapılıyor. Eşleşme yoksa "bulunamadı" — açılamayacak bir sayfayı açmaktan iyidir. |
| Zamanlayıcıyı durdurmak yalnızca tarif ekranında çalışıyordu | Zamanlayıcı çubuğu **uygulama geneli** mount ediliyor ve üstünde duraklat/durdur düğmeleri var; ama eylemler yalnızca tarif detayında kayıtlıydı. Ocakta bir şeyle akışa yürüyüp "zamanlayıcıyı duraklat" demek, düğmesi ekranda dururken `unavailable_here` alıyordu — özelliğin var olma sebebi olan an. | Kontroller pill'de, yani çubukla aynı ömürde kayıtlı. Tek zamanlayıcı varken isim gerekmiyor, birden fazlaysa ada/sıraya göre seçiliyor, hiç yoksa **durdurmadığı bir şeyi durdurdum demiyor**. |
| Modal kapanırken karartma da panelle birlikte aşağı kayıyordu | Sunum `Modal`'ın kendi `animationType="slide"`'ına bırakılmıştı ve o, arka plan dâhil **tüm pencereyi** kaydırır. Kapanışın beşte bir saniyesi boyunca uygulama görünüyor ama üstünde geri çekilen bir gölge duruyordu. Karartma tek bir soruyu yanıtlar — "bu ekranın önünde bir şey var mı" — ve cevap hayır olduğu anda çizilmeyi bırakmalıdır. | Pencerenin animasyonu kapatıldı (`animationType="none"`); panel kendi yüksekliği kadar yol alıyor, karartma yalnızca **açılışta** beliriyor ve kapanışta aynı karede sıfırlanıyor. Panel çıkışını tamamlayana kadar `Modal` mount kalıyor. **Kural: bir katmanın animasyonu, o katmanın anlamına ait olmalı — pencereye devredilen animasyon her şeyi aynı anda taşır.** |
| Karanlık modda açılış ekranı beyazdan siyaha atlıyordu | `Theme.AppCompat.DayNight` karanlık modda neredeyse siyah bir `windowBackground` boyar ve native splash devredip React Native ilk kareyi çizene kadar kullanıcının baktığı pencere odur — emülatörde bundle beklenirken bir dakikadan uzun ölçüldü. `app.json`'da `expo.backgroundColor` yoktu; olsa bile prebuild yalnızca `values/` yazar ve gece override'ı stilin tamamını değiştirdiği için gündüz temasındaki her item düşerdi (`statusBarColor` ve `navigationBarColor` şeffaflığı dâhil — bunlar zaten sessizce kayboluyordu). | `expo.backgroundColor: #F5F5F4` + gece `AppTheme` gündüzdeki bütün item'ları yineliyor. **Üretilen artefakt kontrol edildi**, config değil: `values/colors.xml`'de `activityBackground`, iki `styles.xml`'de de `android:windowBackground`, iOS `Info.plist`'te `RCTRootViewBackgroundColor`. **Kural: bir Android stil override'ı stilin tamamını değiştirir — eklemek için önce hepsini yinele.** |
| Yazılan bir soru "bu istek ulaşmadı" ile dönüyordu | Google `generateContent` için 503 "high demand" veriyordu ve `GeminiAssistantResponder` tek deneme yapıp pes ediyordu. Dev kutusunun bir öğleden sonrasındaki loglarda beş adet `assistant_message_rejected` (hepsi 503) ve bir zaman aşımı var; her biri kullanıcının cümlesini yazıp ekranın "gitmedi" demesini izlemesiyle bitmiş, oysa tekrar sormak işe yarayacaktı. | Geçici olanlar (429/500/502/503/504, ağ hatası, boş cevap) havuzdan yeni anahtarla üç kez deneniyor; kalıcı olanlar (400/403) denenmiyor — aynı cevabı üç kez almak kullanıcıyı sadece bekletir. Üç deneme, uygulamanın 90 sn'lik AI bütçesine sığıyor. |
| Duran orb "animasyon yok" gibi görünüyordu | Halka, yörünge ve dalga formunun tamamı **canlı oturuma** ait ve doğru olarak başka zaman çizilmiyor. Geriye kalan tek hareket 5 saniyede 3 piksellik bir sürüklenmeydi: bu yavaş bir animasyon değil, durağan bir görüntüdür. Ses bağlanamayınca (yukarıdaki 503) ekranda hiç hareket kalmıyordu. | Nefes 7 piksele ve 2,8 saniyeye çekildi, üzerine %2,5'lik bir ölçek nabzı eklendi; konuşurken ölçek yine seviyeyi gösteriyor, çünkü o daha bilgilendirici. **Kural: algı eşiğinin altındaki bir animasyon, olmayan animasyondur.** |
| Kullanıcı konuştuktan sonra hiçbir şey olmuyormuş gibi görünüyordu | Bir söyleyişin bitmesiyle cevabın ilk sesi arasında store **hiçbir durum değiştirmiyordu**: pill "dinliyor" demeye devam ediyor, dalga formu düz duruyordu. Kullanıcı cevap üreten bir modeli ölmüş bir oturumdan ayırt edemiyor — ekran görüntüsünde üst üste üç söyleyiş var, sonuncusu "Duyabiliyor musun?". Protokolde "sıra sende" diye bir olay yok; tek işaret, söyleyişi bitiren duraklamanın kendisi. | Yeni bir `Thinking` durumu (`Working`'den ayrı: orada **uygulama** görünür bir iş yapıyor, burada hiçbir şey yapmıyor, modeli bekliyor) — söyleyişi kapatan 1,2 sn'lik boşlukta giriliyor, ama yalnızca `Listening`'den, yoksa gelmiş bir cevabın üstüne geri adım atardı. Ayrıca 12 saniyelik bir tavan: cevap gelmezse `Listening`'e dönüp "ulaşmadı" diyor. **Kural: kullanıcının beklediği her aralığın bir durumu olmalı — durum değişmiyorsa ekran susuyordur.** |
| "Filtreleri temizledim" diyordu ama hiçbir şey temizlenmiyordu | İşleyici, önce `activeFilterCount === 0` diye bakıp erken dönüyordu. İki ayrı şekilde yanlış: (a) o sayı **çipleri** sayar, arama kutusunu değil — yalnızca aramayla daraltılmış bir akış "temizlendi" diye rapor ediliyor, ekranda hiçbir şey kımıldamıyordu; (b) sayı bir **önceki render**'dan okunur, dolayısıyla aynı turda uygulanmış bir filtre için de sıfırdır. Kullanıcıya söylenen ile ekrandaki durum ayrışıyordu. | Temizleme koşulsuz ve **aramayı da** kapsıyor: `onClearAllFilters` filtreleri ve sorguyu tek `reload` ile boşaltıyor (ayrı ayrı temizlemek iki istek çıkarıyor ve eskisi ikinci gelirse akış cevaplamayan satırları saklıyordu). `removeFilter search=` ile arama tek başına kaldırılabiliyor. **Kural: bir turda değişen state'ten okunan sayı, o turun kararını veremez.** |
| Profili düzenle ekranında asistan alanları dolduruyor ama kaydedemiyordu | Ekran yalnızca `updateProfile` kaydediyordu ve o da yalnızca alana yazıp `awaiting` dönüyordu — "kaydet" ise `unavailable_here` alıyordu. Elleri hamurlu biri için yapılmış bir asistan, tek işi Kaydet düğmesi olan ekranda o düğmeye basamıyordu. | Ekran `save` (ve soruya cevap olarak `confirm`/`cancel`) kaydediyor; hepsi başlığın kendi `onSave`'ini çağırıyor. `onSave` artık **ne yaptığını** dönüyor ve form değerlerini bir ref'ten okuyor: alan yazma + kaydet aynı turda arka arkaya çalışır ve React araya render etmez — render'ın değerini kaydetmek eski adı kaydedip "oldu" demek olurdu. Ekran satırı `unsaved=yes|no` taşıyor. |
| "Aşağı kaydır" çoğu ekranda çalışmıyordu | `scroll` yalnızca akış ve tarif detayı tarafından kaydedilmişti; uygulamanın en uzun listeleri (Oluşturduklarım, bildirimler, ayarlar, profil) hiç cevap vermiyordu — kullanıcı kaydırma çubuğuna bakarken `unavailable_here`. Ayrıca aynı hedef aritmetiği iki ekranda ayrı ayrı yazılmıştı, iki ayrı 0.85 sabitiyle. | Tek `useAssistantScrollable`: ref + offset takibi + `scroll` kaydı; ekran onu listesine `{...scrollable}` diye yayıyor (Oluşturduklarım'ın dört dalı da dâhil). `ScreenContainer scrollable` olduğunda kendi kendine kaydoluyor. Aritmetik ve adım oranı tek dosyada (`scroll-tuning.ts`), testi yönleri tek tek sabitliyor. |
| "Kaydetmek istemiyorum" dendiği hâlde taslak kaydedilmiş kalıyordu | Çıkış sayfası üç cevaplı bir soru ve asistanın cevaplayabildiği tek sayfa **o değildi**. "Çık" genel `goBack`'e gidiyor, o da `router.back()` çağırıyordu: soru hiç sorulmadan ekrandan çıkılıyor, otomatik kaydetmenin yazdığı taslak Tariflerim'de duruyordu. | Oluşturma ekranı kendi `goBack`'ini kaydediyor — kapatma düğmesinin ta kendisi — ve soru açıldıysa `awaiting` dönüyor. Sayfa açıkken `confirm`/`save` taslağı kaydedip çıkıyor, `cancel` **atıyor**: silme yalnızca üstünde "Vazgeç" yazan sayfa kullanıcının önündeyken erişilebilir. **Kural: bir ekranın çıkış sorusu varsa, geri gitmek o sorudan geçmeli.** |
| Asistan "yalnızca tümünü okundu yapabiliyorum" diyordu | Bildirimler ekranı yalnızca `markAllRead` kaydediyordu; tek satırı okundu yapmak sözlükte yoktu. Üstelik ekran içeriğini de tanımlamıyordu, yani "ikincisini" diyecek bir referans bile yoktu. | `markRead` sözlüğe eklendi ve ekran onu `rowAt` ile çözüyor (sıraya ya da kullanıcının söylediği ada göre); ekran satırı satırları ve okunmamış sayısını taşıyor. Zaten okunmuş bir satır istek çıkarmadan başarı dönüyor. Modelin kelimeyi öğrenmesi için backend'deki action enum'ı da güncellendi. |
| Prompt ekranındaki "taslağına devam et" kartına sesle basılamıyordu | `openDraft` yalnızca Tariflerim'in taslaklar sekmesinde kayıtlıydı. Kartı gösteren ekran — kullanıcının "taslağıma devam et" dediği yer — o eylemi hiç cevaplamıyordu. | Prompt fazı kartı varken `openDraft` kaydediyor; argüman verilmezse tek taslağı sürdürüyor, başka bir ad söylenmişse `notMine` ile dışarı devrediyor. Ekran satırı `resumable=<ad>` taşıyor, böylece model sürdürülecek bir şey olduğunu biliyor. |
| Bir sayfa, kendisinin cevaplanıp cevaplanamayacağına karar veren koşulun içindeydi — iki kez | (1) Oluşturma ekranının `goBack`'i koşulsuz kayıtlıydı: yayınlama onayı ekrandayken "çık" denince çıkış sayfası **onun altında** açılıyor, `exitOrErrorOpen` true olduğu için yayınlama onayının evet/hayır'ı iptal ediliyor ve `cancel` taslağı **silmeye** bağlanıyordu — kullanıcı "Yayınlansın mı?" sayfasına bakarken sesli bir "hayır" işini siliyordu. (2) Bunu düzeltirken `assistantPublishOpen`, yayınlama onayının **kendi** koşulunun (`publishOpen && !exitOrErrorOpen`) değillediği değere kondu: koşul artık hiçbir durumda sağlanamıyor, yani yayınlama onayı sesle hiç cevaplanamıyordu. Aynı hata, bir satır ötede, ters yönde. | Üç boole ifadesi bir ekran dosyasından çıkıp saf bir fonksiyona taşındı (`assistantSheetGates`) ve testi her kapıyı tek tek sabitliyor — "açık olan sayfa kendi kapısında yer almaz" artık okunarak değil çalıştırılarak doğrulanıyor. **Kural: bir koşulun içine, o koşulun hakkında olduğu şeyi koyma; ve karşılıklı dışlama mantığı bir bileşenin gövdesinde saklanamayacak kadar kolay bozulur.** |
| Cihaz teşhisi, var olmayan iki alanı okuyup üçüncüsünde kullanıcının adını gönderiyordu | `Constants.isDevice` ve `Constants.nativeBuildVersion` doğru isimler gibi duruyor ama `expo-device` ve `expo-application`'a ait — ikisi de bu uygulamanın bağımlılığı değil, yani gerçek cihazda ikisi de `undefined`: "gerçek donanım mı" her telefonda **simulator** cevabını veriyor, build numarası hep `unknown` oluyordu. Testin kendisi bu iki alanı mock'ta **uydurduğu** için yeşil kalıyordu. Üstelik iOS'ta model için `Constants.deviceName`'e düşülüyordu; o da `UIDevice.name`, yani çoğu telefonda "Ali'nin iPhone'u" — modülün "kimseyi tanımlamaz" diyen sözleşmesine rağmen her açılışta bir ismi crash konsoluna gönderecekti. | Yalnızca uygulamanın **beyan ettiği** paketlerin gerçekten yayınladığı alanlar okunuyor (`Constants.platform.ios.model` / `buildNumber`, `platform.android.versionCode`); donanım alanı kaldırıldı. Test artık gerçek `expo-constants` yüzeyinden kurulu ve profildeki **hiçbir değerin** cihaz adını içermediğini tek tek doğruluyor. **Kural: sabit bir yanlış cevap veren alan, olmayan alandan kötüdür — ve bir mock, olmayan bir API'yi var gibi göstermeye yarayan en kolay araçtır.** |
| Asistan çoğu sayfada hâlâ kaydıramıyordu — ekranlar `useAssistantScrollable`'ı benimsememişti | Benimsememenin nedeni unutkanlık değil **maliyet**ti: `useAssistantAction` → `useStores` provider yoksa throw ediyor, paylaşılan test harness'ı (`renderComponent`) ise yalnızca tema + safe-area sağlıyordu. Yani bir ekrana "asistan burayı kaydırabilsin" demek o ekranın bileşen testlerini kırmızıya çeviriyordu; 16 sayfanın 11'i sessizce vazgeçmişti. Hata scroll kodunda değil, onu benimsemenin bedelindeydi. | Harness varsayılan olarak `StoresProvider` + taze `AssistantActionRegistry` veriyor (kendi provider'ını saran suite'ler iç provider kazandığı için etkilenmiyor), böylece benimseme bedava. Üstüne `check:structure` **kural X**: `app/<segment>/` altında dikey bir scroller varsa o sayfadaki *herhangi* bir dosya scroll kaydetmeli — soru dosyaya değil **sayfaya** soruluyor, çünkü tek ekran listesini body/ ve items/ arasında bölüyor ve ağaçta üç ayrı wiring deseni var (vm callback, prop olarak `AssistantScrollableProps`, `ScreenContainer scrollable`). Asistanın hiç açılmadığı sayfalar (login, register, onboarding…) `CLOSED_TO_ASSISTANT`'tan **türetiliyor**, elle yazılmıyor. **Kural: bir yeteneği benimsemenin bedeli kırmızı bir suite ise, o yetenek benimsenmez — önce bedeli kaldır, sonra unutmayı yasakla.** |
| Ana sayfada "aşağı kaydır" hiçbir şey yapmıyordu ama asistan "kaydırdım" diyordu | Akış beş dala ayrılıyor (hata / geniş layout / yükleniyor / arama sonuçları / normal liste) ve `ref={vm.listRef}` **yalnızca sonuncusunda** bağlıydı. Ref ayrıca `useAnimatedRef<Animated.FlatList>` olarak tiplenmişti — diğer dalların yüzeyleri `ScrollView` ve başka bir `FlatList`, yani o tiple **bağlanamazlardı bile**. Üstüne `listRef.current?.scrollToOffset(...)` optional-chain'i null'ı yutuyor, `moveTo` `void` dönüyor ve `useAssistantScroll` koşulsuz `{ ok: true }` veriyordu: eylem hiç başarısız olamıyordu, dolayısıyla başarısı da hiçbir şey ifade etmiyordu. | `moveScrollTo` **boolean** dönüyor ve `scroll` bir şey kımıldamadıysa `nothing_to_scroll` cevaplıyor. Ref, üç liste sınıfının paylaştığı geniş şekli kabul eden bir **callback ref**'e (`attachList`) çevrildi ve geniş layout feed'i ile arama overlay'ine de bağlandı; `useAnimatedRef` kaldırıldı, çünkü onu okuyan hiçbir worklet yoktu. Tip değişikliği (`=> void` → `=> boolean`) iki bespoke çağıranı da derleme anında yakaladı. **Kural: başarısız olamayan bir eylemin başarısı bilgi taşımaz — "yaptım" diyen her handler, yapamadığını da söyleyebilmeli.** |
| Asistan mutfak seçemiyordu | Taksonomi eşleştirmesi adı `machineLower` ile katlıyordu, o da düz `toLowerCase`. Türkçede `'İtalyan'.toLowerCase()` bir `i` + **U+0307 BİRLEŞEN NOKTA** üretir: sekiz kod noktası, konuşulan `'italyan'` ise yedi. Yani adı `İ` ile başlayan her mutfak (İtalyan, İspanyol, İskandinav) ekranda kullanıcının gözünün önünde dururken `unknown_cuisine` cevabı alıyordu. `rowAt` ve mutfak arama kutusu aynı hatanın **aynadaki** hâlindeydi: `toLocaleLowerCase` bir Türkçe cihazda `'Italian'`ı `'ıtalian'` yapıyor. | Tek bir `foldForMatch`: NFD ayrıştır, birleşen işaret aralığını at, küçült, noktasız ı'yı i'ye çevir. Üç eşleştirme yerinde de kullanılıyor. Makine sabitleri (taksonomi key'leri, zorluk enum'ları) bilerek `machineLower`'da kaldı — ASCII'ler ve katlamak iki farklı key'i çakıştırabilir. **Kural: insanın söylediği metni makine sabitiyle aynı fonksiyonla katlama; Türkçe'de `toLowerCase` ve `toLocaleLowerCase` ters yönlerden ikisi de yanlış.** |
| "Beğen" ilk seferde çalışmıyordu ama asistan "beğendim" diyordu | `likesStore.toggle` ilk satırda `if (!current \|\| current.isLoading) return ok(undefined)` yapıyordu: çevirecek bir durum yoksa **hiçbir şey yapmadan başarı** dönüyor. Detay fetch'i beğeni durumunu henüz yayımlamadıysa ilk "beğen" boşa gidiyor, asistan başarı bildiriyor; fetch bitince ikinci deneme çalışıyor. Kaydetmede de aynısı: yüklenmemiş `savedIds` her tarif için "kayıtlı değil" der, o yüzden hiç gerçekleşmemiş bir *kaydı kaldırma* başarı olarak raporlanıyordu. | Asıl kusur şuydu: asistan **mutlak** bir sonuç söylüyor ("beğen"), elindeki tek API **göreli** bir toggle. Store'a `setLiked(recipeId, wanted)` eklendi; durum yüklenmemişse `ConflictFailure` dönüyor, asistan da `not_ready` diyor ve model tekrar deniyor. Kaydetmede guard yalnızca yalan söyleyen yöne (kaldırma) kondu — kaydetme yönünde "bilinmiyor"u "kayıtlı değil" saymak zaten istenen işi yaptırıyor. **Kural: bir eylem mutlak bir sonuç istiyorsa API de mutlak olmalı; "çevirecek bir şey yok" ile "yapacak bir şey yok" aynı cevap değildir.** |
| Ana sayfada "şunu beğen" tarifin detayına gidiyordu | Liste beğenisi bilerek tarif ekranına gidiyordu, gerekçesi dosyada yazılıydı: "kartta beğen kontrolü yok, listeden beğenmek ekranın gösteremeyeceği bir başarı olurdu." Gerekçe zamanla **olgusal olarak yanlışlaştı** — `RecipeCard` animasyonlu bir kalp render ediyor ve `onLike` bağlı. Geriye kalan tek şey, kullanıcıyı okuduğu ekrandan alıp götüren bir sapmaydı. | Beğeni yerinde yapılıyor, kartın kalbinde görünüyor, navigasyon yok. Onay gerektirenler (kaydı kaldırma, silme) tarif ekranına gitmeye devam ediyor, çünkü soran sayfa orada. **Kural: bir gerekçenin dayandığı olgu değişince gerekçe de düşer — yorumda yazılı olması onu doğru tutmaz.** |
| "Taslaklar listeniz burada" deyip taslaklara gitmiyordu | My Recipes tab'ı `useState(() => parseTabParam(params.tab))` ile kuruluyordu. Lazy initializer **yalnızca ilk mount'ta** çalışır ve bu ekran bir sekme, yani mount kalıyor: ilk ziyaretten sonra `?tab=drafts` ile navigate etmek parametreyi değiştiriyor ama state'i değiştirmiyordu. `router.navigate` gerçekten başarılıydı, o yüzden asistan doğru şeyi söylüyordu — hareket etmeyen ekrandı. | Parametre **değiştiğinde** yeniden okunuyor. Ham parametreye göre anahtarlandı, parse edilmiş sekmeye göre değil: kullanıcı Kaydedilenler'e kendi dokunduğunda `params.tab` değişmez, dolayısıyla efekt tetiklenmez ve dokunuşu geri almaz. **Kural: mount kalan bir ekranda route parametresi bir başlangıç değeri değil, bir girdidir.** |
| Sihirli sayılar koda sızmaya devam ediyordu | CLAUDE.md rule 5 sihirli değerleri yasaklıyor ama **hiçbir şey kontrol etmiyordu** — ağaç temizdi çünkü insanlar dikkatliydi, ki bu bir garanti değildir. Tarama 17 ihlal buldu. En öğreticisi üç ekrandaki `scrollEventThrottle={16}` idi: dördüncü bir yer aynı fikri `100` diye yazıyordu, yani tek bir tekrarlanan sabit gibi görünen şey aslında **kimsenin adlandırmadığı iki ayrı karar**dı (kare başına takip vs. ara sıra okunan konum). | `check:portrait` yerine `check:structure` **kural Y**: `presentation/` altında stil özelliklerinde ve JSX prop'larında **isimsiz** sayısal literal bloklanıyor. Hedef "sayı" değil **isimsizlik**: tek dosyanın okuduğu değer o dosyada `const` olarak durabilir (rule 5 "ölçüt tekrar kullanım, tip değil" diyor), sadece kullanım noktasındaki çıplak literal düşer. Değer modülleri (theme, constants, `*-geometry.ts`, `model/`) muaf — onlar bu kuralın işaret ettiği hedefin ta kendisi. 0/1/-1 yapısal sayıldı, o ayrı ve çok daha gürültülü bir tartışma. **Kural: bir standart yalnızca onu ölçen bir kapı kadar gerçektir; ve iki farklı sayı aynı ada sahipse ikisi de yanlış adlandırılmıştır.** |
| Asistan mobilde ilk dokunuşta konuşmaya başlamıyordu | Launcher `onOpen={() => setView(AssistantView.Open)}` yapıyordu — sadece paneli açıyor. Konuşmak için panel zaten açıkken **ikinci** bir basış gerekiyordu. Mikrofona dokunmak zaten konuşma talebidir; paneli açtıktan sonra kullanıcıya bunu bir kez daha onaylatmak hiçbir karar taşımayan bir adımdı. | Açmak dinlemeyi başlatıyor (`open()`), `live` ile korunuyor ki mini bardan geri dönmek ya da ilk basışla yarışan ikinci bir dokunuş oturumu **kapatmasın**. Hata sonrası ilk basışın çalışmaması ayrı bir hataydı ve `assistantIsLive` ile daha önce düzeltilmişti. **Kural: bir jest zaten niyeti taşıyorsa, onu tekrar onaylatan ikinci jest arayüz değil sürtünmedir.** |
| Asistan ile filtre düğmesi mobilde bitişik duruyordu | Kliring `fabExtended + spacing.md` idi — yani üst üste binmeyi önlüyordu ve fazlası değil. Her ikisi de gölge taşıyan iki yuvarlak kontrol arasında 12 piksel, iki düğme değil tek bir blok gibi okunuyor. Ayrıca filtrenin kutusu `minHeight`, yani büyük yazı tipi ayarında `fabExtended`'i aşabiliyor ve boşluk büsbütün kapanıyordu. | `spacing.lg`. Kesinlik değil pay: ölçüsü büyüyebilen bir komşudan kaçınmak sabit bir farkla yapılamaz. **Kural: çakışmayı önlemek ile ayrı görünmek aynı mesafe değildir.** |
| Tek tarif kalınca web'de kart devasa oluyordu | `numColumns` kısa son satırı **doldurmaz**; `gridCell` ise `flex: 1`. Sütun sayısından az eleman taşıyan her satırda hücre satırın tamamına yayılıyordu — bir filtreden sonra geriye kalan tek tarif, feed genişliğinde bir kart oluyordu. Sadece "tek tarif" hâli değil: 4 sütunda 5 tarif de ikinci satırda aynı şeyi yapıyordu. | Hücreye `maxWidth`, sütun sayısıyla **aynı genişlik ve boşluktan** türetilerek. Rule 6b'nin "layout, item matematiğinin varsaydığı sınırın aynısını uygulamalı" maddesi: birbiriyle çelişen iki sabit, bu feed'i bir kez gutter'sız yayınlamıştı. **Kural: `flex: 1` bir hücrede "payımı al" değil, "ne kalırsa al" demektir.** |
| Asistan bir anda kesiliyordu ve hata görünmüyordu | İki ayrı kusur. (1) Bütçe bitince oturum haber vermeden kapanıyordu — uyarı ancak soket **hâlâ açıkken** verilebilir, çünkü bütçe bittiğinde konuşacak bir şey kalmıyor. (2) Her bildirim aynı `<ThemedText variant="caption" muted>` olarak render ediliyordu: başarısız olmuş bir istek, sesin kapalı olduğunu söyleyen nota **birebir** benziyordu ve koyu yüzeyde ikisi de kayboluyordu. | (1) Kalan süre eşiğe inince modele bir sistem satırı gönderiliyor; uyarıyı **model söylüyor** — kullanıcının dilinde, konuştuğu sesle ve cümlenin ortasını kesmeden. Oturum başına bir kez. (2) `assistantNoticeTone`: hata `danger`, limit `warning`, gerisi `neutral`. Sesli olmayanlar `FormBanner`'a, yani uygulamanın kendi hata yüzeyine gidiyor. **Kural: bir yüzey her şeyi aynı tonda söylüyorsa hiçbir şey söylemiyordur.** |
| Asistan ekranda duran şeyi "bulamadım" diyordu — mutfak, zorluk ve sıralamada | Üçü de kullanıcının **söylediği** kelimeyi yalnızca **makine sözlüğüne** karşı eşleştiriyordu. (a) Taksonomi adı `===` ile karşılaştırılıyordu: ad "Türk", insan "Türk mutfağı" der — çipi ekranda dururken `unknown_cuisine`. (b) `machineUpper('Orta')` → `'ORTA'`, enum `'MEDIUM'` — Orta çipi ekrandayken "orta zorluk bulamadım". (c) `isSortKey` birebir eşitlik istiyordu; ekranda `rating` sıralaması ve tam kullanıcının söylediği "En yüksek puan" etiketi dururken "puana göre sıralayamıyorum". Üçü de **var olan** yeteneği reddediyordu. | Tek `resolveTaxonomyKey`: önce makine anahtarı/tam ad, sonra adın cümle **içinde** aranması. Zorluk ve sıralama da yerelleştirilmiş etiketleriyle aynı fonksiyondan geçiyor. Türkçe eklemeli olduğu için eşleşme kelime **başlatmalı** ama kelime içinde bitebilir ("puanlı"); yalnız bu tek başına "orta zorlukta"yı belirsizleştirdi (`zor` ⊂ `zorlukta`), o yüzden iki katman: tam kelime eşleşmesi varsa ek'li olanlar hiç bakılmaz. Sol sınır asla gevşetilmiyor — `Çin`, `Hindiçini`ye girmiyor. Gerçekten iki ad varsa `null`, tahmin yok. Yan fayda: transkriberin eklediği gürültü ("Türk mutfağı. Giysinler.") artık eşleşmeyi bozmuyor. **Kural: kullanıcının söyleyeceği kelime, ekranda okuduğu kelimedir — enum değil.** |
| "Kaydı kaldır" hiç sormadan başarı diyordu | `Unsave` kendi yolunu kullanıyor ve `setSaved`'de kapattığım deliğin kopyasını taşıyordu: `savedIds` yüklenmemişken her tarif için "kayıtlı değil" der, handler `ok` döner, onay sayfası hiç açılmaz. Aynı hatanın ikinci kopyasını ilk düzeltmede kaçırdım. | Yükleme durumu `Loaded` değilse `not_ready`. **Kural: bir hatayı düzeltirken aynı deliğin başka yolları var mı diye ara — bir handler'ı düzeltmek kardeşini düzeltmez.** |
| Bildirimler gelmeden "hepsini okundu yap" başarı diyordu | `unreadCount === 0` ile "okunmamış yok" ve "liste henüz yüklenmedi" birbirinden ayırt edilemiyordu; ikincisinde de başarı dönüyordu. | Liste boş **ve** sayaç sıfırsa `not_ready`. **Kural: sıfır, "yok" ile "daha bilmiyorum"un aynı cevabıdır; ayıran başka bir alan gerekir.** |
| "Biraz daha aşağı kaydır" web akışında hiçbir şey yapmıyordu ama "en alta kaydır" çalışıyordu | Bu ikili teşhisin kendisiydi: `top`/`bottom` **sabit** hedefler, mevcut konumu hiç okumaz; `up`/`down` ise konumdan **ölçülür**. Geniş layout feed'ine scroll tutamacı bağlanmıştı ama `onScroll` bağlanmamıştı (PR #383'te ben yaptım), dolayısıyla `scrollY` orada sonsuza kadar 0 kaldı: her "aşağı" aynı mutlak noktaya çözülüyor — ilkinde hareket, sonrasında hiçbir şey, ve her seferinde "kaydırdım" raporu. Aynı eksik arama overlay'inde de vardı. | Düz bir scroller artık tutamacı ve offset'i **tek nesnede** alıyor (`assistantScroll`), yani yarısını bağlamak mümkün değil. Mobil `Animated.FlatList` istisna ve yorumla işaretli: offset'ini zaten `scrollHandler` yazıyor, çünkü daralan başlık onu kare hızında istiyor. **Kural: birlikte olmadıklarında sessizce yanlış çalışan iki prop, tek bir nesne olmalı — ve göreli bir komutun sabit bir komutla birlikte test edilmesi, donmuş bir okumayı görünür kılar.** |
| Web'de sonsuz kaydırma hiç çalışmıyordu | Geniş layout'un ızgarası, feed'in `ScrollView`'ünün **içinde** bir `FlatList`. İç içe bir liste ne sanallaştırır ne de `onEndReached` tetikler — kaydırmayı ebeveyn yapar. Mobil listede tetik vardı, web'de **hiç yoktu**: ilk sayfa gösteriliyor ve orada kalıyordu. Tohum verisi 43'ten 102 tarife çıkınca görünür hâle geldi; öncesinde zaten tek sayfalık içerik vardı. | Sayfayı isteyen artık **gerçekten kaydıran** scroller: dış `ScrollView`'ün `onScroll`'u, kalan mesafe yarım ekranın altına inince `onEndReached` çağırıyor. Aritmetiği test sabitliyor — pencereyi doldurmayan kısa bir sayfanın da 'bitti' sayılması dâhil, yoksa kısa ilk sayfa ikinciyi hiç yüklemez. **Kural: sayfalamayı listeye değil, kaydırma olayını gerçekten alan kutuya bağla.** |
| Uygulama, kimsenin bağlantı vermediği bir ekranda ölüyordu | Crashlytics'te 1.0.45'ten beri duran ölümcül bir `TypeError: Cannot read property 'origin' of undefined`, `SystemInfo`'dan. O bileşen **bizim kodumuz değil**: expo-router'ın geliştirici sitemap ekranına ait ve `window.location.origin` okuyor — native'de `window.location` yok. Router o rotayı, rota bağlamı kendi `_sitemap`'ini vermediği **her** durumda kendisi ekliyor (`getRoutesCore`: `if (!directory.files.has('_sitemap'))`), yani ekran her sürümde kullanıcıya açıktı. Uygulama içinde ona giden hiçbir bağlantı yok; olayı rotaları gezen bir emülatör (`architecture: X86_64`) üretti. Kapatacak bir ayar da yok: `qualified-entry.js` `<ExpoRoot>`'u `config` prop'u vermeden render ediyor, dolayısıyla `sitemap` her zaman `true` varsayılanında kalıyor. | Rotayı kendimiz veriyoruz: `app/_sitemap.tsx` feed'e `Redirect` ediyor, router da kendi ekranını üretmiyor. Bunun için rota bağlamının regex'i `_sitemap` adını kabul etmek zorundaydı — kabul etmeseydi dosya sessizce yok sayılır ve çöken ekran geri gelirdi, ki `+native-intent`'te yaşadığımız hatanın aynısı. `check:structure` **kural Z** ikisini birden tutuyor: dosya yoksa da, bağlam onu dışlıyorsa da gate düşüyor. **Kural: bir çatının senin vermediğin her şey için varsayılan ürettiği yerde, o varsayılanı görmemiş olman onun kullanıcıya kapalı olduğu anlamına gelmez — ve bir dosyayı gizleyen bağlam, bir rotayı değil bir korumayı gizler.** |
| Firebase Analytics'te ekranlar garip adlarla görünüyordu | Uygulamada `logScreen`'i çağıran **hiçbir yer yoktu** — sarmalayıcı yazılmış, testi de yazılmış, ama hiç bağlanmamıştı. Geriye yalnızca platformların kendi uydurduğu adlar kalıyordu: Android'de tüm uygulama için tek bir `MainActivity`, web'de ise `+html.tsx` her rotaya aynı `<title>`'ı verdiği için tek bir sayfa. Rapor, tarif akışını ayarlar sayfasından ayırt edemiyordu. İnceleme iki devamını buldu: web yarısı canlandırılınca `initFirebase.web` `setEnabled`'ı hiç çağırmıyordu, yani `npm run web` ile açılan **geliştirme oturumu canlı property'ye ekran yazacaktı**; ve çiftin iki yarısı aynı üç imzayı iki kez yazdığı için web yarısından bir metot silinse derleme, lint ve 263 suite yeşil kalıyordu. | `useScreenTracking` rotayı okuyup her ekranı **koddaki bileşen adıyla** (`RecipeListScreen`, `SettingsScreen`…) bildiriyor; `AppSyncs` içinde, çünkü infrastructure'a yalnızca kompozisyon kökü uzanabilir. Tarif detayı ön ekle eşleşiyor, id asla ada girmiyor; yalnız `Redirect` render eden rotalar hariç. Çiftin iki yarısı artık `AnalyticsServiceInterface`'e bağlı (kv-store / ads-service deseni) ve web yarısının kendi sözleşme testi var — `firebase_screen` / `firebase_screen_class` yazımı okunarak doğrulanamaz, yanlışsa konsolda hatasızca `(not set)` görünür. Web'de gtag `getAnalytics` çağrılır çağrılmaz kendi `page_view`'ünü attığı için kapatma değil **hiç başlatmama** kullanılıyor. Android'in Activity raporlaması `firebase.json`'da kapatıldı. `check:structure` **kural AA** hem haritayı var olan rotalara karşı doğruluyor hem de o anahtarın kaybolmamasını bekliyor. **Kural: yazılmış ama çağrılmamış bir sarmalayıcı, olmayan bir özelliktir — ve bir çatı, sen ad vermediğinde kendi adını verir.** |
| Asistan, kullanıcının önünde açık duran taslağı okuyamıyor ve arayüzü uyduruyordu | Üç ayrı boşluk tek bir yalanlar zincirine dönüştü. (1) Ekranını okuma diye bir eylem **yoktu**: ekranlar yalnızca her tool sonucuna binen kısa `ctx` satırını kaydediyordu (sekiz satır, sonra sayı), yani "bu sayfada ne var" sorusunun cevabı hiç üretilmiyordu. (2) `readStep`/`readIngredients` yalnızca tarif detayına kayıtlıydı; üretildiği anda malzemesi ve adımları olan bir taslak okunamıyordu. (3) Editörde `save` kayıtlı değildi — ekranın düğmesi **yayınlar** — ve kelime, orada mount olmayan favori handler'ına düşüp `unavailable_here` alıyordu. Model her üçünde de eline geçen tek şeyle, yani yokluğu **açıklamakla** cevap verdi: "liste sayfasındasın, taslağa gir", sonra "kaydedince okuyabilirim", sonra "kaydet düğmesi büyük ihtimalle aşağıda". Üçü de doğru değildi; üçü de sistem talimatının "tarifi okumak için açık olması gerekir" cümlesinden makul çıkarımlardı. Dördüncüsü: yayınlama reddedildiğinde hata ne modele ne Crashlytics'e ne analytics'e gidiyordu, o yüzden "bunu geliştiriciye bildir" denince asistanın gönderecek hiçbir şeyi yoktu ve kullanıcıyı geri bildirim formuna yönlendirdi. | `readScreen` eklendi: registry'de ekran satırından **ayrı** ikinci bir describer yığını — satır her turda ücretlendiği için sayar, okuma yalnızca istendiğinde kurulduğu için sayfanın tamamını verir. Sekiz ekran (akış, tariflerim, bildirimler, ayarlar, profil, profil düzenleme, içe aktarma, taslak editörü) ikisini de kaydediyor. Okuma eylemleri paylaşılan bir hook'a çıkıp taslağa da bağlandı; editörde `save` → yayınlama onayı (çıkış sayfası açıkken devre dışı, çünkü onun `save`'i "taslağı sakla ve çık" demek). `reportProblem` kullanıcının cümlesini geri bildirim uç noktasına **kendi** gönderiyor ve aynı metni non-fatal olarak kaydediyor; uygulama ekranı, son başarısız eylemi ve son görünür hatayı ekliyor — reddedilen yayınlama artık `FailureReporter`'a da düşüyor. `check:structure` **kural AB**: ekran satırı kaydeden her dosya okuma da kaydetmeli. **Kural: modele bir şeyi soracak kelime vermezsen, o kelimenin yokluğunu senin arayüzün hakkında bir cümle uydurarak açıklar — ve bir hatayı kullanıcıya gösterip hiçbir yere yazmamak, onu bildirilemez kılar.** |
| Asistanda klavye açılınca konuşma klavyenin altında kalıyordu | Yazı sayfası `position: absolute` + `bottom: 0` ile ekranın dibine çivilenmiş, yüksekliği de **tüm ekranın** %46'sından hesaplanıyordu; uygulamada klavye yüksekliğini okuyan hiçbir şey yoktu. Telefonda klavye ekranın yaklaşık yarısı, yani hem konuşma dökümü hem de içine yazılan kutu klavyenin altında kalıyordu — yazı yazmak için açılan yüzey, yazarken görünmüyordu. Sayfa düzeyindeki `KeyboardAvoider` bunu çözemezdi: bu yüzey uygulamanın kökünde, sürdüğü ekranın üstünde duran bir overlay; padding'lenecek bir layout kutusu yok. Aynı delik geniş düzende de vardı ve asıl tablette görünüyordu — `isExpanded` bir **genişlik**tir, iPad bu dalı yazılım klavyesiyle birlikte seçiyor (kural 6b2). | `useKeyboardHeight` ölçülen yüksekliği veriyor (iOS'ta `willShow`, Android'de `didShow`), `assistantSheetGeometry` de sayfayı o kadar yukarı kaldırıp **kalan** yükseklikten pay alıyor — tüm ekrandan pay alıp sonra kaldırmak orb'u tepeden taşırıyordu. Klavye kapalıyken iki sayı aynı, yani duruş düzeni değişmiyor; kısa pencere için taban değerle. Geometri saf bir fonksiyon olduğu için testi altı durumu tek tek sabitliyor. `check:structure` **kural AC**: alt kenara çivilenmiş, yazı kabul eden bir overlay klavyeyi okumak zorunda — `position: absolute` tek başına çok genişti (parola alanındaki göz simgesi bile eşleşiyordu), kusuru adlandıran şey **alt kenara çivilenmesi**. **Kural: bir yüzeyi ittirecek bir kutu yoksa, onu ancak ölçülmüş bir sayı hareket ettirir — ve yüksekliğini ekrandan alan bir şey, ekranın yarısı kaybolunca yanlış büyüklükte kalır.** |
| Asistan taslağı düzenleyemiyordu: ya baştan yeni tarif üretiyordu ya da porsiyonu artırıp malzemeleri olduğu gibi bırakıyordu | Sistem talimatında **açık bir taslağı değiştirmek** diye bir kural hiç yoktu. Model de elindeki en yakın araca uzandı: `generateRecipe` — ki o ikinci bir oluşturma ekranı açıp kullanıcının taslağını arkada bırakır. İkinci yarısı daha kötüydü: `servings` diğer sayılarla aynı kovadaydı ve doğrudan yazılıyordu, oysa **porsiyon bir etiket değil bir ölçek**tir; malzeme listesindeki her miktar onun fonksiyonu. "8 kişilik yap" deyince alan 8 oluyor, miktarlar dört kişilik kalıyor ve asistan başarı bildiriyordu — kendi kendisiyle çelişen bir tarif. Ad, mutfak, kategori, zorluk, hazırlık ve pişirme süresi gerçekten etiket: tarifte onlardan hesaplanan bir şey yok, o yüzden doğrudan yazılmaları tutarlı bir taslak bırakıyor. | Talimata üç kural: açık taslağı değiştirmek `refineDraft` (kullanıcının kendi sözleriyle), orada `generateRecipe` asla doğru değil, `regenerate` ise **ilk isteği** yeniden çalıştırdığı için "baştan başla" demek — değişiklik demek değil. Uygulama tarafı da yarım düzenlemeyi kendi reddediyor, yani kural talimatı görmezden gelen bir modele karşı da geçerli: `setDraftField servings=` artık yazmıyor, `servings_needs_refine` cevaplıyor; editördeyken `generateRecipe` `draft_open_would_be_lost` cevaplıyor (ekranın handler'ı her yerden çalışan handler'ı gölgeliyor). **Kural: bir alan başka alanların hesaplandığı bir ölçekse, onu tek başına yazmak düzenleme değil bozmaktır — ve modele bir işin nasıl yapıldığını söylemezsen, en yakın aracı seçer.** |
| Asistana akıştan yazı yazmak her seferinde "istek ulaşmadı" diyordu | Ekran satırı — modelin "ikincisini aç" diyebilmesi için kullanıcının gördüğü sekiz satırı **numaralayarak** taşıyan satır — backend doğrulayıcısında **200 karaktere** kapatılmıştı. Prod'daki sekiz gerçek tarif adı **365 karakter**: yani uygulamanın açıldığı ekranda sınır hiçbir zaman ulaşılabilir değildi. Sessizce başarısız oluyordu: istek model'i görmeden 400 ile reddediliyor, kullanıcıya "istek ulaşmadı" olarak dönüyordu. Sesli mod etkilenmiyordu (satır oradan tool sonucunun içinde gidiyor, doğrulayıcıdan geçmiyor), o yüzden hata yalnızca **yazarak** kullananlarda görünüyordu. | Sınır 800'e çıktı ve **iki tarafta da yazılı**: iki repo birbirinin sabitini göremediği için sayı keşfedilerek değil bilerek konuluyor (`ApiLimits.assistantScreenContext` ↔ backend'de `SCREEN_CONTEXT_MAX`). Uygulama gönderirken kırpıyor da — satır tarif adlarını taşıyor, tarif adlarını da kullanıcılar yazıyor, yani uzunluğu bu uygulamanın söz verebileceği bir şey değil. Backend testi gerçek bir akış satırıyla ve gerçek bir taslak satırıyla yazıldı, ikisi de eski sınırda kırmızı. **Kural: bir sınır telin iki ucunda da yaşar; tek uçta yazılıysa diğer uç onu ancak bir 400 ile öğrenir — ve kullanıcı verisi taşıyan bir alanın uzunluğunu gönderen taraf garanti edemiyorsa, kırpmak zorundadır.** |
| AdSense "yayıncı içeriği olmayan ekranlar" ihlali, reklam yalnızca akışta dururken ikinci kez geldi | Kural 23e ve `check:structure` kural T reklamın **nerede** durduğunu doğru tutuyordu; ihlal Google'ın **neyi görebildiği** ile ilgiliydi ve ona hiçbir şey bakmıyordu. Hosting yapılandırması `{"source": "**", "destination": "/index.html"}` ile bitiyordu: `/asdfqwer`, `/login.php`, `/wp-admin`, `/recipes/999999` — origin'deki **her** URL 200 dönüyor ve 34 KB'lık boş uygulama kabuğunu sunuyordu. Yani sitenin, hepsi 200 statülü, sınırsız sayıda "içeriği olmayan ekran" arzı vardı; buna ek olarak `robots.txt` `Allow: /` diyordu, yani `/login`, `/settings`, `/verify-code`, `/onboarding` dâhil 14 içeriksiz rota tamamen taranabilirdi ve reklamı taşıyan `/recipes` sitemap'te bile yoktu. Bildirimdeki üç maddenin ("içerik bulunmayan", "yapım aşamasında", "gezinme amaçlı ekranlar") üçü de bu yüzeyden okunuyordu. | Catch-all yalnızca **gerçekten dinamik** olan tek rotaya daraltıldı (`/recipes/*`, tek segment); statik export zaten diğer her rota için kendi HTML'ini üretiyor, dolayısıyla bilinmeyen yollar artık Firebase'in `404.html`'ine düşüyor — `emit-hosting-404.mjs` uygulamanın kendi `+not-found` sayfasını o ada kopyalıyor, ikinci bir sayfa yazıp ondan sapmak yerine. `robots.txt` içeriksiz 14 rotayı `Disallow` ediyor, sitemap `/recipes`'i listeliyor. Asıl guard sınıflandırmanın **kendisi**: `assert-crawlable-surface.mjs` (`check:structure` zincirinde) her rotanın ya sitemap'te ya `Disallow`'da olmasını şart koşuyor — ikisinde birden ya da hiçbirinde olmak gate'i düşürüyor — ve dinamik bir rotanın hosting rewrite'ı olmasını da, çünkü rewrite'sız kalan bir `[param]` rotası gerçek ziyaretçiye 404 döner, ki bu ters yöndeki aynı görünmez hata. Firebase emülatöründe doğrulandı. **Kural: bir politika kuralı "reklamı nereye koyduğun" ile sınırlı değildir, "sana ne gösterilebildiği" ile ölçülür — ve her URL'e 200 dönen bir origin, sahip olduğu içerik kadar değil, uydurulabilecek URL sayısı kadar boş sayfaya sahiptir.** |
| Akışın ortasında, mutfak rayı ile ızgara arasında 296px'lik boş bir blok duruyordu | `WebBannerAd`'in doküman bloğu "the space is not reserved. No `minHeight`" diyordu ve doğruydu — bileşen kendi adına hiçbir yükseklik ayırmıyor. Ayıran AdSense'ti: ünite istendiği anda kendi `<ins>`'ine **inline `height: 280px`** yazıyor ve `unfilled` cevabını verdikten sonra da orada bırakıyor. Yani bileşenin niyeti ile sayfanın hâli, kimse yanlış bir şey yazmadan ayrışmıştı; kod yalnızca kendi ayırmadığı yeri hesaba katıyordu. Üstelik bu, boşluğu tam da incelemesi süren sayfada, "içeriği olmayan ekran" ihbarının konusu olan yerde bırakıyordu. | `readAdUnitStatus` artık iki değil **üç** durum ayırt ediyor — `filled`, `unfilled` ve *henüz karar yok* (`null`) — çünkü çökertme kararı ile etiketleme kararı ters yönlerde hata yapar: karardan önce çökertmek üniteyi AdSense genişliğini ölçemeden gizler ve hiç dolmaz. `unfilled` gelince sarmalayıcı `display: none` ile layout'tan çıkıyor (yükseklik `<ins>`'in üzerinde olduğu için sıfırlamak yetmez); `<ins>` mount'ta kalıyor, sökmek AdSense'in bu sayfa görüntülemesi için zaten reddettiği bir reklamı yeniden istemek olurdu. Test react-dom + jsdom ile gerçek yolu sürüyor ve **hesaplanmış** stili okuyor — react-native-web stilleri atomik CSS sınıfına derlediği için `style.display` her hâlde boştur, yani inline özelliğe bakan bir assertion çökme olsa da olmasa da geçerdi. **Kural: bir bileşenin "yer ayırmıyorum" demesi, yeri bir başkasının ayırmadığı anlamına gelmez — üçüncü taraf senin düğünde kendi ölçüsünü yazar.** |
| Yeni yayınlanan tarif "Bu tarif için besin değeri bilgisi henüz yok." diyordu, değerler biraz sonra kendiliğinden geliyordu | İki ayrı kusur üst üste binmişti. (1) Yayınlama isteği besin değeri **göndermiyor** — `CreateRecipeInput`'ta böyle bir alan yok — çünkü hesabı backend, tarif kaydedildikten *sonra* yapıyor; detay uç noktası o iş bitmeden cevap veriyor. Yani ekran, tarif hakkında kesin bir cümle kuruyordu ("bilgi yok") oysa doğru olan saat hakkında bir cümleydi ("henüz hesaplanmadı"). (2) Ekran bir daha bakmıyordu: değerler sunucuya düşüyor, açık sayfa "yok" demeye devam ediyordu. Kullanıcı bunu "yenileyince geliyor" diye bildirdi, ki bu eksik verinin değil **bayat state'in** imzasıdır. | `useNutritionRecheck` bir kez daha soruyor: gecikme sonunda tek bir istek, yalnızca o süre boyunca ekranda kalmış bir okuyucu için (efektin cleanup'ı gidenler için iptal ediyor) ve tarif başına **yalnızca bir kez** — hiç gelmeyecek bir şey için yapılan poll, yanlış bir kopyadan kötüdür. Bekleme bayrağı timer'ı değil **isteği** kapsıyor: timer'da temizlense kopya önce "yok"a, bir an sonra gerçek sayılara dönerdi. Beraberinde üçüncü bir kusur da kapandı: "besin değeri var mı" sorusunun **iki** tanımı vardı ve anlaşmıyorlardı — mobil kart lifi sayıyordu, web kenar çubuğu saymıyordu, yani yalnızca lif taşıyan bir tarif telefonda dolu, tarayıcıda boş görünüyordu. Tek `hasReportedNutrition` kaldı. **Kural: "yok" ile "daha bilmiyorum" aynı cümle değildir; ve bir ekran bir yokluğu ilan ediyorsa, o yokluğun değişip değişmediğine bakmak zorundadır.** |
| `dev`'e yapılan sıradan bir merge'de CI düştü — hiçbir build istemeyen bir commit'te, 2 saniyede | Dev dağıtım kapısı commit'in konu satırını `subject="$(printf '%s' "$COMMIT_MESSAGE" \| head -n 1)"` ile alıyordu. `head` ilk satırı alır almaz çıkar ve boruyu kapatır; squash mesajı boru tamponunun (Linux'ta 64 KB) taşıyacağından uzun olduğunda `printf` hâlâ yazıyor oluyor, `EPIPE` alıyor ve `set -o pipefail` adımı düşürüyor. Değişiklikte yanlış bir şey yoktu, **commit mesajı uzundu** — ki bu CI'ın hakkında fikri olabileceği bir şey değil. Boyuta bağlı olduğu için de aralıklı görünüyordu: bir önceki uzun mesajlı merge geçmişti, bu geçmedi. | Konu satırı kabuğun kendisinde kesiliyor: `subject="${COMMIT_MESSAGE%%$'\n'*}"` — boru yok, alt kabuk yok, dolayısıyla SIGPIPE de yok. Guard, kaynağı okuyarak bulunamayacak bir hata olduğu için **davranışsal**: `scripts/__tests__/dev-distribution-gate.test.js` adımın gerçek betiğini `ci.yml`'den (satır numarasıyla değil, `id: decide` ile) çıkarıp bash'te çalıştırıyor. Guard'ın **iki yarısı** var, çünkü boyut testi taşınabilir değil: iki sınır neredeyse çakışıyor — hata boru tamponundan (Linux'ta 64 KB) büyük bir mesaj ister, tavan ise `MAX_ARG_STRLEN`, yani **tek** bir ortam değişkeni için 128 KB (`ARG_MAX` ne derse desin). İlk yazdığım 400 KB'lık mesaj bu yüzden runner'da `execve`'yi E2BIG ile düşürdü ve suite'i, test ettiği şeyle hiç ilgisi olmayan bir sebeple kırmızıya çevirdi; macOS'ta ise per-string sınır olmadığı için yeşildi. macOS EPIPE'tan önce 128 KB'tan fazlasını tamponladığı için de bir ortam değişkenine sığan hiçbir boyut orada hatayı üretmiyor. O yüzden boyut testi yalnızca **Linux'ta** ısırıyor — kapının koştuğu ve hatanın tek gerçekleştiği yer — ve yanına, `$COMMIT_MESSAGE`'ın bir boruya girmediğini metinden doğrulayan platformdan bağımsız bir kontrol kondu (yorumlar ayıklanarak: adımın kendi yorumu yasaklanan ifadeyi *açıklamak için* alıntılıyor, ham eşleştirme düzeltmeyi hata sanıyordu). Aynı testte kapının anlamı da sabitlendi — konu satırındaki işaret sayılır, gövdedeki sayılmaz — ki düzeltme onu sessizce değiştirmesin. **Kural: `\| head` bir boruyu erken kapatır; `pipefail` altında bu, girdinin BOYUTUNA bağlı bir hatadır ve küçük girdiyle yazılıp büyük girdiyle patlar.** |
| Web skeleton cards looked frozen: the shimmer band sat still while a page loaded | The static export wrote `animation: recipely-shimmer …` onto every placeholder, but the `@keyframes` rule was only injected by `WebShimmer.ensureKeyframes()`, which needs `document` and so never runs during the export. An animation whose keyframes do not exist is not an error to a browser — it just does not run — so every prerendered skeleton (feed, recipe, diary, My Recipes, creator stats) stayed still until the bundle hydrated, which on a slow connection is the whole time they are on screen. Measured with Playwright: 0 running animations at first paint in Chromium and WebKit. | `+html.tsx` renders the keyframes into the static `<head>` under the id `ensureKeyframes` already checks, so the client never adds a second copy. Guard for the class: `scripts/assert-css-animations.mjs` (in `npm run build:web`) fails when any prerendered app page uses an animation name it does not define; it failed on 5 pages before the fix. |

## A cipher at parity, speaking the wrong protocol

The Swift envelope was byte-for-byte identical to OpenSSL on every vector, and
the first native caller of `/assistant/message` still sealed the wrong thing: the
bare `{ message, languageCode }`, where the backend's `decrypt-body` requires
`{ data: … }` — a wrapper the JS client adds in its request interceptor, far from
the cipher. Every headless Siri answer would have been a 400, and because the
intent treats any failure as "open the app instead", the user would have seen a
working feature that simply never answered on its own. Caught before it
shipped, by reading the middleware rather than the port.

*Now:* the request and reply shapes live in `RecipelyAssistantWire.swift`, which
needs nothing but `Envelope`, so the parity harness compiles it and checks the
opened plaintext is exactly `{ data: { message, languageCode } }`. Verified by
removing the wrapper and watching the harness fail.

*The class:* **parity of the cipher is not parity of the protocol.** A second
implementation of a client inherits every convention the first one keeps outside
its crypto — wrappers, headers, envelope keys — and a fallback that hides failure
makes each missing one look like a bad network.

## "Confirm", from a place that cannot see what it confirms

`confirm` and `cancel` answer a sheet on screen — a delete, a sign-out. Both OS
boundaries admitted them because they asked only whether a word was in the
vocabulary. On Android any app on the phone can fire
`recipely://assistant/run?action=confirm`, and once "Ask Recipely" carried the
word the BACKEND chose, a stateless Siri turn could answer a sheet left pending in
a backgrounded app. Found in review, on dev; never in a release.

*Now:* both boundaries ask `isOsReachableAction`, which refuses the two words;
the catalogue invariant uses the same predicate, and the bridge removes what it
drops from the queue instead of leaving it to be re-read on every launch.

*The class:* **"is this a word we know" and "may this caller say it" are
different questions.** A vocabulary check guards against typos; it says nothing
about who is speaking, and a word whose meaning depends on what the user can see
must be refused wherever the speaker cannot see it.

## Fourteen languages for what the user says, English for what Siri says back

The Siri phrases were generated into fourteen languages and checked in the
built artifact. The follow-up question the same intent asks —
`requestValueDialog: "What would you like to ask?"` — was a bare literal beside
them, so a Turkish user said the Turkish phrase and was answered in English.
Nothing flagged it: the catalogue was complete, and the line simply was not in it.

*Now:* what Siri says back lives in `osIntentStrings`, generated into a
`RecipelyIntents.strings` table; the generator refuses a `table:` literal with no
English entry, an entry no intent reads, and — after review found "Create
Recipe" and "Import Recipe" still asking in English — ANY dialog written as a
bare literal under `AppIntents/`, which is what closes the road rather than the
three instances. The artifact test fails a Turkish table that still says the
English. The same table now carries every title, description, parameter name
and tile label the intents display; the guard (`os-intent-string-guard.cjs`, with
its own table-driven test) now also requires every `LocalizedStringResource` to
name the table — a positive rule, after review found forms the list had missed.

*The class:* **a complete catalogue says nothing about the lines that never
entered it.** The check that matters for a localized surface is whether any
user-facing string reaches it by another road — a literal, a default, an empty
reply the system fills in.

## A cleanup that waited for an error the system never sends

"Ask Recipely" queued a request, asked Siri to continue in the app, and relied
on a `catch` to take the request back if the user said no. Run on the simulator,
Cancel never reached that `catch`, and a process killed while the prompt was up
never resumed at all — so the request stayed, and would have run on the next
launch as a search nobody remembered asking for. The domain type had documented
that stale requests were discardable; no code discarded them.

*Now:* the app drops any queued request older than two minutes before running
it (`isStaleInvocation`), with a test that fails without the check. The
intent's withdrawal stays as best effort.

*The class:* **a guarantee that depends on being told about failure fails
silently when nobody tells you.** Cleanup belongs with the side that will
certainly run — here the reader of the queue — not with the side that may be
cancelled, suspended or killed first.

## A model that was given the keys, and answered with the labels

The assistant's `navigate` takes a screen KEY — `myRecipes` — and the model is
given the list. Verified on production after the OS-assistant release: asked "open my
recipes" through Siri, the Groq fallback answered `navigate` with `My Recipes`, the
label a person reads, and the app came forward only to refuse it as `unknown_screen`.
Gemini had always sent the key, so nothing had ever exercised the gap; the doc line
above the predicate even said "the model is given the list, but it is not held to it",
and the code held it to it anyway.

*Now:* every argument that names an ASCII key — screens, outside pages, draft fields,
preference keys, sort keys — goes through one resolver (`resolveTargetName`) that folds
case and separators, with a test that no two keys (and no outside page and screen)
fold to the same name, and a test per action through the hook that runs it.

*The class:* **a second model is a second dialect.** A vocabulary one provider always
spelled exactly is a vocabulary the next provider will spell its own way; match the
meaning at the boundary, not the spelling one model happened to use.

## A test that passed, and a tree it left behind

`renderComponent` mounted a themed tree and nothing unmounted it. The theme provider
reads the stored preference asynchronously, so in a file whose tests finished quickly
that read landed after Jest had torn the environment down ("import a file after the
Jest environment has been torn down") — and failed a pre-commit related-tests run for a
change that touched nothing near it. Two test files had grown their own cleanup; about
seventy had none.

*Now:* the harness registers every tree it mounts and unmounts them after each test
(from the harness module itself, the way `@testing-library` does, so no test's own
`jest.mock` is loaded around).

*The class:* **a helper that mounts must also unmount.** Leaving cleanup to each test
means the one test that forgets it fails someone else's commit.

## Three answers about a screen that had not arrived yet

Told "tavuk şavurma", the assistant searched, the feed filled in behind the panel, and
it said it could not find the recipe the user was looking at. Told "şakşuka tarifini
aç", it opened a baklava. Asked to read a recipe it had just opened, it said it could
not read it at all. Three reports, one shape: `search` and `openRecipe` returned the
moment they had asked the router to move, so the registry read the screen before the
rows arrived and told the model `recipes=none`; the read actions answered from the
empty lines their closure had been made with; and a model told there was nothing there
did what it could — it made something up, or reached for a recipe id it remembered
from an earlier turn.

*Now:* `search` waits until the feed's rows are the answer to its own query (4 s bound),
`openRecipe` searches for a name the screen does not show before it gives up — but never
for a positional argument, which is only ever about the rows on screen — and each read
waits up to 3 s for content and answers from the latest lines. Every wait is bounded and
every path still answers, because a tool call that never returns stalls the conversation.

*The class:* **an action that moves the screen has not finished when the router
returns.** Whatever reads the screen next — the model, through the registry's screen
line — will read the screen the user was on, not the one they were sent to.

## A screen that had not counted yet, and a colour that was on it

Two more from the same afternoon. "Oluşturduğum tarifleri aç" switched to the tab and
answered at once, so the screen line was written before the rows arrived — and a line
that says `created=none` is a fact to a model, which passed it on as "you have none"
while the list filled in behind the panel. Then "tema paletinden kırmızı" was refused
and the model read the palette names back in English: the resolver only matched a name
that sat inside what the user said, and "Kırmızı Kor" does not sit inside "kırmızı".

*Now:* every describer takes the list's state — `loading`, `ready` or `failed` — and
there is no default, so the compiler asked all six screens which one they had; a list
that has not arrived, or failed to, no longer says `none`. `switchTab` waits (bounded)
for the tab it moved to and says `loading` when it never came. The taxonomy resolver,
after its other passes fail, accepts a word that sits inside exactly one option's NAME —
one, never two, because two is a question rather than an answer — and it answers `null`
for an empty argument, which the search below it would otherwise have spun on forever.

*The class:* **a count of nothing is not the same as nothing, and a name is not the
only way someone says it.** The screen knows which of the two it has; the user says the
word that tells the options apart.


## A draft the user could not see, save, or delete

Reported from production. Asked for a recipe with milk and gelatine, the assistant
answered that an open draft would be lost and asked what to do with it — over and over,
for a dozen turns. There was no draft on screen; `readScreen` answered with the feed;
asked to delete the draft it answered that it could not find one. There was no way out
of the loop and no recipe was ever created.

*What it was:* the create screen deliberately shadows `generateRecipe` while its editor
is open, so that "make me a recipe" cannot push a second create screen over the draft
the user is looking at. That registration was scoped to **mount** — and expo-router
leaves the screen below a push mounted, as every visited tab stays mounted. So the
shadow went on answering from underneath the feed, for a screen nobody was looking at,
while the screen line and the delete action came from the screens that really were on
top. Three sources, two of them right, and the user in the middle of the disagreement.

*Now:* `useAssistantAction`, `useAssistantScreenContent`, `useAssistantScreenReading`
and `useAssistantConfirmation` register only while their screen is focused
(`useIsScreenFocused`, which answers yes where there is no route — the pill and the
timers bar sit beside the navigator, and their handlers are global on purpose).
`check:structure` rule AE keeps that the only way in: a screen that reaches for the
registry directly is mount-scoped again, and the next report reads exactly like this one.

*The class:* **mounted is not visible.** A screen that scopes anything to its own mount
is claiming the user is looking at it, and on a stack — or a tab bar — that claim is
false for most of the screens making it.

## A question asked too late to answer

The same report, and the half the focus fix did not cover. With the draft screen in front
of them, "süt ve jelatinle bir tarif oluştur" was answered `draft_open_would_be_lost`: a
refusal the model relayed as a question — *shall I save it or delete it?* — while nothing
on screen could take the answer, because no sheet had been opened. "Sil" reached a delete
handler on another screen, which found nothing. A dozen turns, and no recipe.

*Now:* the request opens the screen's own exit sheet — the one with Keep and Discard on
it — and answers `awaiting`, so the model says the question out loud and the spoken answer
lands on the sheet the user is reading. **Whichever way it is answered, the recipe that was
asked for is then generated**: saving keeps the draft and generates, discarding deletes it
and generates, and "keep editing" drops the errand, because that answer is neither.

*The class:* **a refusal is not a question.** If the model is going to ask something, the
app has to be showing it, and the thing the user wanted has to still happen once they have
answered — otherwise the answer goes nowhere and the conversation has no exit.

## An English dialog, stacked, in front of someone who had just installed the app

From the App Store build: **"Expo Head: Add the handoff origin to the Expo Config
(requires rebuild)…"** — over onboarding, then again over login, then again on every
screen. Instructions written for us, in English, on a Turkish app, that the person reading
them could do nothing about.

*What it was:* `PageTitle` renders `expo-router/head`, which on the web fills the
document's title — and on iOS does something else entirely: it registers an
`NSUserActivity` for Handoff, and with no `origin` in the Expo config its own
`throwOrAlert` calls `alert()`, deliberately preferring a dialog to a crash in a RELEASE
build. The root layout mounts the title on every screen, so every screen raised one.

*Now, in three layers:* the component is a platform pair — the web half keeps `Head`, the
native half renders nothing, because a title is a browser concern and the alternative
(setting `origin`) would have switched Handoff ON, advertising a recipely.net URL for the
draft editor and settings. `check:structure` rule **AF** keeps `expo-router/head` on the
web side. And rule **AG** plus `silenceDeveloperAlerts()` — installed in `index.js` before
the router — neutralise the global `alert` in release builds and send whatever called it to
Crashlytics, so the NEXT dependency to try this reaches a report instead of a customer.

*The class:* **a message the user cannot act on is not a message to the user.** It is a bug
report, and it goes where bug reports go. A web-shaped API on a phone is the usual way one
arrives.

## A build that uploaded, then failed at Apple

`INAlternativeAppNames` was added so Siri could hear the app's name however it is
pronounced — with **four** entries. Apple allows three per language. The upload succeeded,
CI went green, and the rejection arrived afterwards, by email, from App Store Connect
processing: *"90626: Invalid Siri Support. There are too many name synonyms in the 'en'
language. There should be no more than 3."*

*Now:* three. The CI assertion that already required the names to exist counts **entries**
rather than lines — each carries a pronunciation hint, so a line count sees eight where
Apple sees four — and fails the build when there are more than three, naming 90626.

*The class:* **a green pipeline is not an accepted build.** Everything between `xcodebuild`
and the App Store — processing, validation, review — runs after CI has reported success,
so a rule Apple enforces there has to be enforced here, on the artifact, before the upload.


## A round trip where each half was reasonable and the pair lost the answer

A sütlaç saved as a dessert, resumed from the drafts list and published, arrived as a
main course.

`snapshotToEditable` did not read `category`, on the stated grounds that "it only matters
at publish time" — but publish reads it from the EDITOR, so a resumed draft always
published `MAIN_COURSE`. Facing it, `editableToSnapshot` only ever re-wrote the CARRIED
category, correctly, because the editor's own was always the default and writing it would
have destroyed an imported draft's real one. So a generated draft, which carries nothing,
stored no category at all, and an imported one stored a value nothing would ever read
back. Neither half was wrong on its own; together they made the field write-only.

*Guard:* the two halves ship together — the editor reads the stored category back
(verbatim: the backend's catalogue has 32 and this app's enum mirrors 11) and writes its
own — and a test follows one category through a save and a resume rather than through
either mapper alone.

*The class:* **when a value is written by one mapper and read by another, test the round
trip.** A pair of unit tests can both pass over a field that never survives the journey.

## One upload path learned the lesson; the one beside it never heard about it

A profile photo over 1 MB was refused, for a picture the server renders at 256 square.

The picker hands back the ORIGINAL capture — several megabytes at 4000px on a recent
phone — and `useAvatarUpload` sent it untouched. The recipe media picker has shrunk its
photos since the day the identical upload failed there, and the constants file it added
even documents the reverse proxy's 1 MB default that does the refusing. None of it
reached the avatar path, because the shrinker was written inside the create-recipe page
folder where the only other screen that uploads photos could not see it.

*Guard:* `shrinkForUpload` moved to `base/utils/` (two consumers, per rule 14), takes the
bound as a parameter — an avatar's budget is not a recipe photo's — and a test drives the
hook to assert the shrunk URI is what gets uploaded, name and MIME type derived from it
rather than from the original.

*The class:* **a fix that lives in a page folder is a fix one screen got.** When the same
bug can arrive through two doors, the repair belongs where both can reach it — and the
second door is worth opening at the time, because nobody goes looking for it later.

*A second lesson, from the review of that same fix:* the shrink was inserted BEFORE
`setIsUploading(true)`, because that is where the code that produces the file goes. But a
re-encode of a 4000px capture is a real pass over the image, so it opened a window with no
spinner, an enabled button, and a re-entrancy guard (`if (isUploading) return`) that could
not fire — two taps started two flights and the later upload won the avatar. **A busy flag
belongs around the work, not around the request.** Making an operation slower moves what
has to be inside it.

---

## The app launched to a black screen on iOS 27

*Symptom:* on the iPhone Duo (iOS 27.1) the app started, the process stayed alive, and the
screen stayed black. On iOS 26.4 the same build was fine.

*Root cause:* iOS 27 requires the scene life cycle. Declaring a complete
`UIApplicationSceneManifest` stopped the launch assertion and changed nothing visible,
because `AppDelegate` still created the `UIWindow` in `didFinishLaunchingWithOptions` and
started React Native into it — a window UIKit never presents once the app is scene-based.
Expo 57 ships the missing half (`ExpoAppSceneDelegate`), but its SDK 57 prebuild template
still generates the app-life-cycle delegate; the template only adopts the scene delegate in
SDK 58. `plugins/withIosSceneDelegate.js` applies the SDK 58 wiring to the SDK 57 template.

*What now prevents a recurrence:* `plugins/__tests__/withIosSceneDelegate.test.js`, and the
plugin throwing instead of skipping when the template stops matching.

*The class:* **a process that is alive is not a screen that is drawn, and a config that
reads right is not an artifact that works.** Two of the three parts of this fix produce no
error on their own — the manifest without the delegate boots to black, the delegate without
the manifest is never asked for — so only the running app is evidence. This is the same
lesson as the `UIBackgroundModes` rejection (rule 23c): check the artifact, and where the
artifact is a screen, look at the screen.

*A second lesson, from the same upgrade:* `StyleSheet.absoluteFillObject` was **removed**
in React Native 0.86, runtime included. Eight overlays would have read `undefined` and
silently lost their fill — no crash, no warning, just layout that is wrong. `tsc` is what
caught it, which is the argument for running the type gate against a dependency bump
rather than only against hand-written changes.

---

## The owner's photo controls were drawn where nobody could press them

*Symptom:* "webde fotoğraf ekleme butonu yok mobilde de gözükmüyor" — on the web the owner of a
recipe could only delete it, and on the phone neither photo control was visible.

*Root cause:* two different faults behind one report. On the web the controls genuinely did not
exist: adding and removing live in `MediaGallery`, which only the mobile layout renders, and the
web detail draws its own hero. On mobile both were rendered and both were unreachable —
`MobileRecipeDetail` pulls its content card up over the hero by `spacing.xxl` (32) and that card
is a LATER SIBLING, so it paints and hit-tests above it; the add button at `bottom: 12` standing
32 tall had twenty of its points buried and its centred icon with them. The remove button was
pinned to `top: 12` of a hero that runs edge to edge under the status bar, in the corner
`RecipeFloatingActions` already occupies.

*What now prevents a recurrence:* `media-gallery.owner-controls.test.tsx` asserts the cluster's
offset clears the overlap AND tracks it, and `mobileContentOverlap` is one constant the card's
margin and the controls' offset both spend.

*The class:* **rendered is not reachable, and a presence test cannot tell the difference.** A test
asking "is the button in the tree?" passed for the entire life of this bug. When a screen stacks
siblings with a negative margin, the overlap is a real layout fact that has to be a named value
both sides read — written twice it drifts, and the drift is invisible because the thing on top is
opaque. Anything interactive inside that band is not merely hard to see; the press lands on the
wrong view.

---

## The assistant "never asked" for the microphone

*Symptom:* on the live iOS build the assistant did not ask for microphone permission, so voice
never worked.

*Root cause:* it did ask — once. **iOS presents that prompt exactly one time, ever.** After the
first answer `AudioManager.requestRecordingPermissions()` returns `Denied` immediately and draws
no dialog at all. The app turned that into a sentence on the panel — "Recipely needs the
microphone to hear you." — and nothing else. Every later press repeated the sentence and asked
nothing, which from the user's side is indistinguishable from an app that never asks. The plist
key, the request call and the order (`ensureAccess` runs before any network work) were all
correct; what was missing was the way out.

*What now prevents a recurrence:* `assistant-panel.microphone-denied.test.tsx` — the denied
notice offers Settings, and only for that reason.

*The class:* **a permission the OS will only ask about once needs an answer for the second time
the user asks.** Any one-shot system grant — microphone, camera, notifications, photos — has two
states worth designing for, not one: not yet asked (the prompt does the work) and already
refused (the prompt is gone and the only remaining door is Settings). A screen that states the
requirement without offering that door is a dead end that looks like a bug in the request, and
it sends everyone hunting the wrong layer — the plist, the native module, the call order — none
of which is broken.

*Second instance, same class:* the recipe editor's photo picker returned an empty list on a
refused library permission — the "Add photos" button simply did nothing. It now says so and
offers Settings (`use-media-pick.test.tsx`). The camera and the library are asked through one
`askPickSource`, so the three photo flows cannot drift apart on which sources they offer.

### A written section heading was read as an ingredient

*Symptom:* a pasted trileçe (cake, caramel, milk syrup) showed as one undivided ingredient list.
*Why:* only a leading `#` counted as a group heading; people and recipe sites write "Trileçenin karameli için:".
*Guard:* `isIngredientGroup` also accepts a short colon-terminated line with no digits (`ingredient-group.test.ts`); the backend prompt keeps user sections as groups.

---
*Symptom:* after removing the last photo of a gallery while viewing it, the counter read "3 / 2" and the remove button vanished; the cover itself could never be removed.
*Why:* the gallery's active index only moves on a scroll event, and removing a slide scrolls nothing; the cover of a cover-only recipe maps to an item with no id, and removal was keyed on the id.
*Guard:* every read goes through an index clamped to the current list (`media-gallery.removal.test.tsx`); removal takes the `MediaItem` and `RecipeEntity.isCover` routes the cover to its own request (`recipe-detail-store-photos.test.ts`).

### CI called a fresh project map stale

*Symptom:* `check:structure` passed locally and failed in CI with "PROJECT-MAP.md is stale".
*Why:* the fingerprint listed empty folders, which exist on a laptop after a move but never in a git checkout, and sorted with locale-dependent `localeCompare`.
*Guard:* `generate-map.mjs` derives folders from files and sorts by code point; an empty folder or a different locale no longer changes it.

### A section heading printed twice

*Symptom:* the mobile recipe detail read "Besin değerleri" twice — the screen's section header, then the nutrition card's own title under it.
*Why:* the card was written as a self-contained section and later placed under a `SectionHeader`; neither side knew the other also titled it.
*Guard:* the nutrition panel takes no title and the placing screen owns the one heading (`recipe-overview.nutrition-heading.test.tsx` counts it). A section body under `base/` or `items/` should not render a heading of its own.

### A wire value and a clipped label on the phone's stat tiles

*Symptom:* the phone's recipe detail printed difficulty as "EASY" while the web sidebar said "Easy", and on a 320pt phone the tile labels were cut to an ellipsis.
*Why:* the mobile tile passed the raw `Difficulty` through where the web one went through `difficultyLabel`; each label was pinned to `numberOfLines={1}` inside a quarter of the card.
*Guard:* `recipe-meta-card.test.tsx` asserts the translated label and that no stat label carries `numberOfLines`; the grid folds to two columns from the card's own measured width (`statGrid.narrowMaxWidth`). **A display vocabulary goes through its one label function on every platform** — two renderings of the same field is where one of them forgets.

### A portrait photo cropped to a sliver in the detail hero

*Symptom:* the detail hero cropped a portrait photo to a sliver (hands and pots) — a phone shot of a dish lost the dish and kept a band from its middle.
*Why:* every photo was drawn `cover` into a 4:3 frame, whatever its own shape; a crop decision was made without knowing either ratio.
*Guard:* `smart-photo.portrait.test.tsx` asserts a portrait source renders `contain` over a blurred `cover` copy and a landscape one stays cropped; the rule is one pure function (`isPortraitPhoto`) fed the photo's DECODED size and the frame's MEASURED one. **Decide how to fit a picture from measured ratios, never from the frame's nominal one** — a capped frame is wider than its ratio says.

### A photo-less recipe drew a blank frame instead of the empty hero

*Symptom:* an owner's recipe with no photo showed a blank frame with a Remove button and an empty thumb instead of the "add first photo" state.
*Why:* the detail hook built the hero list itself and always wrapped the cover — `''` included — as a one-photo gallery, so the viewer never saw an empty list.
*Guard:* `RecipeEntity.heroPhotos` owns the rule (gallery images, else a non-blank cover with its focus) and `photoCount` derives from it; `use-recipe-detail.test.tsx` and `recipe-entity.test.ts` pin the blank-cover case. **A derivation over an entity's props lives on the entity** (rule 19) — a copy of it in a hook is where the edge case goes missing.

### A pager's own animated scroll was reported as a swipe

*Symptom:* jumping from photo 1 to photo 5 with an arrow or a thumb flickered the counter through 2, 3 and 4.
*Why:* `onScroll` fires during the pager's own animated `scrollToOffset` as well as during a drag, and every event was reported.
*Guard:* the pager ignores scroll events while its own scroll is in flight and a drag cancels that; `photo-pager.test.tsx`. **A scroll handler must know whether the user or the code moved the list.**

### A failure the server spelled as a success

*Symptom:* after an import failed (a Facebook reel, a too-long TikTok), the inbox row read "Your imported recipe is ready" and did nothing when tapped.
*Why:* the backend records a failed import as `import_done` with no draft and no recipe, and the row trusted the type.
*Guard:* `toNotifItem` resolves that shape to `import_failed`, which has its own copy; `model/__tests__/to-notif-item.test.ts` and `notif-row-copy.test.tsx`. **A type that covers both outcomes is told apart by its payload, at the one place the kind is resolved.**

### A spoken label typed in English

*Symptom:* on the mobile recipe detail in Turkish, the bookmark button announced "Add to favorites" while share, copy and like spoke Turkish.
*Why:* the label was a string literal in `recipe-floating-actions.tsx`; nothing visible changes, so no screenshot or snapshot could see it.
*Guard:* the label reads `t().recipes.save/saved`; `recipe-floating-actions.save-label.test.tsx`, and `check:structure` rule AH rejects any word-bearing string literal in an `accessibilityLabel`. **An accessibility label is copy; it goes through the catalogue like any other.**

### A difficulty saved as an English word

*Symptom:* on a Turkish phone the recipe detail showed an English "Medium" chip under the nutrition card, beside a difficulty that correctly read "Orta"; the editor's difficulty toggle read "Easy / Medium / Hard".
*Why:* two `Record<Difficulty, string>` maps of English words. One labelled the toggle; the other was written into `tags` on every save, where it became stored data nothing could translate — 25 production recipes carry it.
*Guard:* the toggle uses `difficultyLabel`, Save sends no tags, and `withoutDifficultyTags` drops the legacy rows in the mapper; `recipe-spec-card.difficulty-label.test.tsx`, `build-recipe-input.test.ts`, `recipe-mapper.test.ts`. `check:structure` rule AI rejects an enum-keyed map to a capitalised English word in presentation. **A vocabulary is labelled at render time; never store its label.**

### A save that raced its own draft autosave

*Symptom:* a recipe saved right after "Generate recipe" published without its AI mark, and a ghost copy of its draft came back in My Recipes after the save.
*Why:* the draft autosave is debounced 500ms. A save inside that window sent `fromDraftId` for a draft not yet written (the server reads the draft's prompt to know a model wrote it), and the timer then fired after the save had retired the draft.
*Guard:* `useDraftAutosave` returns `flush` beside `cancel`; `useRecipeSave` flushes before the create and stops autosaving before retiring the draft. `use-draft-autosave.test.tsx` and `use-recipe-save.test.tsx` pin the order. **Every path that ends the draft's life must settle the pending autosave first** — discard already did, save did not.

## Every import notification wore the Instagram logo

**Symptom.** The in-app notifications list drew the Instagram logo on every
import row — TikTok, YouTube, Facebook and web imports included — and no row
said where the recipe came from, while the push for the same import did.

**Cause.** The platform only ever lived in the push sentence. The backend's
notification row stored the recipe title and nothing about the source, so the
app had no field to render and `useKindMeta` hard-coded `logo-instagram` for
both import kinds — a default from when Instagram was the only importer.

**Now.** The backend stores `sourcePlatform` / `sourceHandle` on the row
(backend PR #360) and the list DTO carries them through the entity to the row,
which draws the shared `ProvenanceSeal` and the detail screen's
`recipes.origin*` sentence. A row with no platform shows a neutral
`download-outline` icon. Guard: `notif-row-provenance.test.tsx` (fails against
the old row), `notification-repository.test.ts`, `to-notif-item.test.ts`.

*The class:* **a fact that exists only inside a sentence cannot be drawn.** When
a second surface (the feed) must show what the first (the push) says, store the
fact, not just the wording — and never let a "default" icon name one specific
source.

## An accessibility prop on a drawing, rendered as a DOM attribute

The food diary's status marker hid itself from screen readers with
`accessibilityElementsHidden` and `importantForAccessibility` set directly on its
react-native-svg `<Svg>`. Native ignores those there; on the web react-native-svg
passes every prop it does not know straight to the DOM `<svg>`, so React logged an
unknown-prop error for every date cell on the calendar.

*Now:* the hiding props sit on a `View` wrapping the `<Svg>` (the cell around it is
the accessible element and speaks the status). Rule AJ refuses any `accessib*` or
`importantForAccessibility` prop on an `<Svg>` opening tag.

*The class:* **a cross-platform library is only cross-platform for the props it
declares.** Anything else falls through to the host element, and on the web the
host element is HTML. Put behaviour props on a React Native view you own.

## Targets too small to press, and a label measured before its font loaded

The device-matrix suite (recipely-tests `tests/matrix`, 13 device shapes × 3 engines)
found two classes on its first run:

- **Pointer targets under 24×24 CSS px** (WCAG 2.2 AA 2.5.8) on every touch device:
  the onboarding page dots (7×7), login "Create account" (22 tall), the register
  terms row (23) and "Sign in" link (19), and the comment and recipe-stat Like
  buttons (22). *Now:* each carries `targetSizes.min` (an unscaled 24, kept out of
  the scaled ladders so a small screen never shrinks it).
- **"Filter & S…" on a 344px Galaxy Z Fold cover screen**: the FAB measured its
  width once, on the first layout — before the web font loaded — and pinned it.
  *Now:* at rest the FAB takes its natural width and the morph uses the widest
  layout seen.

*Guard:* the matrix spec fails on any target under 24px (inline text links exempt, as
WCAG exempts them), page overflow, off-screen content or the error screen.
*The class:* **a size measured once is a size measured too early; and a target is
the box you can hit, not the glyph you can see.**
## A web app served with no security headers, and a redirect a backslash could bend

- **No security header at all** on either Firebase hosting target: the site could
  be framed by any origin (clickjacking), MIME-sniffed, and leaked full referrers.
  *Now:* `**` carries nosniff, `X-Frame-Options: SAMEORIGIN` + `frame-ancestors 'self'` (Firebase Auth frames its own host),
  `Referrer-Policy`, `Permissions-Policy` (camera/microphone self only), COOP
  `same-origin-allow-popups` (Google sign-in popups still work) and HSTS.
  *Guard:* `check:structure` rule AN fails when a target lacks any of them.
- **`/login?redirect=` accepted `/\evil.com`**: the check refused `//` but browsers
  normalise a backslash to a slash, and an encoded `%2F` / `%5C` or a control
  character slipped past too. *Now:* `AppPatterns.unsafeRedirectChar` / `encodedSlash` (path only) reject them;
  pinned by `resolve-redirect.test.ts` (a query may still carry an encoded slash).

*The class:* **a check on a URL string must see it the way the browser will: decode
and normalise first, or refuse what could normalise into something else.**

## Secrets committed by staging everything

**A copy of a real `.env` (`.env.bak.<timestamp>`) was committed to recipely-backend with `git add -A`
(#376) and promoted to main,** because `.gitignore` named `.env` but not its copies.
*Guard:* `scripts/guard-secrets.mjs` in both repos — pre-commit on staged files, `check:structure`
(CI) on every tracked file — refuses env files and copies, key/certificate files, and text that looks
like a private key or API token; `.gitignore` ignores every `.env.*` but `.env.example`. A Claude Code
hook also refuses `git add -A` / `.` / `-u` and `git commit -a`.
*The class:* **an ignore rule that names the exact file misses its copies; check what is going in.**

## Three copies of "count me in", one without a floor

- **An optimistic recipe unlike on a stale `0` would have shown `-1` likes**: `likesStore.toggle`
  subtracted one with no floor, while the comment like and the follower count — the same rule
  written twice more — clamped at zero. *Now:* all three go through the `ViewerReaction` value
  object (`domain/common/viewer-reaction.ts`), which moves the count with the viewer and never
  below zero. *Guard:* `viewer-reaction.test.ts`, and the count-floor case in
  `likes-store.sync.test.ts`.

*The class:* **a rule written in three places drifts in one of them; give it one home.**

---

## Every iOS build failed after the web CSP and Firebase 26 landed

**Symptom:** caught in the closing visual check, before any release. `pod install`
refused the Podfile ("Use dynamic linkage … or Opt out of SPM"), and once past that,
xcodebuild stopped at "Failed to parse firebase.json, check for syntax errors". CI does
not build iOS on `dev`, so nothing went red; the next `main` push would have shipped no
TestFlight build.

**Root cause:** two at once. React Native Firebase 26 resolves Firebase through Swift
Package Manager by default, which does not combine with our static frameworks. And its
iOS build phase pastes `firebase.json` into a single-quoted Ruby string, so the CSP's
`'self'` / `'sha256-…'` (full CSP, #531) ended the string early.

**Fix:** `"disableSPM": true` on the `@react-native-firebase/app` plugin in `app.json`;
`firebase.json` writes every apostrophe as `\u0027` (same parsed value), and
`assert-csp-inline-scripts.mjs --write` keeps it that way.

**Guard:** `check:structure` rule AN fails on a raw apostrophe in `firebase.json`.
Native-affecting changes (dependency majors, `app.json` plugins, `firebase.json`) get a
local iOS and Android build before merge — the CI on `dev` builds neither.


---

## A guest's wide web feed asked for their favorites and got a 401

**Symptom:** found in the closing web check — every guest visit to the feed at desktop
width logged `401 GET /me/favorites`.

**Root cause:** `useRecipeList` loads the saved set for the grid cards' bookmark whenever
the grid is wide, without asking whether anyone is signed in.

**Fix:** the load waits for a signed-in user (and runs again when one signs in).
Covered by "does not ask a guest for their saved recipes" (`use-recipe-list.test.tsx`),
red without the fix. **A `/me/*` read needs a signed-in user first.**

---

## Render storms: one keystroke or one tick re-rendered a whole screen

**Symptom:** a running cook timer re-rendered the entire recipe detail every second;
each character typed into the shopping "add" field or the comment box re-rendered every
row of the list or the whole recipe; scrolling the feed re-rendered every visible card.
In the background the one-second clock kept waking the JS thread with no timer running,
the unread badge was polled twice a minute for a hidden app, and every return to the
feed re-requested page 1.

**Root cause:** state or subscriptions held one level too high, and identities minted per
render. A hook subscribed to the tick only to reach start/stop; drafts lived in the
screen hook instead of the field; a curried `openRecipe(id)` or an inline arrow handed a
memoised row a new prop each render (outside `strictMode`, `FlatList` calls `renderItem`
for every visible cell on each of its renders, so only a memoised row with stable props
bails out); inline `ItemSeparatorComponent`s remounted; background work never asked
whether anything needed it.

**Fix:** state lives with the component that reads it (`useShoppingAddDraft`,
`useCommentDraft`); rows are `memo` and take id handlers (`onOpen(id)`); renderers and
separators are stable; the tick listens only while a timer runs; the poll skips unless
`AppState` is active; the feed refetches on focus only after `FEED_STALE_AFTER_MS`.

**Guard:** render-count and timer-count tests, each red without its fix —
`use-recipe-detail-assistant.test.tsx`, `feed-row-view.test.tsx`,
`shopping-add-field-typing.test.tsx`, `recipe-comments-section.typing.test.tsx`,
`my-recipes-list.renders.test.tsx`, `use-timer-notification-sync.test.tsx`,
`use-unread-notifications-sync.test.tsx`, `use-recipe-list.test.tsx`.
**Keep high-frequency state at the leaf that shows it, and give memoised rows nothing
that is new on every render.**

## The web CSP blocked AdSense's ad-quality frame (2026-10-08)

**Symptom:** with the new Content-Security-Policy (dev, #531), the feed's ad unit loaded and
requested an ad, but the browser refused `ep2.adtrafficquality.google/sodar/…/runner.html`
(`frame-src`). That frame is AdSense's traffic-quality check; without it the unit serves
as unverified traffic. Found by loading the live page with dev's CSP injected and listening
for `securitypolicyviolation`.

**Fix:** `frame-src` allows `https://*.adtrafficquality.google` in both hosting targets.
`check:structure` rule AN now requires every AdSense host (`*.googlesyndication.com`,
`*.doubleclick.net`, `*.adtrafficquality.google`, `*.google.com`) in BOTH `script-src` and
`frame-src`; red without the fix. **An ad network loads scripts and frames from the same
hosts: allow-list them in both directives.**

## Failure states in red where the rest of the app shows amber (2026-10-08)

**Symptom:** `ErrorState` defaults to the danger surface. The automations screens and the
shopping list built their failure states from a `Failure` without passing a severity, so an
offline error was red there and amber everywhere else; the EMPTY shopping list (not a
failure at all) wore the red disc too. Found by the app-wide audit.

**Fix:** `severity={failureSeverity(failure)}` on every failure state; `SeverityType.Neutral`
for the empty list and "Instagram not configured". Covered by `shopping-list-screen.test.tsx`
(the empty state is neutral) and `check:structure` rule AQ, which fails on any `ErrorState`
built with `failureIcon(...)` but no `severity=`. **A state that is not an error says so; a
failure state says how bad it is.**

---

## The register subtitle sat under the card that overlaps the hero (2026-10-08)

**Symptom:** on a phone, "Join Recipely to save and share recipes." was invisible: the register
card is pulled up over the hero by `decorSizes.cardOverlap` (40) while the hero reserved only
`spacing.xl` (24) below the subtitle. Seen in the screenshots for the auth-field cleanup.

**Fix:** the hero's bottom padding is `spacing.xl + decorSizes.cardOverlap` — the same named value
the card's negative margin spends. Covered by `register-hero-subtitle-under-card.test.tsx`.
Same class as "The owner's photo controls were drawn where nobody could press them": **a negative
margin is a layout fact both siblings must read from one constant.**

---

## The assistant's diary chips spoke English in every language (2026-10-08)

**Symptom:** after "add two glasses of water" the transcript chip read `water 7/8 glasses on
2026-10-08` — in Turkish, German, Japanese alike. The chip shows a handler's `title` (when it is
short and unstructured); the diary handlers used `title` for the sentence they wrote for the model.

**Fix:** `AssistantActionResultType.summary` carries text for the model and is never shown; the
diary handlers (water, goals, select day, search, log / change / remove food, meal log) moved their
sentences there; so did `readScreen` (the screen reading) and both `readIngredients` handlers.
Covered by `use-assistant-diary-actions.test.tsx` ("puts no English sentence on the transcript
chip…") and `check:structure` rule AR: in any file that builds an action result, a `title:`
expression may not contain a string literal or a `.join(` — even inside a ternary. **A field a person reads is not a channel for talking to the model.**

---

## Releases with new features were tagged as patches (2026-10-08)

**Symptom:** v1.1.15 shipped shopping list, meal logging, portion scaling and cooking mode — three
`feat` commits — and CI tagged it as a patch. Nothing failed; the tag step was green.

**Fix:** the `bump` step in `ci.yml` tested the log with `echo "$log" | grep -qE '^feat…'`. `grep -q`
exits on its first match; once the log since the last tag outgrew the pipe buffer, `echo` died of
SIGPIPE and `set -o pipefail` made the `if` false — silently, so it fell through to `patch`. The
bigger the release, the surer it was to be called a patch. The greps now read here-strings
(`grep -qE … <<<"$log"`). Covered by `scripts/__tests__/release-version-bump.test.js`, which runs the
real step against a scratch repository with a multi-megabyte log, and which forbids piping a
variable into `grep -q` or `head` anywhere in the workflow. Same class as the dev distribution
gate's `| head`: **under `pipefail`, a reader that exits early is a bug that depends on input
SIZE — and inside an `if` it does not fail, it lies.**

**Second copy of the rule:** `scripts/generate-changelog.mjs` headed unreleased work with the last
tag patch-bumped, so CHANGELOG.md would have announced the first minor release as `1.1.16`. It now
asks `scripts/next-version.mjs`, which states ci.yml's major / minor / patch rule once; covered by
`scripts/__tests__/changelog-next-version.test.js`. **A version rule written in two places drifts —
when the bump rule changes, change both, and test both against the same cases.**

---

## App Review rejected 1.2.0: a tracking consent form without App Tracking Transparency (2026-10-09)

**Symptom:** Guideline 5.1.2(i). In the EEA, Google's UMP form ("personalised advertising… 210
partners") opened on the welcome screen, yet iOS was never asked for tracking permission and the
privacy label said "no tracking". Apple reads the form as the app admitting it tracks.

**Fix:** `AdsService.run` now asks ATT (`request-tracking-permission.ts`, which waits for the app to
be `active` — iOS drops an earlier request without a prompt) before the consent gather and the SDK
init; the `expo-tracking-transparency` plugin writes `NSUserTrackingUsageDescription`. Covered by
`ads-service.test.ts` ("asks for tracking permission before the consent form and the SDK") and
`request-tracking-permission.test.ts`, which also fails if `app.json` installs the ads SDK without
the ATT usage string. **What a consent form says is a privacy claim: the OS permission and the App
Store label have to say the same thing.**

**Rejected again, the other way round (5.1.1(iv), 2026-10-10):** with ATT first, a user who chose
"Ask App Not to Track" was then shown the consent form asking about personalised ads, the same
question a second time. The order is now consent form → ATT → SDK, and ATT is skipped where the form
was answered without personalised ads (`AdsService.mayAskTracking`). Covered by `ads-service.test.ts`
("shows the consent form before tracking permission…", "does not ask for tracking after the form was
answered without personalised ads"). **A privacy question is asked once: the order of two prompts is
part of what they say.**

---

## One tap destroyed what could not come back (2026-10-10)

**Symptom:** the trash icon on a draft row and on the user's own comment deleted at once. The
voice path for the same draft delete asked first, and `comments.deleteConfirm` sat unused in all
fourteen catalogues. **Fix:** both taps open a `ConfirmSheet` (the draft shares the assistant's
pending value, so a spoken "yes" answers the same sheet). *Guard:* `draft-delete-confirm.test.tsx`
and the "deleting a comment" cases in `use-recipe-detail.test.tsx`. **An irreversible action asks,
whichever limb started it.**

## A failed next page looked like the end of the list (2026-10-10)

**Symptom:** on a flaky connection the spinner under notifications, Chefs, a creator's recipes,
drafts or the automations lists disappeared and the list simply ended — for the rest of the session,
because `onEndReached` does not fire again when the content length has not changed. The loader
recorded `moreFailure`; only the shopping list read it. **Fix:** `FeedFooter` takes `failure` +
`onRetry` and shows "Couldn't load more · Try again"; every `PagedListLoader` list passes both.
*Guard:* `feed-footer.test.tsx`. **A failure state that nothing renders is a success state.**

## A setting that existed and could not be reached (2026-10-10)

**Symptom:** a user who accepted the feed's reminders offer had no way to turn reminders off: the
switch lived on `/settings`, which nothing links to, and Profile's own copy of the settings list
had no reminders section. **Fix:** the section moved to `base/widgets/settings/` and Profile renders
it. *Guard:* `profile-settings-sections.reminders.test.tsx`. **Two copies of one list drift; the
copy users see is the one that counts.**

## A guest's tab press answered with a silent login wall (2026-10-10)

**Symptom:** a guest tapping My Recipes, Diary, Profile or the bell was bounced by the auth guard to
a login form with no tab bar and no reason. **Fix:** `useGuestRouteGate` keeps the guest where they
are and opens the sign-in sheet with what the page holds; Sign in returns them to it. Guest browsing
is unchanged (App Review 5.1.1(v)). *Guard:* `root-tab-bar.test.tsx`, the guest case in
`notifications-bell-button.test.tsx`. **A wall without a sign reads as a broken button.**

## A disabled button that never said why (2026-10-10)

**Symptom:** register's Sign up stayed grey until every rule passed, and the message naming the
failing rule appeared only from the keyboard's Return key — a forgotten terms box read as a dead
button. **Fix:** the button stays pressable (loading still blocks a double submit) and names the
first failing rule. *Guard:* `register-form.submit.test.tsx`. **Disable a button only while it is
busy; otherwise let the press explain.**

## The way back dropped between two forms (2026-10-10)

**Symptom:** a guest who tapped Save → Sign in → Sign up → verified landed on the feed, not the
recipe. Login honoured `redirect`; register and verify-code never received it. **Fix:** the
redirect rides login → register → verify-code and every exit resolves it (`resolveRedirect`, now in
`navigation/`). *Guard:* `register-form.submit.test.tsx`. **A parameter a flow promises must cross
every screen of the flow.**

## Work lost or messages missed on the way out (2026-10-10)

**Symptom:** Edit Profile's back dropped an edited bio without asking; action toasts ("View",
"Retry") vanished after 4 s and were never spoken by VoiceOver (the live region is Android-only);
sign-out landed on a login form with no tab bar in a guest-first app. **Fix:** a Discard / Keep
editing sheet when dirty; action toasts stay ≥ 8 s (twice that under a screen reader) and every
toast and form banner is announced on iOS (`useAnnounce`); sign-out goes to the feed with a
"Signed out" toast. *Guard:* `use-edit-profile.discard.test.tsx`, `toast.timing.test.tsx`, the
sign-out test in `profile-settings-sections.sign-out.test.tsx`. **Leaving should never cost the
user something they did not choose to give up.**

---

## Audit follow-ups, Oct 2026: four small classes

**A removal with no way back.** Removing a diary entry or a shopping item was final. *Now:* both show an
Undo toast that logs the same thing again (`FoodLogEntryEntity.toNew`, `ShoppingItemEntity.toDraft`).
*The class:* **an action the user can do by accident needs a confirm or an undo — undo for light ones.**

**A number that looks like a link and is not.** Profile's "Recipes" and "Saved" counts did nothing on tap.
*Now:* they open those My Recipes tabs. *The class:* **if it reads as navigation, it navigates.**

**An empty state that answers the wrong question.** With the Unread filter on and nothing unread, the inbox
said "No notifications yet". *Now:* "You're all caught up" + Show all (`notifications-empty.test.tsx`); a
failed "Mark all read" is said, and the list pulls to refresh. *The class:* **an empty list says why it is
empty, from the filter the user chose.**

**A question asked again after it was answered.** A guest who tapped "Explore" saw the welcome carousel on
every launch (`use-onboarding.test.tsx`). *The class:* **a choice the user made is remembered.**

## Three ways to lose work or a tap

**A screen with no way out while it waits.** Once "Generate" was pressed, create-recipe had no close until the
model answered. *Now:* a close from the first frame returns to the prompt, text kept; the late answer is dropped
(`generating-view.test.tsx`). *The class:* **a wait the user did not choose has a cancel.**

**A back gesture that skipped the question the close button asks.** Android back and the iOS swipe left
create-recipe and Edit Profile with the work gone. *Now:* `useLeaveGuard` holds the gesture, asks the screen's own
"keep or discard" question, and replays the gesture after the answer (`use-leave-guard.test.tsx`). *The class:*
**every way out of a screen with unsaved work asks the same question — not only the close button.**

**One global "busy" flag for many independent taps.** While one card's Save was on its way, a tap on another
card's Save was silently dropped, and unsaving from the Saved tab had no undo. *Now:* `favoritesStore.pending`
guards each recipe on its own; unsave offers Undo (`use-save-recipe.test.tsx`, `favorites-store.test.ts`).
*The class:* **an in-flight guard is keyed by what it protects.**
## A feature with one hidden way in

**The shopping list could only be reached from a row deep in Profile** (plus a My Recipes button and toasts);
in the prototype it could not be reached at all. *Now:* a cart with a to-buy badge sits left of the bell on every
tab bar and in the web header (`shopping-cart-button.test.tsx`), and a guest gets a reason instead of a wall.
*The class:* **every feature the user keeps coming back to has an entry point on the surfaces they already
look at — the tab bar or the header — not only inside a settings-like page.** A route → entry point table lives
in the prototype's `navigation-entry-points-rn-spec.md`.

## Counts and copies that told a smaller truth

**A count of what was loaded, shown as the count of what exists.** The feed said "20 recipes" when the server
matched 340, and the web filter dialog's "Show results (N)" counted the filters already applied, not the ones
being edited. *Now:* the feed keeps the page envelope's `total`; the dialog shows no number. *The class:* **a count
the user reads as "how many there are" comes from the server's total, never from loaded rows.**

**"{count} {word}" concatenation.** It said "1 results" and used one fixed form in Russian and Arabic.
*Now:* `pluralCount` picks the CLDR form (`Intl.PluralRules`) from six forms every locale lists
(`plural-count.test.ts`). *The class:* **a number and its noun are one translated string with plural forms.**

**Two copies of one settings screen.** Profile's settings and `/settings` drifted (Reminders in one, Send feedback
in the other). *Now:* `/settings` redirects to Profile, which holds every setting and the assistant's settings
words. *The class:* **one screen, one copy; a legacy route redirects rather than duplicates.**

## A release build that allowed plain HTTP

**Store builds accepted cleartext traffic for years after the reason was gone.** `usesCleartextTraffic: true`
and `NSAllowsArbitraryLoads: true` went into `app.json` in #3 for a local http backend and shipped in every
release since; nothing used them, but nothing stopped a stray `http://` URL from leaving the phone unencrypted
either. *Now:* both are gone (debug builds keep Metro's cleartext through their own debug manifest and iOS's
local-networking exemption), and `check:structure` rule AT fails on either coming back. The backend's one plain
`/api/v1` reply — the 400 for a body the JSON parser cannot read — now goes out inside the AES envelope too
(recipely-backend `mount-json-parsing.test.ts`). *The class:* **a development convenience in a build config
is a release setting; it ships unless a gate says otherwise.**
## A JavaScript API the phones do not have

**v1.4.0 opened on the crash screen on iOS and Android.** `pluralCount` (#576) called
`new Intl.PluralRules`, which Hermes — the engine of both native builds — does not ship (it has only
`Intl.Collator`, `DateTimeFormat` and `NumberFormat`). Browsers and Jest's Node have it, so lint, tsc,
4,300 tests and the web build were all green; the first render of the recipe feed's count threw into
`AppErrorBoundary`. *Now:* `pluralCategory` carries CLDR's integer rules for the 14 languages, held equal
to Node's ICU for every count up to 1,200 and the millions (`plural-category.test.ts`, which also runs
`pluralCount` with `Intl.PluralRules` removed), and `check:structure` rule AU refuses every Intl API Hermes
lacks. *The class:* **a platform API that exists in the browser and in Node is not proof it exists on the
phone — the native engine is the narrowest runtime the code ships to, and only a native build exercises it.**

## Grey text that disappeared on dark cards

**Captions, tab icons and card metadata were barely readable in dark mode.** The dark palette reused
the light theme's slate grey (`#64748B`) as `textMuted`: 3.65:1 on the Pearl White dark page, 2.52:1 on
its cards, and the other dark themes' own greys sat at 3.2–3.5:1 on cards. The contrast tests checked
muted text only against the page background, never against `surface`, where most of it sits. Error
text (4.27:1) and the like heart (2.78:1) fell short on Emerald Garden cards the same way. *Now:*
dark greys, `danger` and `likeActive` are chosen for the card, and `themes.test.ts` holds every dark
theme to 4.5:1 for muted, tab, error and primary text on `surface` and 3:1 for the heart. *The class:*
**a colour is checked against the surface it is drawn on — in dark mode the card, not the page, is
the lowest-contrast background.**

## A web photo upload that failed without a word

**On the web the profile photo neither changed nor showed an error.** The picked photo is read with
`fetch()` of its `blob:` / `data:` address before the multipart request is built, and the site's
Content-Security-Policy allowed `connect-src` only `'self'`, `https:` and the assistant's socket — so
the browser refused the read, `appendFilePart` threw, and the avatar hook had a `try/finally` with no
`catch`: an unhandled rejection, no request, no dialog. Recipe photos and file imports used the same
read. *Now:* `connect-src` admits `blob:` and `data:` on every hosting target,
`assert-csp-inline-scripts.mjs` fails the web build if either is missing, and the avatar hook turns any
throw after the pick into the upload error (`use-avatar-upload.test.tsx`). *The class:* **a step that
can throw before the request is part of the request — catch it where the user is told, and check the
browser's policy for every scheme the app reads from, not only the ones it calls.**

## A page cached for an hour that pointed at a bundle that was gone

**After the v1.5.0 web deploy a visitor sat on the splash until they reloaded.** Firebase gave every
clean URL (`/`, `/recipes/<id>`, …) its default `max-age=3600`; the no-cache rule matched only
`**/*.html`, which those requests never are. A browser holding the previous `index.html` asked for the
previous hashed bundle, which the new release no longer had (404), so the app never started — and the
splash, rendered into the static HTML, never left. *Now:* extension-less paths answer `no-cache`
(revalidated on every visit, still a cheap 304), and the splash is not rendered on the web at all.
*The class:* **an HTML page and the hashed assets it names must expire together — a cached page is
only as good as the files it points at.**

## A list that stopped at its first page and counted what it held

**An account with 31 recipes showed 20 in My Recipes → Created, and never more.** The Created list
asked for page 1 only — `listMyRecipes()` with no page — and its store kept the rows but threw away the
envelope's `total` and `hasMore`, so scrolling found nothing to load and the tab count was the 20 it
held. Saved and Liked did the same with one 100-row page; the notifications filter's "All" count read
the loaded rows too. *Now:* the three lists keep a `ListPaging` (page, total, hasMore) beside their
rows, load the next page at the list's end until `hasMore` is false, and every count reads the
server's `total` (`created-recipes-store.crud.test.ts`, "paging to the end"). *The class:* **a paged
endpoint's envelope is part of the answer — a list that drops `total` and `hasMore` has quietly
become its first page, and a count of loaded rows is not a count.**

## My Recipes paging skipped rows, stalled silently, or stopped for good

The Saved, Liked and Created lists paged by hand (#592) without three rules `PagedListLoader` keeps:
after an unsave or unlike the next page was asked at `page + 1` although every later server row had
moved up, so rows were skipped; a failed next page only cleared the spinner, so there was no "Try
again" and the list never asked again; and a reload that superseded a next page and then failed left
`isLoadingMore` on, so the list never paged again. *Guard:* the three stores share
`loadMorePaging` / `pagingAfterRemoval` (`store/paging/list-paging/`), pinned by
`load-more-paging.test.ts` and `liked-recipes-store.test.ts` ("pages again after a failed reload").
*The class:* **a hand-paged list must keep the shared paging rules — offset after removals, a
recorded failure, and no in-flight flag a cancelled request can strand.**

## A 10-minute timer lost its "5 minutes left" heads-up

`startTimer` set the end time from one `Date.now()` and the heads-up planner read `Date.now()`
again. A heads-up is kept only when the time left is at least twice its lead, and a 10-minute timer
sits exactly on that line for the 5-minute mark, so one millisecond between the two reads dropped
it. A slow CI run caught it and blocked the v1.6.1 release. *Now:* `startTimer` and `resumeTimer`
read the clock once and pass that reading to the planner (`timer-controls.test.ts`, "when the clock
moves during start" — the clock ticks on every read). *The class:* **a rule that compares against
"now" must get the same "now" its inputs were built from; a second clock read turns an exact boundary
into a race.**

## Onboarding claimed recipes the app did not have

The recipes slide promised "1000+ recipes" and "thousands of tried recipes" in all 14 languages
while production held a few dozen. *Now:* the slide says what the app does (save any recipe from
Instagram, TikTok, YouTube and recipe sites, written up in your language), and
`onboarding-claims.test.ts` fails if any onboarding slide in any locale carries a digit. *The
class:* **marketing copy makes no number the data cannot back; a count needs a source, or it does
not ship.**

## Signing in on the website pulled Android users into the app

**On Android, someone signing in at recipely.net was sent into the app mid-flow and
could not finish on the web**: the app link filter in `app.json` claimed the whole
domain (and iOS's apple-app-site-association claimed `*`), so the redirect back to the
site opened the app. *Guard:* both platforms claim only `/recipes/` and `/creators/` —
the two pages `recipeWebUrl` / `creatorWebUrl` share — and `scripts/assert-app-links.mjs`
(in `check:structure`) fails if either claims anything else or they drift apart.
Verified on a release APK with `pm query-activities`: `/login`, `/register`,
`/reset-password`, `/` and `/about` resolve to the browser only. *The class:* **a
deep-link claim is an allowlist of shareable pages, never a domain.**

## Cut labels, hidden buttons and silent photos — the app at the largest text

**At Android's largest text (2×) the app could not be read or finished**: tab labels read
"Recip…", cuisine names "Turki…", the AI button "Generate a recip…"; on a small phone the
login screen's last buttons ("Continue without an account", the Google/Apple buttons)
scrolled under the 3-button navigation bar and could not be tapped; the assistant's text
box sat behind the keyboard because edge-to-edge Android leaves the navigation bar out of
the keyboard's reported height; and photos were read as "image" or not at all.
*Guard:* tab labels and cuisine names shrink to fit (`maxFontScales.tabLabelFloor` /
`shrinkToFitFloor`, `tab-bar.test.tsx`); full-screen scrolls and footers without a tab bar
pad by `useScrollEndPadding()`; `useKeyboardHeight` measures from the keyboard's top edge
(`use-keyboard-height.test.tsx`); `RecipeImage.accessibilityLabel` is REQUIRED — a name, or
`null` for a photo inside an already-labelled card. On a device: recipely-tests
`npm run maestro:largest-text` and `npm run maestro:small-screen`. *The class:* **test at
the largest text and the smallest screen, and look at the screenshots — a cut label still
holds its full string, so no text assertion fails.**

## A reply nobody could decrypt, reported as a success (2026-10-22)

The response interceptor caught `EnvelopeDecryptError`, logged it in dev, and left the raw
`{ payload, iv }` in place. `AxiosHttpClient.request` then saw a 2xx body with no `data` key
and returned `ok(envelope)`, so a write answered by a backend on another key looked like it
had worked; the raw-XHR uploader did the same. The `EnvelopeDecryptError` branch in
`mapAxiosError` was unreachable. *Guard:* both paths now fail with a `ValidationFailure`
(`build-response-interceptor.test.ts`, `upload-multipart.test.ts`, each sealing a reply with
the wrong key). *The class:* **a catch that only logs turns a failure into whatever the next
line assumes; a `catch` in a transport path either returns a `Failure` or rethrows.**

## Every user signed out when their access token expired (2026-10-22)

The backend issued one 7-day JWT and no refresh token; the app stored a `refreshToken`
field nothing filled, and its first 401 ended the session. Web kept the JWT in
`localStorage`, where any script on the page could read it. *Now:* sign-in also returns a
rotating refresh token (backend `refresh-session-use-case.test.ts`: reuse revokes the
family, a two-tab race does not), the HTTP client renews once on a 401 and replays
(`axios-http-client.test.ts`, single-flight in `session-refresher.test.ts`), a cold start
with an expired token renews (`auth-repository.refresh.test.ts`), and web keeps tokens in
memory with the refresh token in an HttpOnly cookie (`session-token-storage.test.ts`).
Rebuilding the session for a profile edit used to drop the refresh token; it goes through
`AuthSessionEntity.withUser` now. *The class:* **a field the model carries that nothing
writes is a feature that was never built; and a session rebuilt field by field loses the
field added next.**

## One shared error field, read after an await (2026-10-22)

`favoritesStore` kept a single `error`; each caller awaited its save and then read that
field. With two saves in flight one recipe's failure was toasted for the other, and the
assistant's "save this" never read it at all, so it announced saves the server had refused.
The feed's `loadMore` also appended pages without de-duplicating, so a recipe published
between two scrolls appeared twice. *Now:* save and unsave return their own
`Failure | null` (`favorites-store.test.ts`, `use-recipe-detail-assistant.test.tsx`), and the
feed appends through `appendById` (`recipe-list-store.test.ts`). A failed reminder
reschedule now reaches Crashlytics through `CrashReporterInterface` instead of
`.catch(() => undefined)`. *The class:* **an action's outcome belongs to the caller that
started it, returned, never parked in shared state for whoever reads next; and offset
paging over a live table repeats rows unless the append de-duplicates.**

## A credential in a backup (2026-10-22)

`allowBackup` was on with no rules, so Android Auto Backup copied the assistant's intent token,
in plain text, to the user's Google Drive backup and to device-to-device transfers. On iOS it
sat in the App Group `UserDefaults` plist, which device backups include. *Now:* the assistant
kit plugin writes backup and data-extraction rules that exclude `recipely.assistant.xml` and
`SecureStore.xml` (`withAssistantKit.test.js`, and the build fails if another plugin already
claimed those attributes); iOS keeps the token in the Keychain with
`AfterFirstUnlockThisDeviceOnly` and moves an older build's copy on first read. Verified with a
local Android `assembleDebug` and an iOS simulator build (after `pod install`, which a new Swift
file needs). *The class:* **a secret is stored where backups cannot take it: Keychain with a
ThisDeviceOnly class on iOS, an explicit backup exclusion on Android.**

## Screens that re-rendered for changes they never showed (2026-10-23)

Fifteen components selected the whole auth `state` to read an id or "signed in?", every
feed row among them, so replacing the session re-rendered all of them. `useAuthGuard` ran
inside `RootStack` and subscribes to the pathname and every URL parameter, so each
navigation re-rendered the Stack with a new inline `screenOptions` and, through it, every
mounted screen. Nine list rows were not memoized (the assistant transcript re-rendered
every bubble on each new line), and three parents passed fresh arrows that would have
defeated `memo` anyway. *Now:* `useSignedInUserId` / `useIsSignedIn` / `useSignedInUser`
select only what is read (`use-signed-in-selectors.test.tsx` counts renders), the
navigation hooks live in a `RootEffects` sibling that renders nothing, `screenOptions` is
memoized, and the rows are `memo` with stable callbacks. `check:structure` rule AW blocks
`authStore((s) => s.state)`. *The class:* **select the value you render, not the object
that holds it; and anything that listens to navigation renders nothing under it.**

## A native-only prop handed to the web DOM (2026-10-23)

`RecipeShareCard` set `collapsable={false}` unconditionally. It keeps a native view
un-flattened for capture; on the web React writes unknown props to the DOM and warned
"Received `false` for a non-boolean attribute `collapsable`". *Now:* it is passed on native
only (`recipe-share-card.test.tsx` renders as web and as iOS). The same warning still comes
from dependencies (react-native-screens, gesture-handler pass it on web), which is theirs to
fix. *The class:* **a prop that means something only to native views is gated by platform
when the component also renders on the web.**
| With the React Compiler switched on, a screen on show during a language switch kept the old language (caught by the shopping-list test before it shipped) | Text was read from the global `t()` during render. The language is outside React, so to the compiler a label built from `t()` depends only on the component's other inputs, and it caches it; the screen re-rendered (the theme context re-rendered every consumer on a switch) but returned the cached English. The same class: anything read from mutable outside state during render — the clock (`CalendarDate.today()`), `getLocale()`, a getter that allocates (`recipe.heroPhotos` re-drew the photo viewer on every like, because the compiler re-read it as a changed input). | Text comes from `useTranslations()`, which subscribes to the language; helpers take the catalogue as a parameter; the date comes from `useToday()`; allocating getters are methods. Guards: eslint `no-restricted-imports` blocks the global `t` outside event-time code; `scripts/assert-react-compiler.mjs` (in `check:structure`) fails on any component or hook the compiler skips; `use-translations.language-switch.test.tsx` renders a real compiled screen and switches language (it fails on the old code); `react-compiler-in-tests.test.ts` proves Jest runs the compiled program. **Rule: under the compiler, a value read during render from anywhere but props, state, context or a subscription is a value that will go stale.** |
| A web reload, or an app opened with an expired token, could sign the user out when its first request also got a 401 (found in review before it shipped) | Two paths renewed the session: start-up restore (`getCurrentSession`) and the HTTP client's 401 handler, which had its own single-flight wrapper. They raced with the same single-use refresh token; the loser was refused and `getCurrentSession` then cleared the session the winner had just saved. A renewal that could not reach the API was also reported to the client as a refusal, so a network blip signed people out. *Now:* the single flight lives in `AuthRepository.refreshSession` itself, so every caller shares one request, and the client gets the renewal's `Result`: only a refusal signs out. `auth-repository.refresh.test.ts` (start-up restore plus a concurrent 401 send one request and stay signed in; it fails on the old code) and `axios-http-client.test.ts` (an unreachable renewal keeps the session). **Rule: a single-use credential is renewed in exactly one place; a guard wrapped around one caller does not protect the others.** |
| Lint passed on a developer's machine and failed in CI with 37 "unnecessary type assertion" errors | `typedRoutes` makes `Href` a union of the real routes, but Expo writes `.expo/types/router.d.ts` only while a dev server or export runs. A machine that had run the app had the file; a fresh CI checkout did not, so `Href` there was a plain string and type-aware lint judged every `as Href` differently. *Now:* `scripts/generate-typed-routes.mjs` writes the declarations with the same generator `@expo/cli` uses, as `prelint` and in the pre-commit hook, so every lint run sees the same types. Deleting the file and running `npx eslint` reproduces the CI failure; `npm run lint` passes. **Rule: a type-aware check must not depend on a generated file only some machines have; generate it as part of the check.** |
| 11 of 17 lists mounted twenty-one screens of rows, although rule 6c had told them not to | The rule existed only as prose: `removeClippedSubviews={false}` was checked (rule R) but the windowing props in the same sentence were not, so every new list copied whichever neighbour it started from. *Now:* rule AY fails any `FlatList` / `SectionList` without `windowSize`, `initialNumToRender` and `maxToRenderPerBatch`, and CLAUDE.md rule 29 gathers every performance check (AY, AZ selectors that build new values, BA JS-driven animations without a reason, render-count tests, the web bundle budget). **Rule: a rule a machine does not check is a suggestion; give every performance rule a check that fails.** |
| Google sign-in failed on the Android dev build with "Something went wrong" while production worked on the same phone, and nothing anywhere said why (2026-10-24) | The provider's error carries a code (`10` = DEVELOPER_ERROR, `12500`, `auth/…`) that names the cause, but `acquireGoogleFirebaseToken` kept only `e.message`, and the login screen reported a social failure to Crashlytics only when it was a network failure. Every other refusal reached the user as one generic sentence and reached us as nothing. *Now:* `describeSocialError` puts the code in front of the message for Google and Apple, and every social refusal but a cancel goes to `FailureReporter.reportDiagnostic` (`describe-social-error.test.ts`). **Rule: when a third-party SDK refuses, keep its code and send it where we can read it; the user's sentence is not a diagnosis.** |
| One saved recipe with a blank name emptied the whole Saved list, and its tab lost its count (found reviewing the My Recipes counts, 2026-10-24) | `mapRecipeSummaries` stopped at the first row `RecipeSummaryEntity.create` refused and failed the page, although `toPage` promises that an unreadable row is skipped. Every recipe list goes through it: Saved, Liked, Created, the feed, trending, profiles, creator pages. Comments had the same strict loop. *Now:* both skip the unreadable row and keep the rest with the server's total (`favorites-repository.test.ts`, which fails on the old code; `recipe-repository.trending.test.ts`; `comment-repository.test.ts`). **Rule: one bad row is a data problem to fix at the source; it never blanks the list around it.** |
| Every My Recipes count sat over the wrong tab on Android: Saved showed nothing, Liked showed the saved count, Created the liked count, Drafts the created count (99+), and the drafts count was off-screen (2026-10-24) | The badge was placed with `left: '100%'` / `bottom: '100%'` inside the glyph box, which had no size of its own; Android resolved the percentages against the tab column, so each badge landed one column to the right. The numbers were right all along, and three reviews of the count pipeline (backend queries, paging, stores) found nothing because nothing there was wrong. *Now:* the glyph has an explicit size and the badge fixed numeric offsets, like the bell and cart badges (`my-recipes-tabs.test.tsx` asserts numbers, not percentages). **Rule: on native, position an absolutely placed child with numbers from a box of known size; a percentage offset is only as good as the box Yoga decides it belongs to. And when every number is right but sits in the wrong place, read the screenshot as a shifted table before reading the queries.** |
| Google sign-in failed on every Android dev build with "Something went wrong" while production worked on the same phone (2026-10-24) | The dev APK was signed with the Play upload key, and Firebase had no record of that certificate for `com.recipely.app.dev`, so Google answered `10: DEVELOPER_ERROR`. Nobody could tell, because the error code was thrown away (fixed the same day, see the row on social sign-in errors). *Now:* dev builds have their own key (alias `recipely-dev`, secrets `ANDROID_DEV_KEYSTORE_BASE64` / `ANDROID_DEV_STORE_PASSWORD`), its SHA-1 and SHA-256 are registered on the dev Android app in Firebase, and the dev job no longer holds the production upload key at all. A local release build signed with it was verified with `apksigner` against the registered fingerprints. **Rule: every key that signs an APK users install is registered in Firebase for that package before the build ships; a new signing key means a new fingerprint there first.** |
| On recipely.net at desktop width, whatever was typed into sign-in in the first moments after load vanished; the web auth E2E specs failed at random (2026-10-30) | Login, register, verify-code and the two recovery screens (through `AuthHeroLayout`) each returned one component tree for the stacked layout and another for the hero \| card split. The static export renders stacked because it knows no width, so on a wide window hydration flipped to split and React replaced the whole form. Measured with Playwright at 1440 px: the inputs were removed and re-added 326 ms after load; at 390 px nothing remounted. | `HeroCardShell` (`base/widgets/layout/`) keeps one tree for both layouts: only styles and the hero slots change, the scroll view and card stay put. All five screens are built on it. Test: `hero-card-shell-keeps-typed-text-when-layout-splits.test.tsx` (fails when the card is given a layout-dependent key). Guard for the class: `check:structure` rule BC — nothing but the shell reads `useTwoPaneSplit`. |
| The Android app asked for notification permission on every open (reported 2026-10-30) | `registerPushToken` runs at every signed-in launch (`app-bootstrap`) and, when permission was not granted, requested it. Android shows the prompt again after a dismissal or a single "Don't allow", so the user met it on every launch; the web registrar did the same with `Notification.requestPermission()` on every page load. | Both registrars only read the permission and register when it is already granted. Permission is asked only where a user action needs it (a timer, "notify me" on an import, the reminders question and switch), each of which calls `ensurePushRegistration` once granted. Test: `push-token-registrar-never-asks-on-launch.test.ts` (fails with the old request restored). Guard for the class: `check:structure` rule BD — only `notification-service.ts` may call `Notifications.requestPermissionsAsync` / `Notification.requestPermission`. |
| GitHub mailed "100% of Actions storage used" for Recipely-Team (2026-11-09) | Every release kept its web build (~6 MB) and IPA (~30 MB) as artifacts for 30 days; a month of releases held ~465 MB of the org's 0.5 GB free quota. Nothing ever downloads them: Firebase Hosting, TestFlight and App Distribution hold the shipped copies. | Old artifacts deleted by hand; retention is 3 days for web builds and 7 for IPAs. `artifact-cleanup.yml` runs daily and deletes all but the newest copy of each artifact family. Test: `scripts/__tests__/artifact-retention-cap.test.js` (fails with the old 30-day values). **Rule: every `upload-artifact` step sets `retention-days` ≤ 7; the shipped copy lives in its store, not in Actions.** |
| dev web showed "Something went wrong" on every page, console: "Failed to set an indexed property [0] on 'CSSStyleDeclaration'" (2026-11-17) | The new chef (#689) animated each SVG group with Reanimated's `useAnimatedProps({ matrix })`. On native that runs on the UI thread; on the web Reanimated writes animated props into the element's DOM style, the browser rejects the array, and the root error boundary took over. Native tests and the iOS simulator check could not see it. | `chef-motion-group.web.tsx` draws a plain SVG `transform` attribute updated per browser frame (only that group re-renders). Test: `chef-motion-group.web.test.tsx` (fails if the web group passes animated props). Guard for the class: `check:structure` rule BE — a `.tsx` that animates react-native-svg with `useAnimatedProps` needs a `.web.tsx` sibling. **Rule: a UI change with an animation is checked in a browser before it merges, not only on a phone.** |
| Phone My Recipes cards said "EASY" and "TURKISH" on a Turkish screen (found in the design sync, 2026-11-17) | The phone `RecipeCard` takes ready-made label strings, and its callers handed it the raw values: My Recipes passed `recipe.difficulty` and `recipe.cuisine`, the feed passed the raw difficulty. The wide web card already called `difficultyLabel` / `cuisineLabel`, so desktop looked right. | Both callers pass `difficultyLabel(t, …)` and `cuisineLabel(…).name`. Test: `my-recipe-cell.badges.test.tsx` (fails with the raw value restored). The shared test harness now supplies an empty `taxonomyStore`. **Rule: a widget that takes display strings gets them translated by its caller; compare a new card at phone width in a non-English locale.** |
| "The assistant makes the app too slow, especially in the customise screen" (owner, 2026-11-19) | The assistant's chef is on screen everywhere and animated ~16 SVG groups at the screen rate: on phones each tick is a native commit per group, and on the web every group ran its own `requestAnimationFrame` loop with a `setState`. Still chefs (wardrobe tiles, the profile row) still mounted one animated group each, and every tap redrew every tile because each tile is handed a new look object. Measured on /chef (web): 727 DOM changes a second at rest, 66 ms from tap to paint. | A still chef is its own component (`ChefStill`): plain SVG, no clock, no animated group, `memo` by outfit value. Moving chefs tick at `ChefMotionPace` (30 fps); on the web all chefs share one `chefTicker` loop read through `useSyncExternalStore`. After: 278 DOM changes a second, 34 ms. Tests: `chef-avatar-renders.test.tsx` (a still chef mounts no animated group and does not redraw for an equal look), `chef-ticker.test.ts` (one loop, chef pace). |
| Release check before 1.15.0 (2026-11-19): the web Games player would have shown a blank, blocked frame on recipely.net | The web player embeds each game in an iframe from its own Cloudflare Pages origin, but the site's CSP `frame-src` named only Google/Firebase/Apple hosts. The local dev server sends no CSP, so the web player looked fine locally. | `frame-src` allows `https://*.pages.dev` (a CSP wildcard covers only a whole leftmost label; the app frames only origins from its own server catalogue, so a new game needs no release). Guard: `check:structure`'s CSP check requires `frame-src` to allow `*.pages.dev` (fails without the fix). |
| Mac app (2026-11-26): on "Your chef" the Aura / Hat / Top / Apron / Accessory tabs were tall slabs, as high as the preview beside them | A React Native `ScrollView` defaults to `flexGrow: 1`. On the wide layout the horizontal tab strip sits in the column beside the preview, grew to fill that height, and its content container stretched every pill with it. Phones stack the preview above, so they never showed it. | `WardrobeSlotTabs` gives the strip `flexGrow: 0` and centres the pills in it. Test: `chef-wardrobe-screen.test.tsx` "keeps the slot tabs as short pills" (fails without the fix). Also pinned there: the assistant sees and presses the tabs and outfits by voice. **Rule: a horizontal `ScrollView` inside a flex column sets `flexGrow: 0`; check a new wide layout at desktop width, not only on a phone.** |
| Saving a recipe or draft popped the "Keep this draft?" exit sheet — "do you want to save the draft" — right after the user tapped Save (reported 2026-12-01) | A save navigates to the saved recipe (`router.replace`) or back to it when editing (`router.back`), which removes the editor screen. That removal trips the same `useLeaveGuard` / `usePreventRemove` that the Android back button and the iOS swipe use, and the editor still held the saved content, so `hasUnkeptWork` was still true and the guard asked again — on the way out of a save the user had just confirmed. | The save marks the leave as intended (`useCreateExit.markSaved()`) the instant before it navigates; the guard then replays that navigation (`release`) instead of opening the sheet. Tests: `use-create-exit.no-second-prompt.test.tsx` (the guard still asks for any other removal, but lets the save through once `markSaved()` ran — fails without the release branch) and `use-recipe-save.test.tsx` (a successful save calls `markSaved`, a rejected one does not). **Rule: a programmatic navigation that leaves a guarded editor on purpose must disarm the leave guard before it navigates; the guard cannot tell a save landing from a user walking away.** |
| On the phone, the voice assistant said it could not read a recipe that was open in the create/draft editor — "read me this page" returned nothing (reported 2026-12-01) | The editor's name, ingredients and steps are `AutoGrowTextInput` fields. Only `ThemedText` registered itself on the assistant's view of the screen, so a text field put nothing there; the draft was readable ONLY through the screen's bespoke describer, which registers on focus. The published recipe page survived the same way because its body is `ThemedText` and still showed up in the element snapshot — the draft had no such fallback, so any moment the describer was not the focused one (notably the save → saved-recipe hand-off, which the leave guard was also hijacking) left the page silent. | Editable fields register their typed value through `useInputScreenText`, wired into both `AutoGrowTextInput` platform files, so every page the user types into reads back without a per-screen describer; a `secureTextEntry` field registers nothing. Tests: `auto-grow-text-input.assistant.test.tsx` (the value is in the snapshot, an empty field adds nothing, a secret never appears — fails without the registration). Paired with the save-navigation fix in the row above. **Rule: whatever text the user can read on screen — typed into a field as much as printed in a label — the assistant can read too, except a secret; a capability that only `ThemedText` has is a capability the forms do not.** |
| The assistant read a sentence with a nested text out of order — "for 1 hour" before "Bake at 200°" (found while moving the screen registry into `@live-assistant/core`, 2026-12-23) | Elements registered in `useEffect`, and the registry read them in registration order. React runs effects child-first, so a `ThemedText` nested inside another registered before its parent and was read first. | `useScreenElement` takes its render order (parents first, top to bottom) in a `useState` initialiser and passes it as `order`; the registry, now `@live-assistant/core`'s `ScreenRegistry` behind Recipely's adapter, reads by `order`. Test: `screen-elements.test.tsx` "reads a sentence with a nested text in the order it is written" (fails without `order`). **Rule: reading order is render order, never effect order.** |
| "I can share a recipe with a link but it is not published" (owner, 2026-12-02) | The recipe page's share button (and the assistant's `shareRecipe`) opened the share sheet for every recipe, so an owner could send the link to a private, in-review or rejected recipe. Only the owner can open one of those; everybody else landed on "not found". | `RecipeEntity.isShareable` (published AND approved) feeds `vm.canShare`: the floating share button is not offered, the sheet cannot open, and `shareRecipe` answers `not_published` until the recipe is live. Tests: `recipe-floating-actions.share-unpublished.test.tsx` (private / in review / rejected are not shareable, no button) and `use-recipe-detail-assistant.test.tsx` (voice share refused for an unpublished recipe) — both fail without the fix. Guard: `check:structure` rule BG — a presentation file that builds `recipeWebUrl(...)` must read `canShare` / `isShareable`. Audited the other link surfaces: creator profiles are always public; Siri/Spotlight items stay on the device. **Rule: never hand out a link to something the receiver cannot open; gate it on the same state the server uses for visibility.** |
| "Our app's performance is too low … specially for assistant; lower CPU and RAM for slow phones" (owner, 2026-12-02) | For a signed-in user the assistant button sits on every screen, and it looped two animations for ever: the ring pulse (a scaled view over a large shadow) and the chef mascot (`ChefMoving`, ~16 animated SVG parts at 30 fps). The phone could never go idle. The "sorry" chef left after a refused microphone looped the same way, since only the idle state ever stopped. Measured on a release build, Pixel 3 emulator capped at 2 cores / 2 GB, signed in: every tab burned 31–34 % of a core and drew ~390 frames per 10 s with nobody touching the phone. | Each status gets the chef moving for `assistantMetrics.ringPulses` (3) ring lengths — and the ring, when idle — then both rest (`ChefStill`) until the status changes; a timer decides, not the animation's end callback. After: 1.1–2.2 % of a core and **0 frames** on every tab. Test: `assistant-fab-rests.test.tsx` (moves during the pulses, still after; a lasting non-idle status rests too — fails without the fix). Also measured and rejected (no gain, reverted): building only the user's language catalogue, and `lazyImports`. Method and the official-guidance audit: `docs/performance.md`. **Rule: nothing on an always-mounted surface (FAB, tab bar, header) animates without end, in any state; check with the idle test — 10 s untouched must render 0 frames.** |
| On a slow connection the app sat on its splash for 7–10 s; offline it waited out a timeout and then showed the user as signed out (measured on a 2-core / 2 GB emulator, 2026-12-02) | The first route draws nothing while the auth status is `Loading`, and `hydrate` resolved it through `GetSessionUseCase`, which renews an expired access token over the network before answering. A network failure fell back to the expired stored session, which the use case then mapped to "no session". | `hydrate` reads the device's saved session first (`GetStoredSessionUseCase`, no network) and opens signed in at once; an expired token is renewed in the background (the HTTP client also renews on a 401). A refused renewal signs out; an unreachable server keeps the user signed in. Tests: `auth-store.test.ts` "a saved session opens the app without waiting for the network" (signed in while the renewal hangs; stays signed in offline; signs out when refused) — fail without the fix. |
| Every Android start (and every time an animated chef left the screen) stalled the main thread: 2,626 `synchronouslyUpdateUIProps failed` warnings, ~296,000 log lines, in one cold start | Reanimated 4.5.1 (Expo SDK 57) sent synchronous prop updates to views that were already unmounted on React Native ≥ 0.86 and logged a full stack trace each time (upstream #10434, fixed by #10435 in 4.7.x). | Upgraded to Expo SDK 58 (React Native 0.88.1, React 19.3, Reanimated 4.7.1, worklets 0.13). Same cold start: 403 log lines, 0 failures. Migration: RN 0.88 ref instance types (`ScrollViewInstance` / `ViewInstance` / `TextInputInstance`), `react-native-webview` 14's `WebView<object>`, `expo-share-intent` 9, Jest 30 with Reanimated's own resolver and a separate `web` Jest project for jsdom suites, `react-test-renderer` listed explicitly, config plugins on `expo/config-plugins`. **Rule: read the device log of a release build after any native-library change — a warning flood is invisible in tests and in the UI, and costs the main thread.** |
| Loading screens jumped when content arrived: the Profile stats card changed height (Mac), the Mac feed showed three window-tall grey boxes, Chefs / Games / Notifications / shopping list / creator page / comments showed a lone spinner and then a different layout (owner, 2026-12-02) | First loads were a centred `ActivityIndicator` or bars of guessed height; the Mac hero placeholder carried its aspect ratio on the flex-growing wrapper, which native layout resolved against the stretched row. | Placeholders now take the loaded shape: `SkeletonText` (an invisible line in the real font, so the height is right at every text size) and `SkeletonRow`, used by the Profile stats, `CreatorCardSkeleton`, `GameCardSkeleton`, `NotifListSkeleton`, `ShoppingListSkeleton`, `CreatorProfileSkeleton`, `CommentListSkeleton`; the hero's ratio moved inside its wrapper. Tests: `profile-stats.loading-shape`, `creators-grid.loading-shape`, `games-screen.loading-shape` (no spinner, the real columns of placeholders). **Rule: a first-load placeholder is the loaded layout with shimmer in it — same container, columns, paddings and text lines — never a spinner where content will be.** |
| The shimmer lit only the left of each grey block — about 60 % of a phone card, a sliver of a tablet or Mac block — and kept sweeping under Reduce Motion | The highlight band travelled a fixed −120 → +120 px, and `SkeletonLoader` never read the Reduce Motion setting. Each bar also ran its own repeating animation. | The band crosses the measured block from edge to edge and widens with it (`shimmerBand`), all bars share one clock (`useShimmerClock`), and Reduce Motion draws the block still. Tests: `shimmer-band.test.ts` (fully left at 0, fully right at 1, at 360 / 800 / 1200 px), `skeleton-loader.reduce-motion.test.tsx`. |
| Loading blocks on the web stood still, with a dark stripe in the middle, for anyone whose theme is not the default (owner, 2026-12-30) | Pages are prerendered in the default theme and switch to the saved one in the browser. The shimmer set its gradient through the CSS `background` shorthand; React rewrote only that property on the switch, and the shorthand resets `background-size` to `auto`, where a moving `background-position` moves nothing. The animation still reported "running", so the 2026 keyframes guard could not see it. | The gradient is `backgroundImage`, and `WebShimmer.style` returns `Omit<CSSProperties, 'background'>`, so the shorthand does not compile. Test: `web-shimmer.test.ts` "loading blocks keep moving after the theme changes". Beside it: photos in the web hero and cards shimmer until they arrive (`recipe-image.loading.test.tsx`). **Rule: a style that sets a longhand never sets its shorthand too.** |
| On the Mac app and a wide iPad, the phone's bottom tab bar stretched across the window — five small icons a hand apart (owner, 2026-12-02) | The navigation chrome flag (`isWebShell`) was "web AND wide", so native wide windows kept the phone chrome (an earlier, deliberate choice in rule 6b2). | The flag became `hasTopNavigation` — width only, on every platform: a wide window gets the top header (navigation, search, sort, actions) and no TabBar; the header pads the status bar on native. Renamed with the change, since the old name described a platform (rule 6b2). Test: `layout-context.test.tsx` "gives a 13" iPad the wide layout and the top navigation". |
| The assistant's chef did not move its lips with what it said — its mouth ran a fixed loop (owner, 2026-12-02) | The speaking mood's `talk` track was keyframes on the chef clock, unrelated to the audio. | While speaking, the mouth group follows the live voice level on the UI thread (`useAssistantVoiceLevel` → `ChefVoiceMouth`, `voiceMouth` mapping): nearly shut in silence, open on loud syllables; no React render per audio tick. The web keeps the loop (animated SVG props are native only, rule BE). Tests: `chef-lip-sync.test.tsx`. |
| On an Android tablet held in landscape the app ran in a phone-sized window in the middle of the screen — the phone layout and bottom tabs, black bars either side (Nexus 10 emulator, 2026-12-02) | `usePortraitByDefault` locked every device to portrait at launch (and a closing game locked back to portrait); Android up to 15 letterboxes a portrait-locked app on a landscape tablet. iPads were held upright the same way. | `restoreDefaultOrientation()` locks portrait only when the screen's shorter side is under 600 dp (Android's tablet line) and unlocks a tablet; it runs at launch and when a landscape game closes. Test: `use-game-orientation.test.tsx` "lets a tablet turn freely again when the game closes" (fails without the fix). **Rule: a phone-only constraint (orientation, one column, bottom tabs) is decided by screen size, never applied to every device.** |
| Choosing Metric showed "400 ml flour" for "2 su bardağı un" — a metric kitchen weighs flour (owner, 2026-12-05) | Conversion only ever went within a dimension (volume → volume): with no density the app could not know flour is weighed, and two tests pinned the wrong output ("800 ml un", "300 ml mercimek"). | Dry ingredients carry a density (`density/ingredient-density-catalogue.ts`, whole-word aliases in TR/EN and the European locales, longest first, `null` entries for "rice vinegar"-style names). Metric weighs a volume, US pours a weight into cups/spoons, rounded to what a scale or cup shows; liquids and unknown names convert as before. Test: `metric-flour-shows-grams.test.ts`. A new dry staple goes into the catalogue, not into a special case. |
| The web build failed: "Failed to statically export route: chef" — "Missing getServerSnapshot" (CI on #716, 2026-12-08) | The chef's web motion group read its animation clock through `useSyncExternalStore` with two arguments; the static web export renders on a server with no client snapshot, so React threw and the /chef page could not be exported. | The server snapshot is the rest pose (`STILL`). Test and guard in one: `web-export-needs-server-snapshot.test.ts` fails on any `useSyncExternalStore` call in `src/` with fewer than three arguments. |
| After Expo SDK 58 the web export had no `<title>` on any page, and no page loaded the app's JavaScript (caught by `npm run build:web`, 2026-12-08) | SDK 58's server renderer hands the bundle's scripts, styles and fonts to the HTML shell (`useServerDocumentContext`) instead of injecting them, and no longer writes helmet's `<title>`. Our `+html.tsx` predated both, so it dropped the app and had no title. | `+html.tsx` places `headNodes` / `bodyNodes` and carries the site title again. Guards that caught it: `assert-page-titles` and `assert-icon-fonts` (its bundle pattern now accepts `<script defer src=…>`, as does `assert-css-animations`'). An SDK upgrade runs `npm run build:web` locally before it merges. |
| Every Android launcher shortcut, the quick-settings tile, the widget and a recipe opened from iPhone search opened the app and then did nothing (found testing Gemini's functions on an emulator, 2026-12-16) | expo-router hands `redirectSystemPath` the URL whole (`recipely://assistant/run?…`); `parseOsIntentLink` recognised only the path after the scheme, so it refused every real link. Its tests fed it the short form, and `+not-found` covered the failure by redirecting to the feed, which looks like a normal launch. | The parser drops the scheme first. *Now:* `os-intent-link.test.ts` reads links as the system delivers them, for both variants. Test a link in its delivered form, and by its effect: "the app opened" proves nothing. |
| "Save / like a recipe" and "read the ingredients" from Siri opened the app and did nothing (found in review, 2026-12-16) | Siri names a recipe by id, and the list screens' handlers match spoken names and positions, so the feed declined it. Reading the ingredients did open the recipe, but nothing in that path speaks. | `runOsRequest` opens the recipe and lets its own screen answer; Siri reads the ingredients itself (`RecipelyRecipeClient`). *Now:* `run-os-request.test.ts`. |
| A signed-out phone kept showing the old account's notifications, and a second person signing in on it got none (found in the authorisation review, 2026-12-17) | Signing out never removed the push token, and registration ran once per launch, so the token stayed with the first account until the app was restarted and signed in again. | `usePushRegistration` voids the token on sign-out (Firebase then reports it dead and the backend drops it) and registers each account, one step at a time. Test: `use-push-registration.test.tsx`. **Rule: whatever is tied to an account on the device is released at sign-out, not at the next launch.** |
| 1.16.0 never reached Google Play: the upload failed with "App metadata xml is missing or has empty description or display description" (2026-12-17) | `recipely_app_metadata.xml`, which describes Gemini's functions, had `instructions` but no `displayDescription`. The library defaults it to empty, so the build, the emulator and every gate passed; only Play's upload check reads it. | The line exists in all 14 languages (`osAppFunctions.displayDescription`, written by `generate-android-shortcuts.mjs`). Guards: `generated-os-artifacts.test.js` reads the source, and `assert-app-functions-bundle.cjs` (tests: `play-refuses-undescribed-functions.test.js`) reads the built bundle in CI before the upload. **Rule: a release is out only when the store upload step is green, not when the tag exists.** |
| "When I create a draft and close it I have to press twice to delete it" (owner, 2026-12-22); production logged `errors.not_found.draft` for the same flow | The exit sheet's Discard and "save draft" answers navigate out with `goBackOrHome`, which removes the editor and trips the same leave guard the system back uses. Only a save had disarmed it (`markSaved`), so the sheet came straight back: the second press deleted the draft again (the 404) and only then left. | Any answer in the sheet marks the leave as intended (`leave()` sets `isLeavingOnPurpose`), so the guard replays the navigation. The backend also answers a repeat delete with success. Test: `use-create-exit.no-second-prompt.test.tsx` (Discard and "save draft" each leave on the first press, Discard deletes once — fail without the fix). **Rule: every on-purpose exit from a guarded editor disarms the guard, not only the one that was reported; grep for the others.** |
| /diary on the website threw React error #418 on every browser (recipely-tests guest journey on dev, 2026-12-22) | The static export renders each page on the day the site is built. `useToday` passed its clock reader as the server snapshot too, and React reads the server snapshot again in the browser to hydrate — where it is the day the page is visited. On any day after a deploy the date text differed, and React threw the server's page away. | Both sides render a fixed `PRERENDER_DAY`; React re-renders with the real day straight after. Test: `use-today.hydration.test.tsx` (built yesterday, hydrated today: no mismatch, then today — fails without the fix). Guard: `web-export-needs-server-snapshot.test.ts` fails when a file that reads the clock passes the client reader as the server snapshot. **Rule: nothing that depends on the moment (clock, viewport, colour scheme, locale) goes into a server snapshot; the server and the hydration pass must agree.** |
| /diary still threw React error #418 on every browser after the `useToday` fix — production too (recipely-tests, 2026-12-23) | The diary store chooses its selected day (`CalendarDate.today()`) when it is created, and the meal-plan store its week the same way, so the static export still carried the build day ("Tuesday, December 22") in the date strip. Fixing the one hook left every other clock read outside React untouched. | `/diary` and `/diary/calendar` render their date-bound body only after hydration (`useIsHydrated`); both pages are private (robots `Disallow`), so the pre-render keeps only the chrome. Test: `diary-hydration.test.tsx` (the server render holds no month name — fails without the fix; the browser render still shows the day). **Rule: a page whose body comes from a store seeded by the clock is gated on `useIsHydrated`, not only its hooks.** |

## Banners for a backlog the user already had

**Symptom:** signing in (or in again) on a device popped up to three banners for notifications that were days old; leaving the Notifications screen popped banners for rows just read there; on the web one banner closed under the pointer left every later banner paused.

**Root cause:** "new to this session" was a client clock compared with the server's `createdAt`, set once at store creation and never at sign-in; the list page's own load fed the banner queue; the hover flag lived on a component that never unmounted.

*Guard:* `notification-banner-store.test.ts` ("first page after sign-in shows no banners", paused cases), `notifications-store.test.ts` (a first page answering after `clear()` is dropped), `notification-banner-host.test.tsx` (list route, hover after the last card). **Rule: "new since X" is decided by what this session has already seen, never by comparing a device clock with a server timestamp; a feed that renders rows itself is not a banner source.**

### 2026-12-28 — signing out left the last account's cached lists on the device

**Symptom:** none reported; found while adding a third cache. After sign-out on a phone, the first page of the shopping list and of the saved recipes stayed in storage, and the next account could open on them while offline.

**Root cause:** the caches moved from SecureStore to MMKV (`kvStore`), and `SecureTokenStorage.clear()` went on removing their keys from SecureStore. The test for it mocked one map behind both stores, so it stayed green. The sign-out test for in-memory stores had gone blind the same way: it looked for bound zustand hooks (functions) after the stores became plain objects, and found none.

*Guard:* `session-token-storage.test.ts` ("wipes every offline copy from the store the caches are written to", one map per store), `register-application.test.ts` (fails when it finds fewer than 20 resettable stores). **Rule: a test that walks a list asserts the list is not empty; when data moves store, its delete moves with it.**

### 2026-12-28 — a reloaded recipe page showed the reader as a guest

**Symptom:** none reported; found while checking private notes. After reloading a recipe page on the web, a recipe the reader had liked showed an empty heart, and their note was missing, until they left the page and came back.

**Root cause:** on the web the access token lives in memory, so the page asked for the recipe before the session was restored. The server answered as for a guest, and the load effect depended on the recipe id only.

*Guard:* `use-recipe-detail.test.tsx` and `use-cook-recipe.test.ts` ("once the session is restored"). **Rule: a load whose answer depends on the reader depends on the reader's id as well.**

### 2026-12-28 — every Android notification had a black square for an icon

**Symptom:** none reported; found while checking the cooking card on Android 17. The status bar showed a plain square for each Recipely notification, and the Live Update chip had one too.

**Root cause:** `expo-notifications` was given the app icon. Android uses only the transparency of a notification icon, and that picture is opaque from edge to edge.

*Guard:* `plugins/__tests__/notificationIcon.test.js` reads the configured file and fails when its corner is not clear. **Rule: a notification icon is a single-colour shape on a transparent background.**

### 2026-12-28 — a vegan was told to swap chicken stock for a stock that may be meat

**Symptom (review, 2026-12-28):** the allergy and diet card offered "stock made without celery" to somebody who eats no meat.

**Root cause:** the swap was missing from `SWAP_HOLDS`, and a swap missing there counts as holding nothing.

*Guard:* `diet-profile.test.ts` pins the swaps of both stocks for vegan and celery-free readers. **Rule: a swap that does not promise what it is made of lists what it may hold.**

### 2026-12-28 — recipes kept for offline were written back after sign-out

**Symptom (review, 2026-12-28):** the next person on the phone could open the last one's private note without a connection.

**Root cause:** sign-out empties the slot, but up to fifty downloads were still on their way and each wrote its answer into the emptied slot.

*Guard:* `recipe-repository.offline.test.ts` signs out while a recipe is on its way. **Rule: a write that follows a request checks that the session it began in has not ended.** The lock-screen card left the same way: `clearSessionCaches` now clears the cooking session (`register-application.test.ts`).

### 2026-12-28 — a household looked unchanged to the person waiting in it

**Symptom (review, 2026-12-28):** the page kept showing one person after the invite was used; somebody taken out while ticking a line kept the others' lines.

**Root cause:** the household was read on focus only until it had two people, and it was read as gone before the list had been read again, which stopped the beat that would have retried.

*Guard:* `household-screen.test.tsx` and `household-store.test.ts`. **Rule: remember a change as seen only after everything it touches was read.**

### 2026-12-29 — a list asked for before sign-out was written back after it

**Symptom:** none reported; found in review. The next person on the phone, without a connection, could open on the last one's shopping list or saved recipes.

**Root cause:** the same as the offline recipe copies the day before: sign-out empties the slot, and a first page still on its way was then written into it. The rule was applied to one of the two stores.

*Guard:* `first-page-cache.test.ts` ("across a sign-out"). `FirstPageCache` runs the request itself, so a caller cannot forget to ask before it. **Rule: when a class of bug is fixed in one store, look for every other store of the same shape.**

### 2026-12-29 — a note just saved could go back to its old text

**Symptom:** none reported; found in review. A recipe asked for before a note was saved, and answered after, showed the note from before.

**Root cause:** the answer was dated by its arrival, so it counted as newer than the save.

*Guard:* `recipe-detail-store-liked.test.ts` ("dates an answer by when it was asked for"). **Rule: an answer is as old as its question.**

### 2026-12-29 — reloading the editor of a private recipe closed it

**Symptom:** none reported; found by the end-to-end test. On the web, a reload of the edit page of one's own private recipe ended on the feed with "not found".

**Root cause:** the editor asked for the recipe before the session was restored, so as a stranger. The recipe page and cook mode ask again once the session is back; the editor did not.

*Guard:* `use-editable-seed.test.ts` ("only once the session is back") and `live-diet-preview.spec.ts` in recipely-tests, which opens the editor by its address. **Rule: a screen that needs the account asks after the session is known, not on mount.**

### 2026-12-29 — a kitchen timer rang minutes late on Android

**Symptom:** none reported; found on the emulator. With the app ended, a 5-minute timer rang 3 min 45 s late, "1 minute left" arrived after the end, and the lock-screen countdown ran on below zero.

**Root cause:** without the exact-alarm permission, which Android leaves off, a scheduled notification may come late by up to three quarters of its wait: 33 minutes on a 45-minute timer. The countdown is drawn by the system, which does not stop at zero.

*Guard:* a notification's own timeout is exact and needs no permission. The cooking card times out at the timer's next moment; `CookingTimerReceiver` then brings the alert that is due (`TimerAlerts`) and puts the card back. No automated test: the module has no Android harness. Check by hand after touching it: start a timer, go home, `adb shell am kill com.recipely.app`, wait; again after a pause and resume, and in cooking mode with the timer on another recipe. Without a card on screen (notifications off, or the card swiped away) the alerts are still late. **Rule: test anything timed with the app ended, not only in the background.**

## A Turkish letter that accent-stripping leaves behind

**Symptom:** none reported; found while taking store screenshots. On the shopping list "Patlıcan", "Balık" and "Kıyma" sat under Pantry.

**Root cause:** `groceryKey` stripped accents and lower-cased, but the dotless "ı" is a letter of its own, not an "i" with a mark, so it stayed and never met the ASCII keyword. `foldForMatch` and `normalizeScreenLabel` already knew this; the third fold did not.

*Guard:* `classify-grocery.turkish.test.ts`. **Rule: a new text fold is tested with "ı" and "İ", not only with ü, ö, ç, ğ and ş.**

## Languages that were translated and could not be chosen (2026-12-30)

**The language list showed Arabic, Hindi, Chinese, Japanese and Korean as "coming soon", four of them as
bare codes ("ar", "hi").** The catalogues were complete; a separate "preview" list held them back until
someone checked how they looked, and nothing made that check happen. Arabic also had no mirrored layout.
The server kept its own shorter list, so errors, cuisines and categories would have stayed English.

*Guard:* there is one list (`LocaleConstants`), `supported-locales.test.ts` pins all fourteen, and
`LANGUAGE_NAMES` names each. `check:structure` rule BJ blocks sides and arrows that do not mirror. The server
answers in `RECIPE_LOCALES`, and a cuisine or category without a name in one of them does not compile.

## The last word of a Hindi label was missing on Android (2026-12-30)

**"Add to diary" read "to diary" and "30 minutes" read "30", on Android 15 and later only.** Those versions
break lines by the drawn ink; React Native measures by the counted width, and Devanagari letters reach past it.
The label was a pixel short, so its last word wrapped out of the box. The web and the tests never showed it.

On iPhones the same labels lost the signs above their letters: the line was shorter than the script.

*Guard:* `overhang-room.test.ts` and `tall-script-line.test.ts`; every text goes through `ReadableText` (rule BF). **Rule: a new script is
tried on a real Android build, on labels sized to their own text, not only in the browser.**

## An Arabic visitor got the English page's left-to-right layout (2026-12-30)

**On the built website the words were Arabic and the layout was not; the development server showed both right.**
Pages are built in English. In the browser `useLocale` said "Arabic" during React's first pass, and React keeps
the built page's attributes when they differ, so `dir="ltr"` stayed for the whole visit.

*Guard:* `reading-side.web.test.tsx` hydrates an English page in Arabic. Same class as `useToday`: **the server
snapshot of `useSyncExternalStore` is what the build rendered, never the live value.**

## In Arabic, sideways rows never loaded their second page (2026-12-30)

**Collections, food shelves and cooked photos stopped at the first page, and on a phone set to Arabic the last
photo's thumbnail opened the first photo.** A list counts from the left. Inside a mirrored page the browser's
offsets run negative, and React Native itself turns them round by the *phone's* language, not the app's.

*Guard:* `HorizontalList` keeps the list left-to-right and flips it; `ignore-device-direction.ts` switches React
Native's own answer off; `horizontal-list.test.tsx`, `ignore-device-direction.test.ts`, and `check:structure`
rule BJ, which blocks a sideways `FlatList` anywhere else and now reads `left:` / `right:` positions too.

## The feed loaded twice for every visitor who does not read English (2026-12-30)

**The feed appeared, went blank and loaded again.** Pages hydrate in English and switch to the visitor's language
right after; the feed took that for a language switch. Its first request had already asked in the right language.

*Guard:* `use-recipe-list.test.tsx`, "loads the feed once for a visitor whose language arrives after the first
render". **Compare with the language requests ask in (`getLocale()`), not the one on screen.**

## Recipes stayed in the old language after a language switch (2026-12-30)

**An open recipe, cook mode and the lists behind Settings kept the old language.** The server writes recipes in the
reader's language, so a switch makes everything already loaded stale. Each screen had to remember to ask again; the
feed did, the recipe page did not.

*Guard:* `createRereadInNewLanguage` is the one list, beside the sign-out one. Its test fails for a store that is in
neither the re-read list nor the "holds no server text" list. `LocaleService.onSwitch` fires for a choice only, never
for the language restored at start-up, so nothing loads twice.

## The whole Android app went blank after an AI recipe (2026-12-31)

**"Cooking up your recipe" finished and every pixel of the app disappeared until it was closed; the recipe was lost.**
The tips card gave its rows `accessibilityRole="listitem"`. React Native's type ends in `| string`, iOS ignores an
unknown role and the browser wants this one, but Android throws while drawing the view and React Native shuts the
screen down. No JavaScript error happens, so the error boundary and the crash report both stayed silent.

*Guard:* `check:structure` rule BK reads the roles Android knows from the installed React Native, and
`recipe-tips-card.test.tsx`. **A value only the native side reads is tried on Android before a release; the AI
create flow is part of that run.**

**The same screen's language box sat under the clock and the battery icon.** It was added above the header, which
still kept the status-bar space for itself. *Guard:* `language-preview.test.tsx`. **Whatever is drawn first on a
screen owns the top inset.**

## Four more ways to create a recipe that went wrong on a real Android phone (2026-12-31)

Found by creating a recipe every way the app offers, on a device, with the log open.

**The app went blank while reading a photo.** The answer came before the checklist had finished, two rows went from
faded to solid at once, and Android was handed a view that already had a parent. *Guard:* eslint
`recipely/no-folding-view` (rule 6d). **"It worked when I tried it" was a matter of timing: the fast answer was the
one that broke.**

**A published recipe said "Only you can see this recipe", under a message saying it was published.** Recipes made in
this session were kept in a second store, and that copy won over the updated one on the recipe page and in cook mode.
*Guard:* the second copy is gone, so there is nothing to disagree with; `use-recipe-detail.test.tsx`. **One recipe,
one copy.**

**Publishing failed after ten seconds and had in fact succeeded.** The server lets an AI look at the words and the
photo, which takes up to 45 s; the app waited the ten seconds of an ordinary request. The same was true of adding a
photo, a comment and a cooked photo. *Guard:* `ai-waits.test.ts` lists every request an AI stands behind.

**A long recipe name lost its beginning in the editor**, and a recipe written by hand was labelled "AI draft".
*Guard:* `create-recipe-preview.test.tsx`; the name field is `AutoGrowTextInput`, which wraps.

## The assistant said what had not happened (2026-12-31)

**"Save the recipe" asked to publish it to everyone, and the receipt already said "Published the recipe".** "Save" was
wired to the publish question from when the button published. The receipt counted a question as a deed. Another receipt
showed the app's own word, "Opened the page · shoppingList".
*Guard:* `use-assistant-draft-actions.test.tsx` (save is private, and a refused save is not reported as saved),
`assistant-transcript-lines.test.ts` and `run-assistant-action-use-case.test.ts` (no receipt while waiting for a yes, no
internal words). **A receipt is for something done.**

## An unreadable answer left the screen loading forever (2026-12-31)

A server answer with a missing or malformed field threw inside a mapper. Nobody awaits that error, so the screen kept
its skeleton. *Guard:* `check:structure` rule BL registers every repository through `registerRepository`, which turns a
throw into a `Failure`; `strange-answers.test.ts` feeds each repository broken answers; one bad row no longer empties a
list (`readable-items.ts`). **The error handling must hold for the error nobody typed.**

## A crash report that did not say where (2026-12-31)

The blank-screen reports named no screen: the native side dies without a JavaScript error. *Guard:*
`use-screen-tracking.test.tsx`: every screen change leaves a breadcrumb in the crash log.

## A crash list full of crashes nobody had (2026-12-25 to 2027-01-01)

*Symptom:* 79 Android reports in a week, and "crash-free sessions" at 47 %. 74 came from our own test emulator, two from an
automated scan of the store build that opens internal screens with no data. A real phone's report named 1.21.0 for a session
that died on 1.19.0.

*Cause:* local release builds carry the production app id, and a test that force-stops the app looks like a death. The silent-death
marker was also set when Android started the process in the background for a push, where no goodbye ever comes.

*Guard:* `install-crash-handlers.test.ts` (an emulator sends nothing; a background start is not watched), `is-emulator.test.ts`
(a real phone is never taken for one) and `crash-sentinel.test.ts` (the marker names the version that died). **A test run must not
write to the list that says how users are doing.**

## A photo lost because Android closed the app behind the camera (2027-01-01)

*Symptom:* on a phone short of memory, taking or choosing a photo brought the user back to the first page. The photo, the pages
photographed before it and the typed note were gone, without a message. All seven places that take a photo did it.

*Cause:* the camera and gallery are other apps, and Android may close ours to make room. The pick's answer was only ever
awaited in memory. Expo's `getPendingResultAsync` is no cure by itself: it restores its record of the open picker after the
answer has already come, so when the whole process was closed it returns nothing (seen on an emulator with `am kill`).

*Guard:* `launchPhotoPicker` writes down what the photo is for before it opens anything; after a restart `useLostPhotoRecovery`
reads the camera's file from disk, reopens that screen and hands the photo over. Gallery picks that Android lost reopen the
screen with everything else on it, and say so. A note older than half an hour is ignored, and a profile photo is never
sent by itself. Tests: `photo-lost-while-app-closed.test.ts`, `use-lost-photo-recovery.test.tsx`
and one per screen ("… before Android closed the app"). `check:structure` rule BM refuses a direct call to the camera or
gallery. **What a user is in the middle of must not live only in memory while another app is in front.**
