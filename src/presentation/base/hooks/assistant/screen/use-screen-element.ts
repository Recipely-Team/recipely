import { useContext, useEffect, useEffectEvent, useState } from 'react';
import { NavigationContext } from 'expo-router/react-navigation';
import { ValueConstants } from '@core/constants';
import type { ScreenElementKind } from '@domain/assistant/screen/screen-element-kind';
import { ScreenElementsContext } from '@presentation/base/hooks/assistant/screen/screen-elements-context';

interface ScreenElementView {
  readonly label: string;
  readonly isEnabled?: boolean;
  readonly press?: () => void;
}

/** Render order across the app — React renders parents first, top to bottom, which is reading order. */
let rendered = ValueConstants.zero;
const nextRenderOrder = (): number => (rendered += ValueConstants.one);

/**
 * Puts the calling text or control on the assistant's view of the screen.
 *
 * @remarks
 * - **Registered once per mount**; the label, enabled state and handler are read
 *   when the assistant looks, through an Effect Event, so a re-render costs nothing.
 * - **Visible means its screen is focused.** The screen's navigation object is
 *   asked at read time; an element outside every screen (a root sheet, a dialog,
 *   the tab bar) is always on screen.
 * - **No subscription per element**: one context read, one effect.
 * - **Read in render order.** React renders parents first, top to bottom, but runs
 *   effects child-first, which read a label's nested words before the label.
 */
export const useScreenElement = (kind: ScreenElementKind, view: () => ScreenElementView): void => {
  const [order] = useState(nextRenderOrder);
  const registry = useContext(ScreenElementsContext);
  const navigation = useContext(NavigationContext);
  const current = useEffectEvent(view);

  useEffect(() => {
    if (registry === null) return;
    return registry.register({
      kind,
      order,
      label: () => current().label,
      isVisible: () => navigation?.isFocused() ?? true,
      isEnabled: () => current().isEnabled ?? true,
      press: () => current().press?.(),
    });
  }, [registry, navigation, kind, order]);
};
