/**
 * The keywords step of the DM rule editor: add by button, comma or Done,
 * remove, suggestions, and a live "try a comment" check in the screen's language.
 */
/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
jest.mock('@expo/vector-icons/Ionicons', () => () => null);

import { DmKeywords } from '@domain/instagram/dm/dm-keywords';
import { KeywordsStep, type KeywordsStepProps } from '@presentation/app/automations/edit/body/keywords-step';
import { pressByLabel, pressByText, renderComponent, textContent, typeIntoLabel } from '@presentation/base/test-support/render-component';
import { LocaleConstants } from '@application/i18n/locale-constants';
import { setLocale, t } from '@presentation/i18n';

const scrollable = { ref: () => undefined, onScroll: () => undefined, scrollEventThrottle: 16 };

const mount = (over: Partial<KeywordsStepProps> = {}) => {
  const fns = { onInput: jest.fn(), onAdd: jest.fn(), onRemove: jest.fn() };
  const props: KeywordsStepProps = { scrollable, keywords: DmKeywords.of(['tarif']), input: '', error: null, ...fns, ...over };
  return { fns, ...renderComponent(<KeywordsStep {...props} />) };
};

describe('KeywordsStep', () => {
  it('shows the max-keywords hint, or the error when there is one', () => {
    expect(textContent(mount().root)).toContain(t().instagram.keywordsMax);
    expect(textContent(mount({ error: 'Too many keywords' }).root)).toContain('Too many keywords');
  });

  it('adds the typed word from the Add button', () => {
    const { root, fns } = mount({ input: 'recipe' });

    pressByText(root, t().instagram.add);

    expect(fns.onAdd).toHaveBeenCalledWith('recipe');
  });

  it('adds the word when a comma is typed, without the comma', () => {
    const { root, fns } = mount();

    typeIntoLabel(root, t().instagram.keywordPlaceholder, 'tarif,');

    expect(fns.onAdd).toHaveBeenCalledWith('tarif');
    expect(fns.onInput).not.toHaveBeenCalled();
  });

  it('only updates the input while typing ordinary characters', () => {
    const { root, fns } = mount();

    typeIntoLabel(root, t().instagram.keywordPlaceholder, 'tar');

    expect(fns.onInput).toHaveBeenCalledWith('tar');
    expect(fns.onAdd).not.toHaveBeenCalled();
  });

  it('adds on the keyboard Done key', () => {
    const { root, fns } = mount({ input: 'yemek' });
    const field = root.find((n) => n.props['accessibilityLabel'] === t().instagram.keywordPlaceholder && typeof n.props['onSubmitEditing'] === 'function');

    (field.props['onSubmitEditing'] as () => void)();

    expect(fns.onAdd).toHaveBeenCalledWith('yemek');
  });

  it('removes a keyword from its chip', () => {
    const { root, fns } = mount();

    pressByLabel(root, t().instagram.removeKeyword.replace('{k}', 'tarif'));

    expect(fns.onRemove).toHaveBeenCalledWith('tarif');
  });

  it('suggests only words that are not already keywords, and adds a tapped one', () => {
    const suggestion = t().instagram.suggestions[0] as string;
    const { root, fns } = mount({ keywords: DmKeywords.of([suggestion]) });

    expect(textContent(root)).not.toContain(`+ ${suggestion}`);
    const another = t().instagram.suggestions.find((word) => word !== suggestion) as string;
    pressByText(root, `+ ${another}`);

    expect(fns.onAdd).toHaveBeenCalledWith(another);
  });

  it('says whether a sample comment would trigger the rule', () => {
    const { root } = mount({ keywords: DmKeywords.of(['tarif']) });
    expect(textContent(root)).not.toContain(t().instagram.noMatch);

    typeIntoLabel(root, t().instagram.tryComment, 'Harika yemek');
    expect(textContent(root)).toContain(t().instagram.noMatch);

    typeIntoLabel(root, t().instagram.tryComment, 'TARIF lütfen');
    expect(textContent(root).join(' ')).toContain(t().instagram.matches.replace('{k}', 'tarif'));
  });

  it('folds case by the screen language, so a Turkish dotted İ matches in Turkish', () => {
    setLocale(LocaleConstants.tr);
    try {
      const { root } = mount({ keywords: DmKeywords.of(['tarif']) });

      typeIntoLabel(root, t().instagram.tryComment, 'TARİF lütfen');

      expect(textContent(root).join(' ')).toContain(t().instagram.matches.replace('{k}', 'tarif'));
    } finally {
      setLocale(LocaleConstants.en);
    }
  });
});
