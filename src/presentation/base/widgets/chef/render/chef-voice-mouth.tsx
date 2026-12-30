import { G } from 'react-native-svg';
import Animated, { useAnimatedProps } from 'react-native-reanimated';
import { Numbers } from '@shared-kernel/core';
import { toMatrix } from '@presentation/base/widgets/chef/motion/matrix-animation';
import { voiceMouth } from '@presentation/base/widgets/chef/motion/voice-mouth-animation';
import type { ChefVoiceMouthProps } from '@presentation/base/widgets/chef/render/chef-voice-mouth-props';

const AnimatedG = Animated.createAnimatedComponent(G);
const ORIGIN_ZERO = [Numbers.zero, Numbers.zero] as const;

/**
 * The speaking chef's mouth, opened by the live voice level on the UI thread —
 * no React render per audio tick. The web twin (`.web.tsx`) keeps the talk loop:
 * Reanimated's animated SVG props are native only (check:structure rule BE).
 */
export const ChefVoiceMouth = ({ voice, origin, children }: ChefVoiceMouthProps): React.JSX.Element => {
  const pivot = origin ?? ORIGIN_ZERO;
  const animatedProps = useAnimatedProps(() => {
    const mouth = voiceMouth(voice.get());
    return { matrix: toMatrix(pivot, Numbers.zero, Numbers.zero, Numbers.zero, mouth.sx, mouth.sy), opacity: Numbers.one };
  });
  return <AnimatedG animatedProps={animatedProps}>{children}</AnimatedG>;
};
