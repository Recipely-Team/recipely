import { useEffect } from 'react';
import { useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';
import { ValueConstants } from '@core/constants';
import { useStores } from '@presentation/bootstrap/use-stores';
import { assistantMetrics } from '@presentation/base/widgets/assistant/assistant-metrics';

/**
 * The assistant's live voice level as a UI-thread value, for the chef's lip-sync.
 *
 * @remarks
 * - **No render per audio tick.** The level is published up to every 80 ms; it
 *   is fed straight from the store into a shared value, so nothing in React
 *   re-renders while the assistant talks (`assistant-level-renders.test`).
 * - **Eased between readings** over the publish interval, so the mouth moves
 *   smoothly instead of jumping 12 times a second.
 * - **Only while `isListening`**: a chef that is not speaking holds no
 *   subscription, and its mouth rests closed.
 */
export const useAssistantVoiceLevel = (isListening: boolean): SharedValue<number> => {
  const { assistantSessionStore } = useStores();
  const voice = useSharedValue(ValueConstants.zero);
  useEffect(() => {
    if (!isListening) {
      voice.set(ValueConstants.zero);
      return undefined;
    }
    voice.set(withTiming(assistantSessionStore.getState().level, { duration: assistantMetrics.levelSettleMs }));
    return assistantSessionStore.subscribe((state, previous) => {
      if (state.level !== previous.level) voice.set(withTiming(state.level, { duration: assistantMetrics.levelSettleMs }));
    });
  }, [assistantSessionStore, isListening, voice]);
  return voice;
};
