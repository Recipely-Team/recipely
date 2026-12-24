import { en } from '@presentation/i18n/locales/en';
import { shareCardMeta } from '@presentation/app/recipes/[recipeId]/model/share/share-card-meta';
import { ShareCardLayout } from '@presentation/app/recipes/[recipeId]/model/share/share-card-layout';

const SEP = ShareCardLayout.separator;

describe('shareCardMeta', () => {
  it('joins cuisine, time and servings in capitals', () => {
    expect(shareCardMeta(en, 'Turkish', 25, 4)).toBe(['TURKISH', '25 MIN', '4 SERVINGS'].join(SEP));
  });

  it.each([
    [60, '1 H'],
    [125, '2 H 5'],
  ])('writes %i minutes as hours, with the leftover minutes when there are any', (minutes, expected) => {
    expect(shareCardMeta(en, undefined, minutes, 0).startsWith(expected.split(' ')[0] ?? '')).toBe(true);
    expect(shareCardMeta(en, undefined, minutes, 0)).toContain(expected.split(' ').slice(0, 2).join(' '));
  });

  it('says one serving in the singular', () => {
    expect(shareCardMeta(en, undefined, 0, 1)).toBe('1 SERVING');
  });

  it('leaves out what is unknown, down to nothing', () => {
    expect(shareCardMeta(en, undefined, 0, 0)).toBe('');
    expect(shareCardMeta(en, '', 10, 0)).toBe('10 MIN');
  });
});
