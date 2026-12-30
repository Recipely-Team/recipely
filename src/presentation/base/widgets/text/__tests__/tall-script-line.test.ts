/** On an iPhone the Hindi title "बिना हाथ लगाए पकाएँ" lost the vowel signs above its letters (2026-12-30). */
import { PixelRatio } from 'react-native';
import { tallScriptLine } from '@presentation/base/widgets/text/tall-script-line';

describe('line height for Hindi', () => {
  beforeEach(() => jest.spyOn(PixelRatio, 'getFontScale').mockReturnValue(1));
  afterEach(() => jest.restoreAllMocks());

  it('raises a tight line to hold the signs above and below', () => {
    expect(tallScriptLine('बिना हाथ लगाए पकाएँ', [{ fontSize: 30 }, { lineHeight: 36 }])).toEqual({ lineHeight: 45 });
  });

  it('grows with the system text size', () => {
    jest.spyOn(PixelRatio, 'getFontScale').mockReturnValue(2);
    expect(tallScriptLine('पकाएँ', { fontSize: 30, lineHeight: 72 })).toEqual({ lineHeight: 90 });
  });

  it('leaves a line that is tall enough, one with no height set, and every other script', () => {
    expect(tallScriptLine('रेसिपी', { fontSize: 16, lineHeight: 28 })).toBeUndefined();
    expect(tallScriptLine('रेसिपी', { fontSize: 16 })).toBeUndefined();
    expect(tallScriptLine('रेसिपी', undefined)).toBeUndefined();
    expect(tallScriptLine('Cook hands-free', { fontSize: 30, lineHeight: 36 })).toBeUndefined();
  });
});
