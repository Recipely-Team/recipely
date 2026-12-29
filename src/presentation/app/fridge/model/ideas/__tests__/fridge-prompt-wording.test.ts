import { en } from '@presentation/i18n/locales/en';
import { fridgePromptWording } from '@presentation/app/fridge/model/ideas/fridge-prompt-wording';

describe('fridgePromptWording', () => {
  const wording = fridgePromptWording(en);

  it('fills the dish placeholders with the title and summary', () => {
    const text = wording.dish('Menemen', 'Eggs & peppers');
    expect(text).toContain('Menemen');
    expect(text).toContain('Eggs & peppers');
    expect(text).not.toContain('{title}');
    expect(text).not.toContain('{summary}');
  });

  it('keeps non-ASCII ingredient lists intact', () => {
    const text = wording.have('yumurta, süt, çiğ köfte');
    expect(text).toContain('yumurta, süt, çiğ köfte');
    expect(text).not.toContain('{list}');
  });

  it('fills the missing list, minutes, diet and servings', () => {
    expect(wording.missing('leek')).toContain('leek');
    expect(wording.maxTime(25)).toContain('25');
    expect(wording.diet('vegan')).toContain('vegan');
    expect(wording.servings(4)).toContain('4');
    for (const text of [wording.missing('x'), wording.maxTime(1), wording.diet('x'), wording.servings(1)]) expect(text).not.toMatch(/\{\w+\}/);
  });
});
