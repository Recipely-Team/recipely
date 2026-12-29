/**
 * Scenario tests for the orb surface: the floating orb, the menu it opens and
 * the typing sheet it can raise. The menu's first item changes meaning with the
 * session (start / mute / unmute), which is the part worth pinning.
 */

import { pressByLabel, renderComponent, typeIntoLabel } from '@presentation/base/test-support/render-component';
import { AssistantOrbSurface } from '@presentation/base/widgets/assistant/views/assistant-orb-surface';
import { AssistantOrbMenu } from '@presentation/base/widgets/assistant/views/assistant-orb-menu';
import { AssistantStatus, type AssistantStatusType } from '@application/assistant/session/assistant-status';
import { SeverityType } from '@presentation/base/theme/colors/surfaces/severity-type';
import { t } from '@presentation/i18n';

const mount = (status: AssistantStatusType, isMuted = false) => {
  const handlers = { onToggleVoice: jest.fn(), onToggleMute: jest.fn(), onSend: jest.fn(), onClose: jest.fn() };
  const view = renderComponent(
    <AssistantOrbSurface
      status={status}
      isMuted={isMuted}
      transcript={[]}
      notice={null}
      noticeTone={SeverityType.Neutral}
      restingBottom={0}
      {...handlers}
    />,
  );
  return { ...view, ...handlers };
};

const hasLabel = (root: ReturnType<typeof mount>['root'], label: string): boolean =>
  root.findAll((node) => node.props['accessibilityLabel'] === label && typeof node.props['onPress'] === 'function').length > 0;

const orbValue = (root: ReturnType<typeof mount>['root']): string | undefined =>
  (root.find((node) => node.props['accessibilityLabel'] === t().assistant.title && typeof node.props['onPress'] === 'function').props['accessibilityValue'] as { text: string }).text;

describe('AssistantOrbSurface', () => {
  it('starts hidden: no menu, no typing sheet until the orb is tapped', () => {
    const { root } = mount(AssistantStatus.Idle);

    expect(hasLabel(root, t().assistant.start)).toBe(false);
    expect(hasLabel(root, t().assistant.send)).toBe(false);
  });

  it('starts a session from the menu when none is running, and closes the menu', () => {
    const { root, onToggleVoice, onToggleMute } = mount(AssistantStatus.Idle);

    pressByLabel(root, t().assistant.title);
    pressByLabel(root, t().assistant.start);

    expect(onToggleVoice).toHaveBeenCalledTimes(1);
    expect(onToggleMute).not.toHaveBeenCalled();
    expect(hasLabel(root, t().assistant.start)).toBe(false);
  });

  it('offers mute while a session is live and unmute once muted', () => {
    const live = mount(AssistantStatus.Listening);
    pressByLabel(live.root, t().assistant.title);
    pressByLabel(live.root, t().assistant.mute);
    expect(live.onToggleMute).toHaveBeenCalledTimes(1);
    expect(live.onToggleVoice).not.toHaveBeenCalled();

    const muted = mount(AssistantStatus.Listening, true);
    pressByLabel(muted.root, t().assistant.title);
    pressByLabel(muted.root, t().assistant.unmute);
    expect(muted.onToggleMute).toHaveBeenCalledTimes(1);
  });

  it('ends the assistant from the menu', () => {
    const { root, onClose } = mount(AssistantStatus.Listening);

    pressByLabel(root, t().assistant.title);
    // The scrim shares the label and sits first; the menu item is the second.
    pressByLabel(root, t().assistant.close, 1);

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('closes the menu from the scrim without ending the assistant', () => {
    const { root, onClose } = mount(AssistantStatus.Listening);

    pressByLabel(root, t().assistant.title);
    pressByLabel(root, t().assistant.close, 0);

    expect(onClose).not.toHaveBeenCalled();
    expect(hasLabel(root, t().assistant.mute)).toBe(false);
  });

  it('raises the typing sheet from the menu, sends from it, and collapses back to voice', () => {
    const { root, onSend } = mount(AssistantStatus.Listening);

    pressByLabel(root, t().assistant.title);
    pressByLabel(root, t().assistant.keyboard);
    expect(hasLabel(root, t().assistant.send)).toBe(true);

    typeIntoLabel(root, t().assistant.placeholder, 'ekmek');
    pressByLabel(root, t().assistant.send);
    expect(onSend).toHaveBeenCalledWith('ekmek');

    pressByLabel(root, t().assistant.voice);
    expect(hasLabel(root, t().assistant.send)).toBe(false);
  });

  it('labels the menu switch "voice" while the sheet is up', () => {
    const { root } = mount(AssistantStatus.Idle);

    pressByLabel(root, t().assistant.title);
    pressByLabel(root, t().assistant.keyboard);
    pressByLabel(root, t().assistant.title);
    pressByLabel(root, t().assistant.voice, 1);

    expect(hasLabel(root, t().assistant.send)).toBe(false);
  });

  it('reports the orb state to screen readers', () => {
    expect(orbValue(mount(AssistantStatus.Idle).root)).toBe(t().assistant.idle);
    expect(orbValue(mount(AssistantStatus.Listening).root)).toBe(t().assistant.listening);
    expect(orbValue(mount(AssistantStatus.Listening, true).root)).toBe(t().assistant.unmute);
  });
});

describe('AssistantOrbMenu', () => {
  it('stacks every item and fires the pressed one', () => {
    const onPress = jest.fn();
    const { root } = renderComponent(
      <AssistantOrbMenu
        items={[
          { key: 'a', icon: 'mic', label: 'Alpha', isOn: true, onPress },
          { key: 'b', icon: 'close', label: 'Beta', isDanger: true, onPress: jest.fn() },
          { key: 'c', icon: 'mic', label: 'Gamma', onPress: jest.fn() },
        ]}
      />,
    );

    pressByLabel(root, 'Alpha');

    expect(onPress).toHaveBeenCalledTimes(1);
    expect(hasLabel(root as never, 'Beta')).toBe(true);
    expect(hasLabel(root as never, 'Gamma')).toBe(true);
  });
});
