import { useEffect, useState } from 'react';
import { G } from 'react-native-svg';
import { CharConstants, ValueConstants } from '@core/constants';
import { sampleTrack } from '@presentation/base/widgets/chef/motion/sample-track-animation';
import { toMatrix } from '@presentation/base/widgets/chef/motion/matrix-animation';
import type { ChefMotionGroupProps } from '@presentation/base/widgets/chef/render/chef-motion-group-props';

const ORIGIN_ZERO = [ValueConstants.zero, ValueConstants.zero] as const;

/** Milliseconds since this group started its loop, ticking once per browser frame while there is a track. */
const useFrameTime = (isRunning: boolean): number => {
  const [now, setNow] = useState<number>(ValueConstants.zero);
  useEffect(() => {
    if (!isRunning) return undefined;
    let frame = ValueConstants.zero;
    let start: number | null = null;
    const tick = (time: number): void => {
      if (start === null) start = time;
      setNow(time - start);
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [isRunning]);
  return now;
};

/**
 * A group of the chef that follows one animation track (web).
 *
 * @remarks
 * - **A plain SVG `transform` attribute**, updated each browser frame. Reanimated's
 *   animated props on an SVG group end up in the DOM style on the web, which
 *   throws ("Failed to set an indexed property on CSSStyleDeclaration") and took
 *   the whole page down.
 * - **Only this group re-renders** per frame: its children are the same elements
 *   every time, so React skips them.
 */
export const ChefMotionGroup = ({ track, rest, origin, children }: ChefMotionGroupProps): React.JSX.Element => {
  const now = useFrameTime(track !== undefined);
  const { zero, one } = ValueConstants;
  const resting = { rotate: rest?.rotate ?? zero, tx: rest?.tx ?? zero, ty: rest?.ty ?? zero, sx: rest?.sx ?? one, sy: rest?.sy ?? one, opacity: rest?.opacity ?? one };
  const v = track === undefined ? resting : sampleTrack(track, resting, now);
  const matrix = toMatrix(origin ?? ORIGIN_ZERO, v.rotate, v.tx, v.ty, v.sx, v.sy);
  return (
    <G transform={`matrix(${matrix.join(CharConstants.space)})`} opacity={v.opacity}>
      {children}
    </G>
  );
};
