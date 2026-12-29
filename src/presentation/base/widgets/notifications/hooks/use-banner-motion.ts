import { useEffect, useRef, useState } from 'react';
import { Animated, Easing } from 'react-native';
import { ValueConstants } from '@core/constants';
import { avatarSizes, durations, layoutSizes, spacing } from '@presentation/base/theme';
import { easings } from '@presentation/base/theme/tokens/effects/easings';
import { AnimationConstants } from '@presentation/base/constants';
import { BannerPlacement } from '@presentation/base/widgets/notifications/model/banner-placement';

/** The old push banner's curve: fast out of the gate, a long soft landing. */
const ENTER_EASING = Easing.bezier(...easings.bannerEnter);
/** Before the card is measured: the least a card can be. */
const MIN_CARD_HEIGHT = avatarSizes.md + spacing.md * ValueConstants.two;

interface BannerMotion {
  /** Opacity and slide for the card; spread into the card's animated style. */
  style: { opacity: Animated.Value; transform: Animated.WithAnimatedValue<{ translateX: number } | { translateY: number }>[] };
  onMeasured: (height: number) => void;
  /** Slides (or fades) out, then calls `done`; asking again while leaving does nothing. */
  exit: (done: () => void) => void;
}

/**
 * The banner's own motion: in from the top (phone) or the right edge (wide), out the way it came.
 *
 * @remarks
 * - **Transform and opacity only, native driver.** Reduce motion drops the slide: opacity alone,
 *   `durations.imageFade`, in and out.
 */
export const useBannerMotion = (placement: BannerPlacement, shouldReduceMotion: boolean, insetTop: number): BannerMotion => {
  const [slide] = useState(() => new Animated.Value(ValueConstants.zero));
  const [fade] = useState(() => new Animated.Value(ValueConstants.zero));
  const [height, setHeight] = useState(MIN_CARD_HEIGHT);
  const hasLeft = useRef(false);

  useEffect(() => {
    const fadeIn = Animated.timing(fade, {
      toValue: AnimationConstants.progressMax,
      duration: shouldReduceMotion ? durations.imageFade : durations.bannerEnterFade,
      useNativeDriver: true,
    });
    if (shouldReduceMotion) {
      slide.setValue(AnimationConstants.progressMax);
      fadeIn.start();
      return () => fadeIn.stop();
    }
    const slideIn = Animated.timing(slide, {
      toValue: AnimationConstants.progressMax,
      duration: durations.bannerEnter,
      easing: ENTER_EASING,
      useNativeDriver: true,
    });
    const run = Animated.parallel([slideIn, fadeIn]);
    run.start();
    return () => run.stop();
  }, [slide, fade, shouldReduceMotion]);

  const offscreen = placement === BannerPlacement.Phone ? -(height + insetTop) : layoutSizes.maxContentMd + spacing.xl;
  const travel = slide.interpolate({
    inputRange: [...AnimationConstants.progressRange],
    outputRange: [offscreen, ValueConstants.zero],
  });

  return {
    style: {
      opacity: fade,
      transform: [placement === BannerPlacement.Phone ? { translateY: travel } : { translateX: travel }],
    },
    onMeasured: setHeight,
    exit: (done) => {
      // A tap or close while the timer is pending would otherwise start a second exit and call `done` twice.
      if (hasLeft.current) return;
      hasLeft.current = true;
      const duration = shouldReduceMotion ? durations.imageFade : durations.bannerExit;
      const outs = [Animated.timing(fade, { toValue: ValueConstants.zero, duration, useNativeDriver: true })];
      if (!shouldReduceMotion) {
        outs.push(Animated.timing(slide, { toValue: ValueConstants.zero, duration, easing: Easing.in(Easing.cubic), useNativeDriver: true }));
      }
      Animated.parallel(outs).start(() => done());
    },
  };
};
