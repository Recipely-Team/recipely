# Design sync audit — app vs. Claude Design prototype

Started 2026-11-17 at the owner's request: "Claude design and app code is so different … sync the design"
(app → match the prototype, every screen). Compared at desktop width, Turkish, against the
[Recipely Prototype](https://claude.ai/design/p/174d3c66-20f8-49e9-bffa-3bf97ef8aaf1?file=Recipely+Prototype.html)
and the local app on the dev API. The Recipes feed is out of scope by an earlier owner decision
(the scroll-hiding app bar stays; the prototype's feed page is not the target).

| Screen | Status | Differences | Decision |
|---|---|---|---|
| Profile (web) | **Done** (#696) | Was one column; prototype is identity card + settings. Badges (early user / verified / streak) have no data; EN/TR shown as two buttons where the app has a 9-language dropdown | Built; badges and the dropdown left as they are |
| My Recipes (web) | Matches, two deliberate differences | Content runs wider than the header: browsing grids are capped at 1720 on purpose (#326), so a large window shows more columns. Cards show time (when the recipe has one) and difficulty but no author: the list endpoint carries no author, and fetching one per card was rejected as N+1 | Keep; author on cards needs a backend field first |
| Recipe detail (web) | **Fixed** (scrollbar) | The scrollbar was drawn mid-page at the content cap; the scroller now spans the window. The back link already says "Tariflere dön" when coming from Recipes and "Geri" otherwise. Header actions: compared only on our own recipes (the signed-in account owns the house recipes); the non-owner set (Kopyala / Plana ekle / Kaydet, outlined) still to compare | Done; non-owner check open |
| Chefs (web) | Matches | Only data differs | — |
| Diary (web) | **Fixed** | The Plan / Kayıt switch now sits beside the title, "Günlük hedefler" at the far end | Done |
| Web header | Owner decision | Prototype shows "Keşfet" (replays onboarding) and the search box to signed-in users on every page; the app shows Keşfet to guests on Recipes only and search on the Recipes list only — both deliberate earlier choices | Keep the app's rules (owner, 2026-11-17) |
| Create recipe (web) | **Fixed** (#698) | The hero icon (crossed fork and knife) read as an "X"; now the prototype's chef hat | Done |
| Shopping list (web) | **Fixed** (#698) | The title bar sat at the window's left edge; on a wide window it now lines up with the list | Done |
| Activity / notifications (web) | **Fixed** (#698, #699) | Mid-page scrollbar hidden; rows are now separate outlined cards, unread ones in the primary colour | Done |
| Your chef (web) | Matches | Preview, tabs, item grid with badges and "Tamam" as drawn | — |
| Profile (phone) | **Fixed** | The prototype's "Recipely Premium" row under Edit profile was missing; added for users without Premium | Done |
| Diary (phone) | Matches | — | — |
| Search, onboarding, other phone screens | Not yet compared | | |

Side finding (not design): opening two app tabs at the same instant sent the second one to the login page once while the first stayed signed in, which suggests a refresh-token race between tabs. Worth a separate look.
