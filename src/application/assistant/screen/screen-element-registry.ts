import { ScreenElementKind as LibraryKind, ScreenRegistry } from '@live-assistant/core';
import { CharConstants, ValueConstants } from '@core/constants';
import { ScreenElementKind } from '@domain/assistant/screen/screen-element-kind';
import { matchScreenLabel } from '@domain/assistant/screen/match-screen-label';
import { normalizeScreenLabel } from '@domain/assistant/screen/normalize-screen-label';
import { ScreenPressOutcome } from '@application/assistant/screen/screen-press-outcome';
import type { ScreenElement } from '@application/assistant/screen/screen-element';
import type { ScreenSnapshot } from '@application/assistant/screen/screen-snapshot';

const MAX_READ_CHARS = 4000;
const CONTROLS = [LibraryKind.Button];

/**
 * Every text and control the UI has on screen, so the assistant sees and can
 * press what the user sees — without each screen describing itself.
 *
 * @remarks
 * - **The UI registers itself.** `ThemedText` and the app's `Pressable` add an
 *   element on mount and remove it on unmount; a new screen, sheet or dialog is
 *   covered the day it is written.
 * - **Kept by `@live-assistant/core`'s `ScreenRegistry`**, which owns reading
 *   order, visibility, disabled controls and getters that throw. This adapter
 *   adds Recipely's own answers: the snapshot the assistant prompt is built
 *   from, and a press that asks back between two equally good matches.
 * - **A press is the user's own tap.** It calls the same handler the finger
 *   would, so every rule behind the button still applies.
 */
export class ScreenElementRegistry {
  private readonly screen = new ScreenRegistry();

  register(element: ScreenElement): () => void {
    const { kind, order, label, isVisible, isEnabled, press } = element;
    return this.screen.register({
      kind: kind === ScreenElementKind.Control ? LibraryKind.Button : LibraryKind.Text,
      ...(order === undefined ? {} : { order }),
      label,
      isVisible,
      ...(isEnabled === undefined ? {} : { isEnabled }),
      ...(press === undefined ? {} : { press }),
    });
  }

  snapshot(): ScreenSnapshot {
    const read = this.screen.read(MAX_READ_CHARS);
    return {
      texts: read === CharConstants.empty ? [] : read.split(CharConstants.newline),
      controls: this.screen.targets(CONTROLS).map((target) => target.name),
    };
  }

  press(query: string): { readonly outcome: ScreenPressOutcome; readonly label?: string; readonly candidates: readonly string[] } {
    const controls = this.screen.targets(CONTROLS);
    const labels = controls.map((control) => control.name);
    const at = matchScreenLabel(labels, query);
    const target = at === null ? undefined : controls[at];
    if (target === undefined) {
      const wanted = normalizeScreenLabel(query);
      const candidates = labels.filter((label) => normalizeScreenLabel(label).includes(wanted));
      return { outcome: candidates.length > ValueConstants.one ? ScreenPressOutcome.Ambiguous : ScreenPressOutcome.NotFound, candidates };
    }
    target.element.press?.();
    return { outcome: ScreenPressOutcome.Pressed, label: target.name, candidates: [] };
  }
}
