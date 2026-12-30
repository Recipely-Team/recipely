import { useEffect } from 'react';
import { KeyboardKey } from '@presentation/base/constants';
import { isWeb } from '@infrastructure/constants/platform';
import { Numbers } from '@shared-kernel/core';

/**
 * ← and → step the recipe's photo viewer while it has keyboard focus.
 *
 * Web only: the listener sits on `document`, and it is attached only while the
 * frame is focused, so the arrow keys keep scrolling the page everywhere else.
 */
export const usePhotoArrowKeys = (isEnabled: boolean, onStep: (delta: number) => void): void => {
  useEffect(() => {
    if (!isEnabled || !isWeb()) return;
    const onKeyDown = (event: KeyboardEvent): void => {
      if (event.key === KeyboardKey.arrowLeft) {
        event.preventDefault();
        onStep(-Numbers.one);
      } else if (event.key === KeyboardKey.arrowRight) {
        event.preventDefault();
        onStep(Numbers.one);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [isEnabled, onStep]);
};
