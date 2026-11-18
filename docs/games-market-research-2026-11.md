# Games market research and game slate (2026-11-19)

Owner's request (2026-11-18): "derin araştırma yap insanların en sevdiği güncel oyunları konseptleri hikaye türleri vb her şeyi bul onlara göre plan yapalım hangi oyunları yapacağımıza. Bir tane de 3d oyun istiyorum mümkünse itibar için önemli."

Companion to `docs/chef-and-games-plan.md` and `docs/games-architecture-research.md`. Figures are
from third-party trackers and blogs (sources at the end); treat them as directional.

## What people play and pay for (2026)

| Signal | Finding | So for us |
|---|---|---|
| Biggest casual genre | Puzzle is **44 %** of casual-game revenue in H1 2026; merge is the fastest-growing subgenre (~$1.3 B IAP in H1) | A daily puzzle and a merge-flavoured meta are the safest bets |
| Hybrid-casual | The only casual segment that grew in-app revenue (+20 % to $4.2 B); top titles beat casual games on D7 retention | Short sessions + a light meta (collections, a place you build up) |
| Download giants | Block Blast! (simple block puzzle, 300 M+ downloads), Roblox, Free Fire | Simplicity wins downloads; one-thumb input |
| Cozy | "Cozy" tag on Steam +143 % year on year (1,041 releases in 2026 so far); cozy **cooking** 9 → 42 | Our chef + kitchen theme is squarely in the growth lane |
| Cooking games | Cooking Fever 450 M downloads, Cooking Madness 283 M+ (4.8★): **time management** — serve customers before closing | The proven cooking loop is serve-the-queue, not simulation |
| Games inside non-game apps | LinkedIn Games: **3.5 M daily players**, one puzzle per day, resets at midnight; Duolingo streaks/quests drive DAU | A *daily* recipe puzzle with a streak fits Recipely exactly |
| Story | Bain 2026 (5,339 gamers): the most-picked ideal experience is story-driven, designer-made (26 %), then sandbox/UGC (22 %) | A light, warm story arc (the chef's little diner growing) lifts retention without long cutscenes |
| 3D on the web | Small, polished 3D browser games travel (e.g. *Messenger*, a tiny-planet delivery game in Three.js) | A cozy 3D diorama is achievable in WebGL and is what earns attention |

## Story directions that fit Recipely

1. **The chef's diner grows** (cozy progression): from a food cart to a little diner to a busy restaurant. Each
   day unlocks a recipe; regular guests return and remember their order. Found-family warmth, no villain.
2. **The recipe journal** (collection): every finished level/dish fills a page of the chef's cookbook. This links
   play back to real Recipely recipes.
3. **Market mystery** (light mystery for a later game): ingredients go missing at the night market; follow clues.

## The slate

| # | Game | Status | Why | Session |
|---|---|---|---|---|
| 1 | **Kitchen Dash** (2D platformer) | Built; polishing | Action + level design; shows the chef moving | 2–4 min/level |
| 2 | **Catch & Cook** (2D arcade, tilt) | Built; polishing | One-thumb/tilt, endless, high score | 1–3 min |
| 3 | **Tiny Diner 3D** (3D cozy time-management) | **Building now** | The proven cooking loop (serve the queue) in a cozy 3D diorama; the reputation piece | 2–3 min/day |
| 4 | **Daily Recipe Puzzle** (2D puzzle, daily) | Next | Puzzle = 44 % of casual revenue; LinkedIn-style daily habit with streaks; ties into real recipes | 1–2 min/day |
| 5 | **Kitchen Merge** (merge meta) | Later | Fastest-growing subgenre; a home/diner to decorate as the long-term meta across games | ongoing |

**Shared meta (later):** one "Chef's Diner" that every game feeds — coins/stars from any game decorate it; the
recipe journal fills; streaks across games. Rewards stay decided and capped by the backend (D-decisions).

## Tech for the 3D game

Three.js (WebGL 2), Vite, TypeScript — same packaging as the 2D games (one origin per game, CSP, Game Kit v1).
Mobile budget: orthographic diorama camera, low-poly meshes built in code (no model files), toon materials
with a 3-step gradient, one shadow-casting light with a small shadow map, pixel ratio capped at 2, no
post-processing. Target 60 fps on mid phones; measure on a real device before shipping.

## Sources

- Singular — Top mobile games 2026: https://www.singular.net/blog/top-mobile-games/
- Sensor Tower — Top 10 worldwide mobile games, Aug 2026: https://sensortower.com/blog/top-10-worldwide-mobile-games-by-revenue-and-downloads-in-august-2026
- AppMagic — Casual Games Report H1 2026: https://appmagic.rocks/research/casual-report-H12026
- Mobidictum — Puzzle and merge lead casual growth H1 2026: https://mobidictum.com/casual-games-mobile-marketing-report-h1-2026/
- Game Growth Advisor — Hybrid casual 2026: https://gamegrowthadvisor.com/blog/2026-04-16-hybrid-casual-game-design-strategy-2026/
- PC Gamer — the cozy gold rush: https://www.pcgamer.com/games/life-sim/are-we-in-the-cozy-gaming-gold-rush-era-cozy-has-grown-over-250-percent-on-steam-and-200-percent-in-my-inbox-since-2024/
- Steam Page Analyzer — Cozy games 2026: https://www.steampageanalyzer.com/blog/cozy-games-steam-2026-niche-report
- Cooking Fever (Wikipedia): https://en.wikipedia.org/wiki/Cooking_Fever
- Cooking Madness (Google Play): https://play.google.com/store/apps/details?id=com.biglime.cookingmadness&hl=en
- Most downloaded cafe & restaurant Android games: https://arbytestudios.com/genre/cafe-restaurant/
- LinkedIn Games 2026: https://cripsywire.com/linkedin-games-2026/
- Deconstructor of Fun — Duolingo's game principles: https://www.deconstructoroffun.com/blog/2025/4/14/duolingo-how-the-15b-app-uses-gaming-principles-to-supercharge-dau-growth
- Bain — Gamer Survey 2026: https://www.bain.com/insights/gamer-survey-the-end-of-the-average-gamer-gaming-report-2026/
- itch.io — top Three.js games: https://itch.io/games/top-rated/made-with-threejs
- Utsubo — 100 Three.js tips (2026): https://www.utsubo.com/blog/threejs-best-practices-100-tips
