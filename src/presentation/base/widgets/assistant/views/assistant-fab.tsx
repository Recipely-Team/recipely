import { useEffect, useState } from 'react';
import { Animated, Easing, StyleSheet } from 'react-native';
import { Pressable } from '@presentation/base/widgets/buttons/pressable';
import { LinearGradient } from 'expo-linear-gradient';
import { AssistantMascot } from '@presentation/base/widgets/assistant/parts/assistant-mascot';
import { AssistantStatus, type AssistantStatusType } from '@application/assistant/session/assistant-status';
import { assistantGradient } from '@presentation/base/widgets/assistant/assistant-gradient';
import { assistantMetrics } from '@presentation/base/widgets/assistant/assistant-metrics';
import { useReduceMotion } from '@presentation/base/hooks/accessibility/use-reduce-motion';
import { useTheme } from '@presentation/base/theme/context/use-theme';
import { borderWidths, opacities, radii } from '@presentation/base/theme';
import { shadows } from '@presentation/base/theme/tokens/effects/shadows';
import { ValueConstants } from '@core/constants';
import { useTranslations } from '@presentation/i18n';

export interface AssistantFabProps {
  status: AssistantStatusType;
  onOpen: () => void;
}

/**
 * The assistant at rest: a chef waiting to be asked.
 *
 * @remarks
 * - **A mascot, not an icon.** This control has to be recognisable from across
 *   a kitchen by someone whose hands are covered in flour; a face carries
 *   further than a glyph, and it is the same face that then appears in the
 *   panel, so the user knows they reached the same thing.
 * - **The ring only pulses while idle**, because that is the whole message: it
 *   is available. Once a session is live the FAB is gone — the mini bar has the
 *   floor — so a ring that kept beating would be advertising nothing.
 * - **Then it rests, in every state.** Each status gets the chef moving for
 *   `ringPulses` ring lengths (and the ring, when idle), then both hold still
 *   until the status changes. The button sits on every screen, and an endless
 *   loop there — a ring over a shadow plus a chef of ~16 animated parts — cost a
 *   third of a slow phone's core all day; the "sorry" chef left after a refused
 *   microphone did the same (docs/regressions.md).
 */
export const AssistantFab = ({ status, onOpen }: AssistantFabProps): React.JSX.Element => {
  const t = useTranslations();
  const { colors } = useTheme();
  const shouldReduceMotion = useReduceMotion();
  const [ring] = useState(() => new Animated.Value(ValueConstants.zero));
  // The status the button has settled in; a new status moves again until it settles too.
  const [restedStatus, setRestedStatus] = useState<AssistantStatusType | null>(null);
  const isResting = restedStatus === status;
  const isIdle = status === AssistantStatus.Idle;

  useEffect(() => {
    const rest = setTimeout(() => setRestedStatus(status), assistantMetrics.ringDurationMs * assistantMetrics.ringPulses);
    return () => clearTimeout(rest);
  }, [status]);

  useEffect(() => {
    if (shouldReduceMotion || !isIdle) {
      ring.setValue(ValueConstants.zero);
      return;
    }
    const loop = Animated.loop(
      Animated.timing(ring, {
        toValue: ValueConstants.one,
        duration: assistantMetrics.ringDurationMs,
        easing: Easing.out(Easing.ease),
        useNativeDriver: true,
      }),
      { iterations: assistantMetrics.ringPulses },
    );
    loop.start();
    return () => loop.stop();
  }, [ring, isIdle, shouldReduceMotion]);

  return (
    <Pressable
      onPress={onOpen}
      accessibilityRole="button"
      accessibilityLabel={t.assistant.open}
      style={styles.wrapper}
    >
      <Animated.View
        pointerEvents="none"
        style={[
          styles.ring,
          {
            borderColor: colors.primary,
            opacity: ring.interpolate({
              inputRange: [ValueConstants.zero, ValueConstants.one],
              outputRange: [opacities.scrimStrong, ValueConstants.zero],
            }),
            transform: [
              {
                scale: ring.interpolate({
                  inputRange: [ValueConstants.zero, ValueConstants.one],
                  outputRange: [ValueConstants.one, assistantMetrics.ringScale],
                }),
              },
            ],
          },
        ]}
      />
      <LinearGradient
        colors={[colors.primaryGradientStart, colors.primaryGradientEnd]}
        start={assistantGradient.start}
        end={assistantGradient.end}
        style={[styles.fab, shadows.lg]}
      >
        <AssistantMascot size={assistantMetrics.fabMascot} status={status} isAnimated={!isResting} />
      </LinearGradient>
    </Pressable>
  );
};

// Named because a bare pair of coordinate objects inline is exactly the magic
// value rule 5 is about; the diagonal is what gives the button its lit edge.

const styles = StyleSheet.create({
  wrapper: { alignItems: 'center', justifyContent: 'center' },
  // Pinned sizes are right here: both are circles, not boxes with text in them.
  fab: {
    width: assistantMetrics.fab,
    height: assistantMetrics.fab,
    borderRadius: radii.round,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ring: {
    position: 'absolute',
    width: assistantMetrics.fab,
    height: assistantMetrics.fab,
    borderRadius: radii.round,
    borderWidth: borderWidths.medium,
  },
});
