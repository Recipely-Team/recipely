# Games architecture research (2026-11-18)

Research behind the game-platform decisions in [`chef-and-games-plan.md`](chef-and-games-plan.md).
Three architecture proposals from ChatGPT were reviewed critically and checked against official
policy pages and the two repos. This file records the conclusions; the plan records the decisions.

## Decision

**A staged hybrid, games inside Recipely first.**

1. **Now:** mini-games run inside Recipely: a WebView, Phaser 4 for 2D, the Game Kit v1 message
   protocol, and rewards decided by the backend.
2. **Later, only for a proven hit:** one standalone flagship app (Unity, or Godot if the licence or
   size decides it). Recipely becomes its sign-in provider through OAuth 2.0 with PKCE and OpenID
   Connect, and the game's backend reports reward events to Recipely server to server.
3. **Rejected:** every game as its own app (install friction, a per-app maintenance cost for a small
   team, and Apple 4.3 / Google spam risk), and a separate "Recipely Play" app (friction plus the
   same 4.7 question, and it cuts the link to Recipely).
4. **Rejected as the default engine:** Unity Web (large WebAssembly builds, slow first load, iOS
   memory kills, and WebAssembly is not named in Apple 4.7).

## Policy facts (official sources)

| Source | What it says | Status |
|---|---|---|
| Apple 2.5.2 | Apps may not "download, install, or execute code which introduces or changes features or functionality of the app" | Verbatim |
| Apple 4.7 | Apps may offer software not in the binary, "specifically HTML5 and JavaScript mini apps and mini games"; the November 2025 update put these explicitly in scope | From a summary of the page |
| Apple 4.7.2 | The app "may not extend or expose native platform APIs or technologies to the software without prior permission from Apple" | From a summary |
| Apple 4.7.3 | No data or privacy permissions shared with a mini game "without explicit user consent in each instance" | From a summary |
| Apple 4.7.4 / 4.7.5 | An index of the software with universal links; an age-restriction mechanism | From a summary |
| Apple 4.3(a) | "Don't create multiple Bundle IDs of the same app" | From a summary |
| Apple 4.8 | Exempt from Sign in with Apple when the app "exclusively uses your company's own account setup and sign-in systems" | From a summary |
| Apple 5.1.1(v) | An app that creates accounts must offer account deletion inside the app | From a summary |
| Apple 3.1.1 | Apps "may not use their own mechanisms to unlock content or functionality" | From a summary |
| Apple Mini Apps Partner Program | Opt-in; 85% of qualifying in-app purchases inside hosted mini apps; requires the Advanced Commerce and Declared Age Range APIs; hosted mini apps must not be controlled by the host developer | Verbatim (program page) |
| Google Device and Network Abuse | No downloaded dex/JAR/.so; exempt: "JavaScript in a webview or browser"; a violation: "a webview with added JavaScript Interface that loads untrusted web content" | Verbatim |
| Google Spam | No "multiple apps with highly similar functionality"; small-content apps "should consider creating a single app that aggregates all the content" | Verbatim |
| Firebase Dynamic Links | Shut down on 25 August 2025; Google points to third parties (Branch, AppsFlyer, …) for deferred deep links | Verbatim |
| Google Play Install Referrer API | Returns the referrer URL of the installed package; this makes deferred links reliable on Android | Verbatim |

The Apple guidelines page loaded only partly; quotes marked "from a summary" must be rechecked on
the page before they are quoted to Apple.

Links: [App Review Guidelines](https://developer.apple.com/app-store/review/guidelines/) ·
[Guidelines update, Nov 2025](https://developer.apple.com/news?id=ey6d8onl) ·
[Mini Apps Partner Program](https://developer.apple.com/programs/mini-apps-partner/) ·
[Device and Network Abuse](https://support.google.com/googleplay/android-developer/answer/9888379) ·
[Spam and Minimum Functionality](https://support.google.com/googleplay/android-developer/answer/9899034) ·
[Dynamic Links FAQ](https://firebase.google.com/support/dynamic-links-faq) ·
[Install Referrer](https://developer.android.com/google/play/installreferrer) ·
[RFC 8252](https://www.rfc-editor.org/rfc/rfc8252)

## Questions for Apple, in writing, before building

1. Do downloaded HTML5/JavaScript games that **Recipely itself makes** fall under 4.7, or are
   they new features under 2.5.2? All of Apple's examples host other developers' games.
2. Is WebAssembly (Unity Web, Babylon's Havok physics) acceptable under "HTML5 and JavaScript"?
3. May a game send one `haptic` message that the host plays natively (4.7.2)?
4. Is granting free premium days for playing acceptable while Premium is sold only through
   in-app purchase (3.1.1)?

If the answer to 1 is no, the mini-games ship inside Recipely releases and only levels and art are
downloaded. Everything still stays inside Recipely.

## Real-world examples

- **YouTube Playables:** 75+ free HTML5 games inside the YouTube iOS and Android apps, loaded from
  the web, with no purchases. The closest technical match.
- **Telegram mini apps:** HTML5 games in Telegram; Apple has acted on payments made outside in-app
  purchase (developer forum report).
- **LinkedIn Games** (Queens, Pinpoint, Crossclimb): daily first-party puzzles for engagement in a
  non-game app. The closest product match; technology not confirmed.
- **Netflix Games:** every game is a separate native app. This is where native engines lead.

Every successful example uses free, short, casual games.

## Engine and packaging conclusions

- **The contract is engine-free.** Recipely owns the catalogue, sessions, the Game Kit, packages,
  permissions and rewards; the game owns rendering, physics, input and audio. There is no runtime
  abstraction layer over engines.
- **2D:** Phaser 4. **3D:** chosen when a 3D game is planned: Babylon.js (complete, but Havok is
  WebAssembly), PlayCanvas (small, editor-centred) or Three.js (renderer only).
- **The engine travels with the game, not with the app.** A manifest pins the engine version; files
  are stored by content hash, so games on the same engine share one download.
- **Motion sensors, camera, microphone, GPS and gamepads** come from the WebView's standard web
  APIs, not a native bridge. Bridging sensors through React Native is slower than the web events.
  The only real gap is iOS haptics, a 4.7.2 question.

## Game Kit v1 (minimum)

A versioned message protocol, `{ kit: 1, id, type, payload }`, with every message schema-checked:

- Host → game: `launch { kitVersion, gameId, sessionId, locale, chef, settings, granted }`,
  `pause`, `resume`, `chefChanged`, `settingsChanged`.
- Game → host: `ready`, `progress.load`, `progress.save` (≤ 8 KB per user per game),
  `score.submit { levelId, score, proof }`, `haptic { pattern }`, `exit`, `log`.
- Not included: a user profile (4.7.3), `rewards.claim` (the backend decides from the session), and
  sound effects through the host (Web Audio works in the WebView).

## Packages and isolation

- A manifest signed with Ed25519 carries the id, version, engine and engine version, Game Kit
  range, minimum app version, entry file, capabilities, age rating and a SHA-256 hash for every
  file. The backend catalogue pins versions, so a rollback is one row.
- **Version 1 without native code:** each game loads from its own HTTPS subdomain on the CDN (one
  origin per game), with a strict Content-Security-Policy header (only its own origin, no frames),
  an `incognito` WebView, navigation locked to that origin, and the sender checked on every
  message.
- **Offline play** needs a native loader (Android's asset loader plus an iOS URL-scheme handler, or
  an in-app localhost server with one port per game). That is a native change and needs the
  owner's approval.
- Only our own reviewed games run behind the bridge; this is Google's JavaScript Interface rule.

## Standalone flagship apps (later)

- **Sign-in:** the game starts OAuth 2.0 with PKCE (RFC 8252). The authorisation address is a
  Recipely universal link / App Link, so the installed Recipely app shows a one-tap
  "Continue as X"; without Recipely, it opens web login in `ASWebAuthenticationSession` /
  Custom Tabs. The code is single-use, valid for 60 s and bound to PKCE, `client_id` and the
  redirect address. The game backend (a confidential client) swaps it for an ID token with a
  **pairwise id per game** and narrow scopes, then issues its own tokens. Recipely's tokens never
  leave Recipely.
- **No credentials in links Recipely opens:** a code the game did not request can be swapped in
  by an attacker (login CSRF). Links carry only intent (`/play?level=3`).
- **Not installed:** Android passes the target through the Install Referrer. iOS has no official
  deferred deep link, so the first launch shows "Continue with Recipely" and only the target level
  may be lost.
- **Edge cases:** a game opened directly keeps its own session; signing out of Recipely does not
  sign out games (optional notification); deleting the Recipely account revokes every grant and
  each game deletes its account (5.1.1(v)); "Connected games" in Profile unlinks.
- **Partner API:** `GET /partner/chef/{pairwiseId}` and
  `POST /partner/reward-events { gameId, pairwiseId, eventType, eventId, occurredAt }`,
  authenticated with a signed JWT client assertion; `eventId` is idempotent. Recipely caps rewards
  per game, alerts on anomalies, and can switch rewards off per game.
- **Chef look:** stored as meaning, e.g. `{ schema: 1, base, items: { hat, apron }, palette, unlocked }`.
  Each game ships its own sprites or meshes for the ids it supports and falls back per slot.

## Backend capacity

Measured, not assumed: production is a 1 OCPU / 1 GB Oracle box
(`recipely-backend/docker-compose.yml`): Postgres capped at 512 MiB, the Express + Prisma API at
384 MiB. The estimate assumes 30% of daily users play about 3 sessions a day at 6 calls each, with
peak at 5× the average:

| Daily users | Game calls/day | Peak | Session rows/day |
|---|---|---|---|
| 1,000 | 5,400 | ~0.3 req/s | ~900 |
| 10,000 | 54,000 | ~3 req/s | ~9,000 |
| 100,000 | 540,000 | ~30 req/s | ~90,000 |

This fits, provided that:

- game files come from a CDN (Cloudflare R2, no egress fees), never from the box;
- progress is at most 8 KB per user per game;
- raw sessions are deleted after 90 days and only totals kept;
- there is no real-time multiplayer and no live global leaderboard (top 100 per week, cached);
- game endpoints get their own rate limit.

A flagship app adds less than 1 req/s to Recipely even at 100k daily users. Its own backend
(Nakama or a small TypeScript service) runs off the Recipely box.

## Proof of concept (Phase 1)

A three-way bake-off: a Phaser 4 cooking level, a Babylon.js 3D kitchen, and the same scene in Unity
Web, all in the same WebView host.

- **Devices:** a low-end Android (3–4 GB RAM), a Pixel 6a-class phone, an iPhone XR or 11, and a
  recent iPhone.
- **Measure:** first and cached load time, average FPS, 1% lows, frame-time variation, touch and
  tilt latency (filmed at 240 fps), peak memory, battery and heat over 10 minutes, switching
  between games, and returning to Recipely.
- **Pass:** average ≥ 55 FPS with 1% lows ≥ 45 on the low-end Android; latency ≤ 70 ms; cached
  load ≤ 2 s and first load ≤ 5 s on 4G; no WebView crash in 15 minutes; memory released after
  exit.

## Changes this implies for the plan

- D3: the engine travels with the game instead of being bundled in the app.
- D4: add the capability model, the iOS haptics exception and Google's JavaScript Interface rule.
- D7 becomes Game Kit v1 above.
- D10: accept `reward-events` from partner backends as well.
- D11: the meaning-based chef schema with versions.
- New D17: standalone flagship apps, as above; not built until a game proves demand.
- Phase 0: the written questions to Apple are a gate. Phase 1: the three-way bake-off.
- Out of scope: Recipely Play, purchases inside games, multiplayer on the Recipely box.
