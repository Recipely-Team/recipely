/** The edit screen's language combo: shows the screen in another language without touching the app language. */
/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
let mockSetScreenLanguage: ((locale: string) => void) | undefined;
jest.mock('@presentation/app/create-recipe/hooks/assistant/use-assistant-screen-language', () => ({
  useAssistantScreenLanguage: (set: (locale: string) => void) => {
    mockSetScreenLanguage = set;
  },
}));

import { StyleSheet, Text, type ViewStyle } from 'react-native';
import { act } from 'react-test-renderer';
import { useContext } from 'react';
import { LanguagePreviewFrame } from '@presentation/app/create-recipe/body/language-preview-frame';
import { LanguagePreviewPicker } from '@presentation/app/create-recipe/body/language-preview-picker';
import { LocalePreviewContext } from '@presentation/i18n/locale-preview-context';
import { isHostNode } from '@presentation/base/test-support/node-props';
import { pressByLabel, renderComponent } from '@presentation/base/test-support/render-component';
import { LANGUAGE_NAMES } from '@presentation/base/widgets/settings/language-names';
import { SUPPORTED_LOCALE_LIST } from '@application/i18n/supported-locales';
import { t } from '@presentation/i18n';

const label = (code: string): string => `${t().settings.language}: ${LANGUAGE_NAMES[code] ?? code}`;

describe('LanguagePreviewPicker', () => {
  it('shows the current language by its own name, closed', () => {
    const { root } = renderComponent(<LanguagePreviewPicker value="tr" onChange={jest.fn()} />);

    const field = root.find((n) => n.props['accessibilityRole'] === 'combobox' && typeof n.props['onPress'] === 'function');

    expect(field.props['accessibilityLabel']).toBe(label('tr'));
    expect(field.props['accessibilityState']).toEqual({ expanded: false });
    expect(root.findAll((n) => n.props['accessibilityRole'] === 'menuitem')).toHaveLength(0);
  });

  it('opens a list of every language with the current one selected', () => {
    const { root } = renderComponent(<LanguagePreviewPicker value="tr" onChange={jest.fn()} />);

    pressByLabel(root, label('tr'));

    const items = root.findAll((n) => n.props['accessibilityRole'] === 'menuitem' && typeof n.props['onPress'] === 'function' && n.parent?.props['accessibilityLabel'] !== n.props['accessibilityLabel']);
    expect(items.map((n) => n.props['accessibilityLabel'])).toEqual(SUPPORTED_LOCALE_LIST.map((code) => LANGUAGE_NAMES[code] ?? code));
    expect(items.filter((n) => (n.props['accessibilityState'] as { selected: boolean }).selected)).toHaveLength(1);
  });

  it('reports a chosen language and closes the list', () => {
    const onChange = jest.fn();
    const { root } = renderComponent(<LanguagePreviewPicker value="en" onChange={onChange} />);
    pressByLabel(root, label('en'));

    pressByLabel(root, LANGUAGE_NAMES['de'] ?? 'de');

    expect(onChange).toHaveBeenCalledWith('de');
    expect(root.findAll((n) => n.props['accessibilityRole'] === 'menuitem')).toHaveLength(0);
  });

  it('closes again when the field is tapped a second time', () => {
    const { root } = renderComponent(<LanguagePreviewPicker value="en" onChange={jest.fn()} />);

    pressByLabel(root, label('en'));
    pressByLabel(root, label('en'));

    expect(root.findAll((n) => n.props['accessibilityRole'] === 'menuitem')).toHaveLength(0);
  });
});

describe('LanguagePreviewFrame', () => {
  const Probe = (): React.JSX.Element => <Text testID="probe">{useContext(LocalePreviewContext) ?? 'app-language'}</Text>;

  it('keeps the app language until someone picks, then previews the pick for its children', () => {
    const { root } = renderComponent(
      <LanguagePreviewFrame topInset={0}>
        <Probe />
      </LanguagePreviewFrame>,
    );
    const shown = (): unknown => root.find((n) => n.props['testID'] === 'probe' && isHostNode(n)).props['children'];
    expect(shown()).toBe('app-language');

    pressByLabel(root, label('en'));
    pressByLabel(root, LANGUAGE_NAMES['de'] ?? 'de');

    expect(shown()).toBe('de');
  });

  it('keeps the language box out from under the clock and the battery icon', () => {
    const { root } = renderComponent(
      <LanguagePreviewFrame topInset={48}>
        <Probe />
      </LanguagePreviewFrame>,
    );
    const box = root.findByType(LanguagePreviewPicker).parent;

    expect(StyleSheet.flatten(box?.props['style'] as ViewStyle)?.paddingTop).toBeGreaterThan(48);
  });

  it('follows the assistant when it is asked to show the screen in another language', () => {
    const { root } = renderComponent(
      <LanguagePreviewFrame topInset={0}>
        <Probe />
      </LanguagePreviewFrame>,
    );

    act(() => mockSetScreenLanguage?.('fr'));

    expect(root.find((n) => n.props['testID'] === 'probe' && isHostNode(n)).props['children']).toBe('fr');
  });
});
