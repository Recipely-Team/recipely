import { ValueConstants } from '@core/constants';

/** Share of the card's width a sideways drag must cover to dismiss. */
const WIDTH_SHARE = 1 / 3;
/** px/ms of a flick that dismisses whatever the distance. */
const FLICK_VELOCITY = 0.8;

interface SwipeRelease {
  dx: number;
  dy: number;
  vx: number;
  vy: number;
}

/** Whether a released drag dismisses the banner: up, or sideways a third of the width, or a flick. */
export const bannerSwipeDismisses = (gesture: SwipeRelease, width: number): boolean => {
  const isUp = gesture.dy < ValueConstants.zero && (-gesture.dy > width * WIDTH_SHARE || -gesture.vy > FLICK_VELOCITY);
  const isSideways = Math.abs(gesture.dx) > width * WIDTH_SHARE || Math.abs(gesture.vx) > FLICK_VELOCITY;
  return isUp || isSideways;
};
