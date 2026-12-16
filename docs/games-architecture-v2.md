# Games architecture v2 — independent games, token sign-in, guest play (2026-11-19)

Owner direction (2026-11-19): games open **inside the app** but are **independent systems** on their own
Cloudflare origins; the app opens a game **with a token** and the game reads the character and other info
**from the Recipely server**; each game **keeps its own scores and progress**; **guests can play**; the game
should be one you **come back to now and then**, not play-once; quality must be **top tier**.

Supersedes the hosting/identity parts of `games-architecture-research.md` (Game Kit v1 messages stay).

## 1. Architecture

```
Recipely app (WebView / web frame)                Recipely API (api.recipely.net)
  │ 1. POST /games/{gameId}/session ───────────────▶ mints a game token (JWT, ES256, 10 min)
  │◀──────────── { token } ─────────────────────────   aud = gameId, sub = pairwise player id
  │ 2. opens https://<game>.pages.dev/#t=<token>         (HMAC(userId, gameId) — never the real id)
  ▼                                                     /.well-known/jwks.json (public keys)
Game client (static, Cloudflare Pages)                    ▲
  │ 3. POST /api/session {token | guestId} ─▶ Game Worker (Cloudflare Workers + D1, per game)
  │                                            ├─ verifies the JWT locally with cached JWKS (exp, iss, aud)
  │                                            ├─ 4. GET /games/me (Bearer token) ─▶ Recipely: chef look,
  │                                            │      display name, locale, premium (read-only scope)
  │◀── game session + save ───────────────────├─ D1: players, saves, scores, events (its own data)
  │                                            └─ 5. rewards → Recipely (server-to-server, signed, capped)
```

| Decision | Choice | Why |
|---|---|---|
| Where games run | Inside the app: WebView (phones), embedded frame (web app); code on each game's Cloudflare origin | Owner's rule; one game = one origin = its own CSP, cache and deploys |
| Identity hand-off | Short-lived **game token** (JWT ES256, 10 min, `aud` = game) in the URL **fragment** (`#t=`), never the query | Fragment isn't sent to servers or logs; short life limits a leak; per-game `aud` stops replay in another game |
| Player id inside a game | **Pairwise**: HMAC(userId, gameId) | A game never learns the Recipely user id; two games can't correlate players |
| Character and profile | The game's Worker calls `GET /games/me` with the token | Owner's rule: the game reads it from the Recipely server, so an outfit change shows next launch |
| Game data | Each game's own Worker + **D1** (saves, scores, events) | Independent systems; Recipely's 1 GB box carries none of it |
| Verification | JWKS cached a few minutes in the Worker, WebCrypto, check `exp`, `iss`, `aud` | No call to Recipely on every request |
| Scores | Server-checked, never trusted from the client: timestamps from the Worker, bounded progress per minute | Idle progress is computed on the server from time, so it can't be faked |
| Rewards to Recipely | Worker → Recipely signed server call; Recipely decides and caps (e.g. premium days) | Rewards stay a Recipely decision |
| Guests | Game creates a **guest id** (random, kept by the app per device and passed as `#g=`; on the web, in the game origin's storage); Worker keeps a guest save | Play without an account |
| Guest → account | On first signed-in launch with a guest save, the Worker links it to the pairwise id if the account has no save; if both exist, the player picks one | Industry pattern: prompt early, warn guests their progress lives on this device |
| Account deletion (Apple 5.1.1(v)) | Recipely calls each game's `DELETE /api/players/{pairwiseId}` | Deleting the Recipely account deletes game data |

## 2. User flows

1. **Signed in, first time:** Profile → Games → card → app gets a token → game opens with the chef in the user's
   outfit and their name → tutorial (60 s, playing immediately) → progress saved on the game's server.
2. **Guest:** same, without a token → the game says "Playing as a guest — sign in to keep your diner on every
   device" (once, after the tutorial) → guest save on the game's server.
3. **Guest signs in:** next launch carries token + guest id → the guest diner becomes their account's diner.
4. **Coming back later:** opening the game shows what happened while away ("3 guests ate, +240 coins"), today's
   special, one new thing to do; a session is 1–3 minutes, more if they want.
5. **Outfit changed in Recipely:** the game re-reads `/games/me` on every launch and on `resume`.
6. **Token expires mid-session:** the game asks the host (`token.refresh` over Game Kit) → app mints a new one.
7. **Offline:** the game runs on its last save and syncs when back online; nothing is lost.
8. **Account deleted:** Recipely deletes the player in every game.

## 3. The game: one persistent cozy game, built to a higher bar

Research: the games people return to daily are **cozy idle restaurant/collection** games — *Animal Restaurant*
(10M+ downloads, 4.9★ on iOS from 167k ratings), *Cats & Soup* (the kitchen keeps cooking while you're away),
*Idle Restaurant Tycoon* (5M+). Players return for **cute art, decorating, unlocking guests and outfits**, and
because **there is nothing to fall behind on**. Aggressive ads are the top complaint.

**Proposal — "Chef's Diner"** (working title): your Recipely chef's own little restaurant that keeps running.
- **Away:** the diner cooks and serves on its own; coming back collects coins and tips (computed on the server).
- **Short visits:** tap to serve a VIP guest, cook today's special (a real Recipely recipe of the day), clear a
  quick order rush — each 30–90 s.
- **Collect and decorate:** guests with personalities and stories, recipes to unlock, furniture and themes, your
  chef's outfits from Recipely.
- **Days and seasons:** daily special, weekly guest, seasonal events.
- **Recipely link:** cooking a real recipe in Recipely unlocks it in the diner; Recipely rewards are capped.

**What "top tier" needs that the current games lack:**
- **Art direction first:** a real illustrated art set (Claude Design board + a commissioned or generated asset
  pack); code-drawn primitives were the main reason the current games feel low-level.
- **Feel:** 60 fps animation, satisfying feedback, readable UI, sound and music.
- **Content:** dozens of guests, recipes and decorations at launch.
- **Live data:** events and balancing from the game's server without an app update.

Tech for Chef's Diner: 2D illustrated (Phaser 4 or PixiJS) is the faster way to that quality on phones; 3D
(Three.js) only with real models. The three current games stay as mini-games inside it or as extras.

Sources:
- Cozy mobile games 2026: https://cozygamereviews.com/mobile-games/best-cozy-mobile-games/
- Idle mobile games 2026: https://incrementalgames.org/best/mostly-idle-incremental-games-mobile
- Idle Restaurant Tycoon (Google Play): https://play.google.com/store/apps/details?id=com.kolibrigames.idlerestauranttycoon&hl=en_US
- Cozy idle games and retention: https://www.monstercountryidle.com/best/cozy-games/
- JWT at the edge (Workers): https://ssojet.com/blog/how-to-validate-jwts-efficiently-at-the-edge-with-cloudflare-workers-and-vercel
- Workers + D1 game backend: https://dev.to/flowerfestival/building-a-browser-game-with-astro-cloudflare-workers-and-a-verifiable-d1-leaderboard-1mji
- Guest → account (LootLocker): https://docs.lootlocker.com/players/unified-player-account/how-to/transition-guest-player
- Account linking (CrazyGames SDK): https://docs.crazygames.com/sdk/unity/user-linking
