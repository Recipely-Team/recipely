import { FeatureAvailability } from '@application/config/feature-availability';

/**
 * The one place that turns unfinished features on or off.
 *
 * @remarks
 * - **Off means invisible.** A flagged feature's entry points read its flag
 *   (through the store that feeds them) and render nothing.
 * - **`DevOnly`** is resolved against the build variant in DI wiring
 *   (`infrastructure/di/register.ts`), so dev builds test it and production never shows it.
 * - **The admin panel can override any flag** (Feature Flag table, `GET /flags`):
 *   `On`/`Off` there wins for every client; `Default` leaves the value below in
 *   charge. Read through `FeatureFlagResolver`, never this object directly.
 * - `instagramAutomations`: Connect with Instagram + comment-to-DM. Dev only until
 *   Meta grants Advanced Access (needs a verified business; docs/instagram-app-review.md).
 * - `mealPlanner`: the Diary tab's Plan mode and "Add to plan". On since `/me/meal-plan`
 *   (backend #392) reached production.
 * - `fridgeToRecipe`: Cook from my fridge (photo → ingredients → ideas → AI recipe). On since
 *   `/fridge/*` (backend #393) reached production.
 * - `appAttestation`: Play Integrity / App Attest proofs on the costly routes
 *   (`ATTESTED_ROUTES`). DevOnly since the dev server verifies them in
 *   `monitor` (2026-10-25); production follows through the admin panel once its
 *   server is in `monitor` too (docs/security.md §Attestation).
 * - `games`: the Games hub (Profile → Games) that opens the chef's web games in a WebView.
 *   On since the owner chose to release it (2026-11-19); the admin panel can still turn it off.
 * - `cookedPhotos`: "I cooked this" photos on a recipe and at the end of cook mode. On since
 *   1.16.0; the admin panel can still turn it off. Needs the backend's cooked photos in production.
 */
export const FeatureFlags = {
  instagramAutomations: FeatureAvailability.DevOnly,
  mealPlanner: FeatureAvailability.On,
  fridgeToRecipe: FeatureAvailability.On,
  appAttestation: FeatureAvailability.DevOnly,
  games: FeatureAvailability.On,
  cookedPhotos: FeatureAvailability.On,
} as const;
