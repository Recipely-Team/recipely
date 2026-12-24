import { DmKeywords } from '@domain/instagram/dm/dm-keywords';

/**
 * A trigger word with a Turkish dotted capital `İ`, typed on a phone whose
 * language is not Turkish. `toLocaleLowerCase()` with the device default
 * turns `İ` into `i` + U+0307 (a combining dot), so "İNDİR" was stored as a
 * seven-character "i̇ndi̇r": it duplicated "indir", missed in the match preview,
 * and every `İ` cost one more character against the 40 limit.
 */
describe('DmKeywords with the Turkish dotted capital İ', () => {
  const realLower = String.prototype.toLocaleLowerCase;

  beforeEach(() => {
    // An English device: the default locale lowercases İ to i + combining dot.
    jest.spyOn(String.prototype, 'toLocaleLowerCase').mockImplementation(function (this: string, locales?: Intl.LocalesArgument) {
      return realLower.call(this, locales ?? 'en');
    });
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('stores "İNDİR" typed on an English phone as the plain five-letter "indir"', () => {
    expect(DmKeywords.normalize('İNDİR')).toBe('indir');
  });

  it('treats "İNDİR" and "indir" as the same trigger word, not two', () => {
    const first = DmKeywords.empty().with('indir');
    if (!first.ok) throw new Error('setup');
    const second = first.value.with('İNDİR');
    expect(second.ok && second.value.value).toEqual(['indir']);
  });

  it('accepts a forty-letter word full of İ, since each İ is one letter', () => {
    expect(DmKeywords.empty().with('İ'.repeat(40)).ok).toBe(true);
  });

  it('previews a match for a Turkish comment in capitals when the reader is English', () => {
    expect(DmKeywords.of(['indir']).matchIn('TARİFİ İNDİR LÜTFEN', 'en')).toBe('indir');
  });
});
