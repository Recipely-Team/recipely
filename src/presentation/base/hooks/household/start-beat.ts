import { AppState, type AppStateStatus } from 'react-native';
import { AppStateStatusValue } from '@infrastructure/constants/app-state-status';

/** Quick enough to shop beside each other; one beat is one small request, and only a change costs more. */
const BEAT_MS = 5_000;

/** Runs `beat` now, every few seconds while the app is in front, and at once when it comes back. Returns the way to stop it. */
export const startBeat = (beat: () => void): (() => void) => {
  const beatInFront = (): void => {
    if (AppState.currentState === AppStateStatusValue.active) beat();
  };
  beatInFront();
  const interval = setInterval(beatInFront, BEAT_MS);
  const subscription = AppState.addEventListener('change', (next: AppStateStatus) => {
    if (next === AppStateStatusValue.active) beat();
  });
  return () => {
    clearInterval(interval);
    subscription.remove();
  };
};
