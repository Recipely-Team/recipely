import { formatCompactCount } from '@presentation/base/utils/format-compact-count';

describe('formatCompactCount', () => {
  it('leaves a small count whole', () => {
    expect(formatCompactCount(7, 'en')).toBe('7');
  });

  it('shortens thousands and millions with one decimal at most', () => {
    expect(formatCompactCount(1200, 'en')).toBe('1.2K');
    expect(formatCompactCount(3_400_000, 'en')).toBe('3.4M');
  });

  it('falls back to a plain grouped number when the runtime cannot format compactly', () => {
    const original = Intl.NumberFormat;
    Intl.NumberFormat = (() => {
      throw new RangeError('unsupported');
    }) as never;
    try {
      expect(formatCompactCount(12345, 'en')).toBe('12,345');
    } finally {
      Intl.NumberFormat = original;
    }
  });
});
