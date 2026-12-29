/**
 * Scenario tests for the assistant's typing surfaces: the sheet over the orb and
 * the composer inside the panel. Both promise the same thing — a blank draft
 * cannot be sent, a sent draft is trimmed and cleared — and each adds its own
 * affordance (a notice with a severity; one-tap suggestions).
 */

import { inputValueOf } from '@presentation/base/test-support/input-value-of';
import { pressByLabel, renderComponent, textContent, typeIntoLabel , isLabelDisabled } from '@presentation/base/test-support/render-component';
import { AssistantSheet } from '@presentation/base/widgets/assistant/views/assistant-sheet';
import { AssistantComposer } from '@presentation/base/widgets/assistant/views/assistant-composer';
import { SeverityType } from '@presentation/base/theme/colors/surfaces/severity-type';
import { AssistantTranscriptLineKind } from '@application/assistant/session/assistant-transcript-line-kind';
import { ChatRole } from '@domain/drafts/chat-role';
import { callProp } from '@presentation/base/test-support/node-props';
import { t } from '@presentation/i18n';

const sheetProps = {
  height: 400,
  bottom: 0,
  paddingBottom: 0,
  transcript: [],
  notice: null,
  noticeTone: SeverityType.Neutral,
};

const mountSheet = (overrides: Partial<Parameters<typeof AssistantSheet>[0]> = {}) => {
  const onSend = jest.fn();
  const onCollapse = jest.fn();
  const view = renderComponent(<AssistantSheet {...sheetProps} onSend={onSend} onCollapse={onCollapse} {...overrides} />);
  return { ...view, onSend, onCollapse };
};

describe('AssistantSheet', () => {
  it('sends the typed message trimmed and empties the box', () => {
    const { root, onSend } = mountSheet();

    typeIntoLabel(root, t().assistant.placeholder, '  pasta tarifi aç  ');
    pressByLabel(root, t().assistant.send);

    expect(onSend).toHaveBeenCalledWith('pasta tarifi aç');
    expect(inputValueOf(root, t().assistant.placeholder)).toBe('');
  });

  it('keeps send disabled and sends nothing for a blank draft', () => {
    const { root, onSend } = mountSheet();

    typeIntoLabel(root, t().assistant.placeholder, '   ');

    expect(isLabelDisabled(root, t().assistant.send)).toBe(true);
    pressByLabel(root, t().assistant.send);
    expect(onSend).not.toHaveBeenCalled();
  });

  it('collapses back to voice from the grabber', () => {
    const { root, onCollapse } = mountSheet();

    pressByLabel(root, t().assistant.voice);

    expect(onCollapse).toHaveBeenCalledTimes(1);
  });

  it('shows a neutral notice as a muted caption', () => {
    const { root } = mountSheet({ notice: 'Voice is off', noticeTone: SeverityType.Neutral });

    expect(textContent(root.parent ?? root)).toContain('Voice is off');
  });

  it.each([SeverityType.Danger, SeverityType.Warning])('shows a %s notice as a banner', (tone) => {
    const { root } = mountSheet({ notice: 'Connection lost', noticeTone: tone });

    expect(textContent(root)).toContain('Connection lost');
  });

  it('shows no notice area when there is nothing to say', () => {
    const { root } = mountSheet({ notice: null });

    expect(textContent(root)).not.toContain('Connection lost');
  });

  it('shows the conversation so far', () => {
    const { root } = mountSheet({ transcript: [{ id: 'l1', kind: AssistantTranscriptLineKind.Speech, speaker: ChatRole.User, text: 'Merhaba şef' }] });

    expect(textContent(root)).toContain('Merhaba şef');
  });
});

describe('AssistantComposer', () => {
  const mountComposer = () => {
    const onSend = jest.fn();
    const onSwitchToVoice = jest.fn();
    const view = renderComponent(<AssistantComposer onSend={onSend} onSwitchToVoice={onSwitchToVoice} />);
    return { ...view, onSend, onSwitchToVoice };
  };

  it('sends a suggestion in one tap, without typing', () => {
    const { root, onSend } = mountComposer();
    const suggestion = t().assistant.suggestions[0] as string;

    expect(textContent(root)).toContain(suggestion);
    const chip = root.findAll((node) => typeof node.props['onPress'] === 'function' && node.findAllByType('Text').some((text) => text.children.includes(suggestion)))[0];
    if (chip === undefined) throw new Error('no suggestion chip');
    callProp(chip, 'onPress');

    expect(onSend).toHaveBeenCalledWith(suggestion);
  });

  it('sends the typed message trimmed and clears the field', () => {
    const { root, onSend } = mountComposer();

    typeIntoLabel(root, t().assistant.placeholder, '  alışveriş listesine süt ekle ');
    pressByLabel(root, t().assistant.send);

    expect(onSend).toHaveBeenCalledWith('alışveriş listesine süt ekle');
    expect(inputValueOf(root, t().assistant.placeholder)).toBe('');
  });

  it('does not send a blank draft', () => {
    const { root, onSend } = mountComposer();

    typeIntoLabel(root, t().assistant.placeholder, '  ');
    pressByLabel(root, t().assistant.send);

    expect(isLabelDisabled(root, t().assistant.send)).toBe(true);
    expect(onSend).not.toHaveBeenCalled();
  });

  it('switches back to voice from the microphone button', () => {
    const { root, onSwitchToVoice } = mountComposer();

    pressByLabel(root, t().assistant.voice);

    expect(onSwitchToVoice).toHaveBeenCalledTimes(1);
  });
});
