/** "What we read": the caption an import read, the original link when there is one, and a note when the text was cut. */
/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
jest.mock('@expo/vector-icons/Ionicons', () => () => null);

import { Linking } from 'react-native';
import { WhatWeReadSheet } from '@presentation/app/create-recipe/sheets/what-we-read-sheet';
import type { ImportReview } from '@presentation/app/create-recipe/model/review/import-review';
import { pressByLabel, renderComponent, textContent } from '@presentation/base/test-support/render-component';
import { t } from '@presentation/i18n';

const copy = () => t().createRecipe.importReview;
const reviewOf = (over: Partial<ImportReview> = {}): ImportReview => ({ suggested: false, sourcePlatform: null, guessed: new Set(), ...over });
const mount = (review: ImportReview) => renderComponent(<WhatWeReadSheet visible review={review} onClose={jest.fn()} />);

describe('WhatWeReadSheet', () => {
  afterEach(() => jest.restoreAllMocks());

  it('shows the text exactly as read, in the post\'s own language', () => {
    const { root } = mount(reviewOf({ sourceText: 'Mercimek çorbası: 1 su bardağı mercimek' }));

    expect(textContent(root)).toContain('Mercimek çorbası: 1 su bardağı mercimek');
  });

  it('shows an empty box, not a crash, when nothing came back', () => {
    const { root } = mount(reviewOf());

    expect(textContent(root)).toContain(copy().readHint);
  });

  it('opens the original link from the footer, and shrugs when it cannot', async () => {
    const open = jest.spyOn(Linking, 'openURL').mockRejectedValue(new Error('blocked'));
    const { root } = mount(reviewOf({ sourceText: 'x', sourceUrl: 'https://example.com/post' }));

    pressByLabel(root, copy().openLink);
    await Promise.resolve();

    expect(open).toHaveBeenCalledWith('https://example.com/post');
  });

  it('offers no link when the import has no source address', () => {
    const { root } = mount(reviewOf({ sourceText: 'x' }));

    expect(root.findAll((n) => n.props['accessibilityLabel'] === copy().openLink)).toHaveLength(0);
  });

  it('says the text was cut once it reaches the length the backend keeps', () => {
    const cut = mount(reviewOf({ sourceText: 'a'.repeat(4000) }));
    const whole = mount(reviewOf({ sourceText: 'a'.repeat(3999) }));

    expect(textContent(cut.root)).toContain(copy().truncated);
    expect(textContent(whole.root)).not.toContain(copy().truncated);
  });
});
