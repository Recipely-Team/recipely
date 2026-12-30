import { Easing, type SharedValue, useAnimatedScrollHandler, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { hiddenHeaderOffset } from '@presentation/app/recipes/model/hidden-header-offset';
import { durations, layoutSizes, spacing } from '@presentation/base/theme';
import { Numbers } from '@shared-kernel/core';

/** Snap/timing config for the mobile collapsing header band (Material small-top-app-bar feel). */
const HEADER_TIMING = { duration: durations.headerCollapse, easing: Easing.out(Easing.cubic) } as const;
/** Cumulative upward scroll (px) before the band is revealed again. */
const REVEAL_THRESHOLD = spacing.sm;

/**
 * The phone feed's collapsing header: hides on scroll down, returns on scroll up.
 *
 * @remarks
 * - **Runs on the UI thread.** The handler is a Reanimated worklet and the
 *   header reads only shared values, so scrolling never waits for JavaScript.
 * - **Settles to an edge** when a fling or drag ends, never half-shown.
 * - **Still with reduced motion**: the band stays put; only the scroll
 *   position is tracked, for the assistant and the filter button.
 */
export const useFeedHeaderScroll = (
  shouldReduceMotion: boolean,
): { scrollY: SharedValue<number>; headerTranslateY: SharedValue<number>; scrollHandler: ReturnType<typeof useAnimatedScrollHandler> } => {
  const scrollY = useSharedValue(Numbers.zero);
  const headerTranslateY = useSharedValue(Numbers.zero);
  const lastScrollY = useSharedValue(Numbers.zero);
  const headerHidden = useSharedValue(Numbers.zero);
  const hiddenHeaderY = hiddenHeaderOffset(useSafeAreaInsets().top);

  const scrollHandler = useAnimatedScrollHandler({
    onScroll: (event) => {
      const y = event.contentOffset.y;
      scrollY.set(y);
      if (shouldReduceMotion) return;
      const delta = y - lastScrollY.get();
      if (y <= layoutSizes.homeHeaderMax) {
        if (headerHidden.get() !== Numbers.zero) {
          headerHidden.set(Numbers.zero);
          headerTranslateY.set(withTiming(Numbers.zero, HEADER_TIMING));
        }
      } else if (delta > Numbers.zero && headerHidden.get() !== Numbers.one) {
        headerHidden.set(Numbers.one);
        headerTranslateY.set(withTiming(hiddenHeaderY, HEADER_TIMING));
      } else if (delta < -REVEAL_THRESHOLD && headerHidden.get() !== Numbers.zero) {
        headerHidden.set(Numbers.zero);
        headerTranslateY.set(withTiming(Numbers.zero, HEADER_TIMING));
      }
      lastScrollY.set(y);
    },
    onMomentumEnd: () => {
      if (shouldReduceMotion) return;
      const shouldHide = headerTranslateY.get() < hiddenHeaderY / Numbers.two;
      headerHidden.set(shouldHide ? Numbers.one : Numbers.zero);
      headerTranslateY.set(withTiming(shouldHide ? hiddenHeaderY : Numbers.zero, HEADER_TIMING));
    },
    onEndDrag: () => {
      if (shouldReduceMotion) return;
      const shouldHide = headerTranslateY.get() < hiddenHeaderY / Numbers.two;
      headerHidden.set(shouldHide ? Numbers.one : Numbers.zero);
      headerTranslateY.set(withTiming(shouldHide ? hiddenHeaderY : Numbers.zero, HEADER_TIMING));
    },
  });

  return { scrollY, headerTranslateY, scrollHandler };
};
