import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import { useStore } from 'zustand';
import { AppStateStatusValue } from '@infrastructure/constants/app-state-status';
import { cookingCardSubject } from '@application/recipes/cooking/cooking-card-subject';
import { cookingSessionStore } from '@application/recipes/cooking/cooking-session-store';
import { alarmStore } from '@application/timers/alarm-store';
import { timerStore } from '@application/timers/timer-store';
import { useTheme } from '@presentation/base/theme/context/use-theme';
import { getThemeDefinition } from '@presentation/base/theme/colors/palette/themes';
import { resolveCookingCard } from '@presentation/bootstrap/resolve-cooking-card';
import { cookingCardLink } from '@presentation/navigation/cooking-card-link';
import { useTranslations } from '@presentation/i18n';

const readIsActive = (): boolean => AppState.currentState === AppStateStatusValue.active;

/**
 * Keeps the lock-screen card saying what the app knows: the step in cooking mode, and the timer.
 *
 * @remarks
 * - **A step taken on the card** moves the cooking session, and cooking mode follows it.
 * - **Hands off until the app has been opened** (`hasOpened`). A step on the card can start the app in the
 *   background, with no cooking mode open: touching the card then would take the steps from under the
 *   cook's finger. Once opened, a card with nothing behind it is a leftover and goes.
 * - **Timers are read first** (`hydrated`), so a restart does not clear a running timer's card.
 */
export const useCookingCardSync = (): void => {
  const t = useTranslations();
  const { themeId } = useTheme();
  const [card] = useState(resolveCookingCard);
  const session = useStore(cookingSessionStore, (s) => s.session);
  const timers = useStore(timerStore, (s) => s.timers);
  const hasTimers = useStore(timerStore, (s) => s.hydrated);
  const alarms = useStore(alarmStore, (s) => s.alarms);
  const [hasOpened, setHasOpened] = useState(readIsActive);

  useEffect(() => {
    if (hasOpened) return;
    const subscription = AppState.addEventListener('change', () => setHasOpened(readIsActive()));
    return () => subscription.remove();
  }, [hasOpened]);

  useEffect(() => card.onStep((step) => cookingSessionStore.getState().moveTo(step.recipeId, step.stepIndex)), [card]);

  useEffect(() => {
    if (!hasTimers || !hasOpened) return;
    const subject = cookingCardSubject(session, timers, new Set(alarms.map((alarm) => alarm.timerId)));
    if (subject === null) {
      card.hide();
      return;
    }
    const { light, dark } = getThemeDefinition(themeId);
    card.show({
      ...subject,
      link: cookingCardLink(subject.recipeId),
      words: {
        step: t.cookMode.stepOf,
        next: t.cookMode.next,
        previous: t.cookMode.previous,
        paused: t.timer.paused,
        timeUp: t.alarm.title,
        channel: t.cookMode.stepsChannel,
      },
      accent: { light: light.primary, onLight: light.primaryText, dark: dark.primary, onDark: dark.primaryText },
    });
  }, [card, session, timers, hasTimers, alarms, hasOpened, themeId, t]);
};
