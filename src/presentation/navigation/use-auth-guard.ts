import { useEffect } from 'react';
import { useStore } from 'zustand';
import { StoreStatus } from '@application/store/store-status';
import { type Href, useGlobalSearchParams, usePathname, useRouter } from 'expo-router';
import { useStores } from '@presentation/bootstrap/use-stores';
import { RoutePaths } from '@presentation/base/constants';
import { isString } from '@core/guards/type-guards';
import { ValueConstants } from '@core/constants';

/**
 * Routes reachable without an authenticated session. Every other path is gated
 * by {@link useAuthGuard}; auth screens, the index splash, and the browsable
 * recipe list live here. Exact matches only — dynamic public routes (e.g.
 * recipe detail) are matched separately by {@link RECIPE_DETAIL_PATH}.
 *
 * `/recipes` (the list) is public so guests can browse without an account: the
 * backend serves the read-only list, trending, taxonomy, and comment-listing
 * endpoints with optional auth. Account-bound actions on the list/detail
 * screens (favorite, like, comment, create, AI generate) still route the guest
 * to login on tap; only the gated sub-routes — my-recipes, profile, create,
 * settings, notifications, and the AI generator — remain guarded.
 *
 * The Games hub and its player are public too: a guest plays with the device's
 * guest id, and signing in later keeps the progress.
 */
const PUBLIC_PATHS = new Set<string>([
  RoutePaths.root,
  RoutePaths.onboarding,
  RoutePaths.login,
  RoutePaths.register,
  RoutePaths.verifyCode,
  RoutePaths.forgotPassword,
  RoutePaths.resetPassword,
  RoutePaths.recipes,
  RoutePaths.creators,
  RoutePaths.games,
  RoutePaths.gamePlayPath,
  // Kept on the device, so it needs no account.
  RoutePaths.diet,
]);

/**
 * The single-recipe detail route (`/recipes/:recipeId`) is public — the
 * backend serves `GET /recipes/:id` without auth so guests can view a shared
 * recipe. Matches only exactly one path segment after `/recipes` — the list
 * (`/recipes`, no trailing segment) is public via {@link PUBLIC_PATHS}, while
 * every other `/recipes/*` sub-route stays gated.
 */
const RECIPE_DETAIL_PATH = RoutePaths.recipeDetailPattern;

/**
 * A creator's page (`/creators/:userId`) is public too — `GET /users/:id` and
 * its recipes answer guests; following is gated on the page itself.
 */
const CREATOR_PROFILE_PATH = /^\/creators\/[^/]+$/;

/** Cook mode reads the same public recipe as its detail page, so a guest may cook too. */
const RECIPE_COOK_PATH = RoutePaths.recipeCookPattern;

const isPublicPath = (pathname: string): boolean =>
  PUBLIC_PATHS.has(pathname) ||
  RECIPE_DETAIL_PATH.test(pathname) ||
  RECIPE_COOK_PATH.test(pathname) ||
  CREATOR_PROFILE_PATH.test(pathname);

/**
 * Rebuilds the path the user was actually on, query string included.
 *
 * `usePathname()` drops the query, and the redirect was built from it alone —
 * so sharing an Instagram link to a signed-out app bounced to
 * `/login?redirect=%2Fcreate-recipe` and the shared URL was simply gone. The
 * user signed in and landed on an empty create screen with nothing to explain
 * where their link went. Anything routed to a gated path with parameters had
 * the same hole; this closes it for all of them.
 */
const withParams = (pathname: string, params: Record<string, unknown>): string => {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (isString(value) && value.length > ValueConstants.zero) search.append(key, value);
  }
  const query = search.toString();
  return query.length > ValueConstants.zero ? `${pathname}?${query}` : pathname;
};

/**
 * Redirects to `/login` whenever the session resolves as unauthenticated on a
 * route that requires auth — covers both "never logged in" and "signed out".
 * No-ops while the session is still hydrating (`idle`/`loading`) so a valid
 * session is never bounced on a hard reload / deep link.
 *
 * Public routes are exempt: the exact-match set in {@link PUBLIC_PATHS} plus
 * the recipe-detail dynamic route matched by {@link RECIPE_DETAIL_PATH} (the
 * only `/recipes/*` path that's public — the list, trending, and every
 * mutation endpoint still require auth server-side).
 *
 * When bouncing from a gated path worth returning to (i.e. not `/` and not
 * `/login`), a `redirect` query param is appended so that the login screen
 * can send the user straight back after a successful sign-in, e.g.
 * `/login?redirect=%2Frecipes%2F123`.
 */
export const useAuthGuard = (): void => {
  const { authStore } = useStores();
  const status = useStore(authStore, (s) => s.state.status);
  const pathname = usePathname();
  const params = useGlobalSearchParams();
  const router = useRouter();

  useEffect(() => {
    if (status !== StoreStatus.Unauthenticated) return;
    if (isPublicPath(pathname)) return;
    // Non-public here, so always worth keeping as the post-login redirect.
    router.replace(RoutePaths.loginWithRedirect(withParams(pathname, params)) as Href);
  }, [status, pathname, params, router]);
};
