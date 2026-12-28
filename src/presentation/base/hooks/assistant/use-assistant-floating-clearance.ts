import { usePathname } from 'expo-router';
import { RoutePaths } from '@presentation/base/constants';
import { useLayout } from '@presentation/base/responsive/use-layout';
import { controlSizes, spacing } from '@presentation/base/theme';
import { ValueConstants } from '@core/constants';

/**
 * Routes that already put a floating control in the bottom-right corner.
 *
 * Only the feed does, today. Asked by path for the same reason `useTabBarState`
 * is: the assistant is mounted once for the whole app and cannot be told by a
 * screen it does not know about.
 */
// Screens whose bottom-right corner already holds a control (the feed's filter
// button, the automation editor's Next button) — the assistant floats above it.
const OCCUPIED_CORNERS: readonly string[] = [RoutePaths.recipes, RoutePaths.automationEdit];

/**
 * How far the assistant must sit above the bottom edge to clear the screen's
 * own floating control.
 *
 * The feed's filter button and the assistant both docked to the same corner at
 * the same height, so the chef landed squarely on top of it — covering the one
 * control that screen exists to offer.
 *
 * The first clearance cleared it and no more: `spacing.md` between two round
 * controls that each carry a shadow reads as one joined blob rather than two
 * buttons ("asistan ile filtre birleşik"). `spacing.lg` is the smallest gap
 * that separates them visually. The filter's own box is a `minHeight`, so it
 * can grow past `fabExtended` with a larger font setting — which is the other
 * reason the gap wants slack rather than exactness.
 */
export const useAssistantFloatingClearance = (): number => {
  const pathname = usePathname();
  const { isExpanded } = useLayout();
  // Cook mode's Previous / Next bar spans a phone's whole bottom edge; on a wider screen it is a centred column.
  if (!isExpanded && RoutePaths.recipeCookPattern.test(pathname)) return controlSizes.fab + spacing.md;
  // Exact match: /recipes/42 has no filter button.
  const isOccupied = OCCUPIED_CORNERS.includes(pathname);
  return isOccupied ? controlSizes.fabExtended + spacing.lg : ValueConstants.zero;
};
