import { ImportLink } from '@domain/recipes/import/import-link';
import { en } from '@presentation/i18n/locales/en';
import { recognisedLinkLabel } from '@presentation/app/import-recipe/model/recognised-link-label';

const link = (url: string): ImportLink => {
  const created = ImportLink.create(url);
  if (!created.ok) throw new Error(`fixture link refused: ${url}`);
  return created.value;
};
const copy = en.importRecipe;

describe('recognisedLinkLabel', () => {
  it.each([
    ['https://www.instagram.com/reel/Cx1y2z3/', copy.pasteDetectedInstagram],
    ['https://www.tiktok.com/@ayse/video/7234567890123456789', copy.pasteDetectedTiktok],
    ['https://www.facebook.com/reel/1234567890', copy.pasteDetectedFacebook],
    ['https://www.youtube.com/watch?v=dQw4w9WgXcQ', copy.pasteDetectedYoutube],
    ['https://www.pinterest.com/pin/1234567890/', copy.pasteDetectedPinterest],
  ])('names the platform of %s', (url, expected) => {
    expect(recognisedLinkLabel(link(url), copy)).toBe(expected);
  });

  it('names the site for a web page', () => {
    const label = recognisedLinkLabel(link('https://www.nefisyemektarifleri.com/menemen/'), copy);
    expect(label).toContain('nefisyemektarifleri.com');
    expect(label).not.toContain('{host}');
  });
});
