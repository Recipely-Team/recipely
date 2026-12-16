# Chef character and mini-games

> **History, kept for its reasoning.** Written in November 2026, before any of it was built. The
> chef, the wardrobe and the Games hub have shipped since, so the status board and "nothing is
> built yet" below are out of date. The code is the current truth.

The voice assistant "Şef" gets a body: a cute chef character that talks, that the user dresses
and colours, and that plays the main role in small games inside Recipely. Recipely becomes a
small "super app" that hosts these games. Requested by the owner on 2026-11-15. Nothing here is
built yet; this file is the plan and the decision record (D1…), which later code comments cite.

**Architecture research, 2026-11-18:** [`games-architecture-research.md`](games-architecture-research.md)
records the platform review (embedded games first, a standalone flagship app only for a proven
hit, no "Recipely Play"), the policy facts, the questions for Apple, Game Kit v1, package
isolation, sign-in for future game apps and backend capacity. Its "Changes this implies" list is
applied to the decisions below once the owner confirms it.

## Status board

| Phase | Work | Status | PR |
|-------|------|--------|-----|
| 0 | Character design in Claude Design (base, states, wardrobe, game poses) | ⬜ not started | — |
| 1 | Quality spike: one WebGL level measured on real phones (gate for D2) | ⬜ | — |
| 2 | The chef in Recipely: rig, talking, wardrobe, saved look | ⬜ | — |
| 3 | Game platform: index, download/sign/cache, WebView host, `game-kit` | ⬜ | — |
| 4 | First game (an original kitchen platformer, D9) | ⬜ | — |
| 5 | Rewards: premium days for finished levels (backend) | ⬜ | — |
| 6 | "Play while you wait" on timers and imports | ⬜ | — |

## What the owner asked for

- A chef character for the assistant: cute, and it talks.
- Customisable: aura colour, clothes, accessories. Premium users get more to choose from.
- Small games that use the user's own customised chef. The games live in their own
  repositories as libraries; Recipely hosts them.
- Real mobile-game quality, not low-quality web games; no Android or iOS code written by us.
- The app must not grow much in MB.
- Suggest a game while a timer runs or a recipe import is waiting.
- The first game: a platformer with a recipe theme.
- Finishing a level earns free premium days (owner's choice: "Premium days per level").
- Design in Claude Design first; the same customised chef must work in every game.

## Decisions

**D1. One character, one data shape.** The chef is a layered vector rig: body, face (eyes,
mouth, cheeks), hat, top, apron, accessory, aura. A user's look is a small JSON value,
`ChefLook` — `{ version, aura, skinTone, hat, top, apron, accessory }`, each a catalogue id or
colour token. The app, the backend and every game read the same `ChefLook`; nothing else about
the character is stored per user. A game never draws its own chef from scratch.
The parts are SVG layers (from the Claude Design drawing): the app draws them with
`react-native-svg` (already in the app — no new native code), and a game turns the same layers
into sprite textures for the user's look when it loads. New wardrobe items are new SVG layers
served by the backend, so they need no app release either. (Rive was considered: excellent
animation and runtimes for both RN and web, but it is authored in the Rive editor, not in
Claude Design, and its RN runtime is another native library — revisit if the SVG rig's
animation is not lively enough.)

**D2. Games are WebGL games, downloaded on demand — new games without an app release.**
(Owner, 2026-11-15: "if we can add games without new app version that would be so good",
"I want good quality and fast games", no Android/iOS code, small app.) Researched options:

| Option | New game without app release | Quality / speed | App size | Our native code |
|---|---|---|---|---|
| **A. WebGL game engine in a WebView, games downloaded** | **Yes** — Apple 4.7 allows "HTML5 and JavaScript mini apps and mini games" not embedded in the binary; Google Play exempts JavaScript in a WebView | Good: GPU WebGL; iOS WKWebView runs JavaScript with JIT (the app's Hermes has none). Must be proven on a low-end Android (spike, Phase 1) | ~+1–2 MB once (engine + WebView); games 0 MB until played | none (`react-native-webview` is a maintained package) |
| B. React Native Skia + Reanimated, games bundled | No — 2.5.2 forbids downloaded code that "introduces or changes features"; every game is a store release | Best feel: native GPU, UI-thread animation | +4–12 MB (Skia native libs) + each game | none |
| C. Re.Pack / Module Federation remote RN bundles | Technically, but a new game is new functionality (2.5.2) and Metro must be replaced by Rspack | Same as B | as B | none |
| D. Unity / Godot as a library | No | Best for big games | +20–40 MB | a native bridge |

**Choice: A**, with a hard gate: Phase 1 builds one real level and measures it on a low-end
Android phone and an iPhone. If it does not hold 60 fps with good touch response, fall back to B
for the platformer (games then arrive with app releases).

**D3. Engine: Phaser 4 (WebGL).** A complete 2D framework — arcade physics, tilemaps, sprite
animation, input, audio, camera — which a platformer needs; PixiJS is a renderer only. The engine
and the host page ship once inside the app (not downloaded), so a game opens instantly and only
its own code and art are fetched. Each game is its own repo (`Recipely-Team/game-<name>`), built
to a versioned, signed package on our CDN, listed by a backend game index.

**D4. Compliance for downloaded games (Apple 4.7.1–4.7.5, Google Play).**
- 4.7.2: the game gets no native APIs. The bridge carries only data: the chef look, locale,
  premium flag, sound on/off in; level finished / exit / ready out. Haptics and sound effects are
  played by the host on a game event, not called by the game.
- 4.7.3: no user data or permissions reach a game.
- 4.7.4: the backend game index lists every game, and each has a universal link
  (`recipely.net/games/<id>`).
- 4.7.5: each game carries an age rating; games above the app's rating are not offered.
- 4.7.1: privacy rules apply; a "report a problem" entry on every game; no purchases inside games
  (premium is bought only through the app's existing in-app purchase).
- Packages are signed; the app refuses an unsigned or tampered package. Downloaded once, cached,
  playable offline afterwards.

**D5. Size budget, enforced by a gate.** Measured before/after on both platforms and recorded in
`docs/ios-app-size.md`: the WebView package + bundled engine ≤ 2 MB on the store download. Each
game package ≤ 3 MB (code + atlases + sounds), downloaded on first play with progress, and
prefetched on Wi-Fi when a timer starts (D12). A CI check in each game repo fails over budget.

**D6. The chef is designed first, in Claude Design** (rule 28), on the Recipely Prototype: the
base chef, the talking/listening/thinking/happy states, the full wardrobe with free and premium
items, the aura colours, and the game poses (idle, run, jump, fall, win, lose). The design is
drawn as separable layers, because it has to be rebuilt as the rig in D1; a flat illustration
is not enough. The prototype then produces the RN implementation spec, and the built chef is
compared back against it in every state and at every size, in light and dark.

**D7. Host ↔ game contract.** A game is a package the host loads into its WebView. In:
`{ look: ChefLook, locale, isPremium, sound: on|off, reducedMotion }`. Out (messages):
`ready`, `levelFinished(levelId, proof)`, `exit`, `event(name)` for haptics/sounds. The game
never calls the network, storage or the store itself; the host does (D4). That keeps games
small, testable, and unable to grant rewards on their own.

**D8. Talking.** The chef's mouth follows the assistant's voice: `@live-assistant/core` already
produces output loudness levels (`LevelTimeline`), which drive the mouth shape (closed, small,
open) and a light bounce. Listening, thinking and speaking map to the assistant states that
exist today.

**D9. The first game is original.** A side-scrolling kitchen platformer: the chef runs and jumps
through a kitchen, collects the ingredients of a real recipe, avoids hazards (spills, hot pans),
and finishing a level "cooks" the recipe. It is our own game in the platformer genre. It must
not copy any existing game's name, characters, levels, art, music or look (no plumber, no
mushrooms, no pipes, no question blocks).

**D10. Rewards are granted by the backend, never by the game.** Finishing a level gives
**1 premium day, at most 7 per calendar month** (numbers are config, not code). Flow:
1. The host asks the backend for a play session (`POST /games/sessions` → `sessionId`).
2. On finish the game reports `levelId` plus a compact proof (duration, collected items, a
   seeded check value).
3. The backend checks the session (one claim per session, plausible duration, monthly cap, one
   reward per level per day) and extends the premium entitlement with source `reward`.
Apple and Google: premium days earned by playing are free, not sold, so no in-app purchase is
involved; they stack on top of a paid subscription without touching it.

**D11. Customisation and premium.** The wardrobe catalogue lives on the backend (ids, slot,
`premiumOnly`), so items can be added without an app release when their art is already in the
rig. Free users get a starter set (several aura colours, basic hats and aprons); premium unlocks
the rest. The backend validates every saved `ChefLook` against the catalogue and the user's
premium status; when premium ends, premium items stay saved but render as their free fallback
until premium returns.

**D12. "Play while you wait".** When a timer is running or a recipe import is pending, a small
dismissible card offers a game. It never interrupts: no pop-up over cooking steps, no sound
until the user taps, and it remembers "not now" for the day.

**D15. The assistant keeps its size and place** (owner, 2026-11-16). The chef lives in the
existing assistant panel — the same size and position as today, never full screen. An optional
full-screen "just talk" mode may come later, but the assistant keeps reading the screen
underneath (the recipe stays readable to it).

**D16. The look decides it** (owner: "Design will make the real difference"). The chef must be
polished and genuinely cute; a simple or generic character is not accepted. Every state is a
smooth looping animation: idle, listening, speaking, thinking, sleeping, happy, hello, goodbye,
surprised, confused, sorry, working (long tasks), success — each with a reduced-motion pose.

**D13. Everything is voice-reachable** (owner's rule): the assistant can open the wardrobe,
change the aura colour or an item by name, start a game, and say how many reward days are left
this month. Each gets an action, a handler and a test.

**D14. Accessibility.** The chef has an image description; the wardrobe works with a screen
reader and at the largest text size; games have a reduced-motion mode, pause on background, and
never require precise timing to finish level 1.

## Phases

### Phase 0 — design (Claude Design)
- [ ] New chat in the Recipely Prototype: the chef base as separable layers, 5 states, mouth
  shapes, wardrobe (aura ×8, hat ×6, top ×4, apron ×6, accessory ×6; free vs premium), game poses.
- [ ] Wardrobe screen, the chef on the assistant panel, the games hub, the "play while you wait"
  card — phone + web, light + dark, EN + TR.
- [ ] RN implementation spec out of the prototype → `src/presentation/design-spec.md`.

### Phase 1 — quality spike (decision gate for D2)
- [ ] Throwaway repo: Phaser 4 + one platformer level + the chef sprite, inside a
  `react-native-webview` in a dev build.
- [ ] Measure on a low-end Android and an iPhone: frame rate, touch-to-jump latency, load time,
  memory, size added. Record the numbers here. Pass → A; fail → B.

### Phase 2 — the chef in Recipely
- [ ] `ChefLook` type + catalogue (app domain + backend), SVG rig renderer (`react-native-svg`).
- [ ] Backend: `chefLook` on the user, catalogue route, premium validation (D11).
- [ ] App: chef on the assistant panel with talking mouth (D8), wardrobe screen, voice actions (D13).

### Phase 3 — game platform
- [ ] Backend: game index (D4), signed package manifest, game sessions.
- [ ] App: games hub route, the WebView host with the bundled engine, download/cache/verify,
  bridge, pause on background, size gate (D5).
- [ ] `Recipely-Team/game-kit`: shared Phaser scenes, chef sprite builder from `ChefLook`,
  bridge client, build + sign + publish pipeline.

### Phase 4 — first game
- [ ] `Recipely-Team/game-kitchen-dash` (working name): an original kitchen platformer (D9),
  3 levels to start, ingredients from real Recipely recipes.

### Phase 5 — rewards (backend)
- [ ] Level-finish claims, monthly cap, entitlement source `reward` (D10); tests for replay,
  duplicate claims and the cap.

### Phase 6 — "Play while you wait"
- [ ] Card on running timers and pending imports, Wi-Fi prefetch (D12); analytics.

## Open questions for the owner
- D2 option A (downloaded WebGL games, proven by the Phase 1 spike) vs B (native Skia, games
  only with app releases).
- `react-native-webview` as a new native package (CLAUDE.md exception).
- The character's name: keep "Şef" (the assistant's name today) or a new name.
- Final reward numbers (D10): 1 day per level, 7 per month proposed.
