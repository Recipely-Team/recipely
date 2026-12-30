/**
 * The symptom: the voice assistant could not read text the user had typed —
 * the draft editor, the search box, a shopping item — because a raw
 * `TextInput` put nothing on its view of the screen.
 *
 * Every field now renders through `ReadableTextInput`, which registers what is
 * typed. The other half matters as much: a secret must never be read, and a
 * password revealed with the eye toggle is no longer `secureTextEntry`, so the
 * field has to say it is a secret in its own right.
 */

import { act } from 'react-test-renderer';
import { StyleSheet, TextInput, type TextStyle } from 'react-native';
import { setLocale } from '@presentation/i18n';
import { AssistantActionRegistry } from '@application/assistant/actions/assistant-action-registry';
import type { ApplicationStores } from '@application/di/application-stores';
import { StoresProvider } from '@presentation/bootstrap/stores-context';
import { renderComponent } from '@presentation/base/test-support/render-component';
import { ReadableTextInput } from '@presentation/base/widgets/inputs/readable-text-input';
import { AuthTextField } from '@presentation/base/widgets/inputs/auth-text-field';
import { PasswordEyeToggle } from '@presentation/base/widgets/inputs/password-eye-toggle';
import { ReadableText } from '@presentation/base/widgets/text/readable-text';

const mount = (node: React.ReactNode) => {
  const registry = new AssistantActionRegistry();
  const rendered = renderComponent(
    <StoresProvider value={{ assistantActionRegistry: registry } as unknown as ApplicationStores}>{node}</StoresProvider>,
  );
  return { registry, root: rendered.root, texts: () => registry.screenElements.snapshot().texts };
};

describe('ReadableTextInput — the assistant reads what is typed', () => {
  it('registers the typed value', () => {
    const { texts } = mount(<ReadableTextInput value="flour" onChangeText={jest.fn()} />);
    expect(texts()).toContain('flour');
  });

  it('keeps the text, the value and the style of a field in Arabic', () => {
    setLocale('ar');
    const { root, texts } = mount(<ReadableTextInput value="دقيق" style={{ padding: 4 }} />);
    setLocale('en');

    expect(texts()).toContain('دقيق');
    expect(StyleSheet.flatten(root.findByType(TextInput).props['style'] as TextStyle)?.padding).toBe(4);
  });

  it('reads an uncontrolled field from its default value', () => {
    const { texts } = mount(<ReadableTextInput defaultValue="olive oil" />);
    expect(texts()).toContain('olive oil');
  });

  it.each([
    ['secureTextEntry', { secureTextEntry: true }],
    ['isSecret', { isSecret: true }],
    ['a one-time-code content type', { textContentType: 'oneTimeCode' as const }],
    ['an SMS code autofill hint', { autoComplete: 'sms-otp' as const }],
    ['a card number autofill hint', { autoComplete: 'cc-number' as const }],
  ])('never reads a secret marked by %s', (_label, secret) => {
    const { texts } = mount(<ReadableTextInput value="123456" onChangeText={jest.fn()} {...secret} />);
    expect(texts()).not.toContain('123456');
  });
});

describe('AuthTextField — a password stays secret when revealed', () => {
  it('does not read the password after the eye toggle shows it', () => {
    const { root, texts } = mount(
      <AuthTextField iconName="lock-closed" placeholder="Password" value="hunter2" onChangeText={jest.fn()} password />,
    );
    const { onToggle } = root.findByType(PasswordEyeToggle).props as { onToggle: () => void };
    act(() => onToggle());
    expect(texts()).not.toContain('hunter2');
  });

  it('reads an ordinary field such as an email', () => {
    const { texts } = mount(
      <AuthTextField iconName="mail" placeholder="Email" value="cook@example.com" onChangeText={jest.fn()} />,
    );
    expect(texts()).toContain('cook@example.com');
  });
});

describe('ReadableText — every printed word reaches the assistant', () => {
  it('reads a span nested in a sentence once, not twice', () => {
    const { texts } = mount(
      <ReadableText>
        Photo by <ReadableText>Ayşe</ReadableText>
      </ReadableText>,
    );
    expect(texts().filter((text) => text.includes('Ayşe'))).toEqual(['Ayşe']);
    expect(texts()).toContain('Photo by');
  });

  it('does not read text hidden from accessibility', () => {
    const { texts } = mount(<ReadableText accessibilityElementsHidden>🔔</ReadableText>);
    expect(texts()).toHaveLength(0);
  });
});
