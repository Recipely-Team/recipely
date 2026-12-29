// Not compiled: PanResponder.create stores callbacks that read a ref on release, which the compiler reads as a render-time access.
'use no memo';
import { useState } from 'react';
import { Animated, PanResponder, type PanResponderInstance } from 'react-native';
import { ValueConstants } from '@core/constants';
import { useLatestRef } from '@presentation/base/hooks/lifecycle/use-latest-ref';
import { bannerSwipeDismisses } from '@presentation/base/widgets/notifications/model/banner-swipe-decision';

/** Finger travel below which a touch is a tap, not a drag. */
const DRAG_SLOP = 6;

interface BannerSwipe {
  panHandlers: PanResponderInstance['panHandlers'];
  dragStyle: { transform: ({ translateX: Animated.Value } | { translateY: Animated.Value })[] };
  /** True from the first finger move until release; pauses the timer. */
  isDragging: boolean;
}

/**
 * Swipe-to-dismiss for a banner card: up or sideways, a third of the width or a flick.
 *
 * @remarks
 * A released short drag springs back; one past the threshold calls `onDismiss`, and the card then
 * runs its own exit. The press itself is left to the card's `Pressable`, so a tap still opens it.
 */
export const useBannerSwipe = (width: number, onDismiss: () => void): BannerSwipe => {
  const [x] = useState(() => new Animated.Value(ValueConstants.zero));
  const [y] = useState(() => new Animated.Value(ValueConstants.zero));
  const [isDragging, setIsDragging] = useState(false);
  const latest = useLatestRef({ width, onDismiss });

  const [responder] = useState(() => {
    const settle = (): void => {
      setIsDragging(false);
      Animated.parallel([
        Animated.spring(x, { toValue: ValueConstants.zero, useNativeDriver: true }),
        Animated.spring(y, { toValue: ValueConstants.zero, useNativeDriver: true }),
      ]).start();
    };
    return PanResponder.create({
      onMoveShouldSetPanResponder: (_e, g) => Math.abs(g.dx) > DRAG_SLOP || Math.abs(g.dy) > DRAG_SLOP,
      onPanResponderGrant: () => setIsDragging(true),
      onPanResponderMove: (_e, g) => {
        x.setValue(g.dx);
        y.setValue(Math.min(ValueConstants.zero, g.dy));
      },
      onPanResponderRelease: (_e, g) => {
        if (bannerSwipeDismisses(g, latest.current.width)) {
          setIsDragging(false);
          latest.current.onDismiss();
          return;
        }
        settle();
      },
      onPanResponderTerminate: settle,
    });
  });

  return { panHandlers: responder.panHandlers, dragStyle: { transform: [{ translateX: x }, { translateY: y }] }, isDragging };
};
