import { computeRemaining, formatCountdown } from '@presentation/app/verify-code/model/countdown';

describe('computeRemaining', () => {
  beforeEach(() => jest.useFakeTimers({ now: new Date('2026-12-24T10:00:00Z') }));
  afterEach(() => jest.useRealTimers());

  it('counts the whole seconds until the expiry', () => {
    expect(computeRemaining('2026-12-24T10:01:30Z')).toBe(90);
  });

  it('floors an expiry already in the past at zero', () => {
    expect(computeRemaining('2026-12-24T09:00:00Z')).toBe(0);
  });

  it('reads an empty string as no time left', () => {
    expect(computeRemaining('')).toBe(0);
  });

  it('reads an unparseable date as no time left rather than NaN', () => {
    expect(computeRemaining('soon')).toBe(0);
  });

  it('rounds a fractional second to the nearest one', () => {
    expect(computeRemaining('2026-12-24T10:00:04.600Z')).toBe(5);
  });
});

describe('formatCountdown', () => {
  it.each([
    [0, '0:00'],
    [5, '0:05'],
    [59, '0:59'],
    [60, '1:00'],
    [125, '2:05'],
    [600, '10:00'],
  ])('formats %i seconds as %s', (seconds, text) => {
    expect(formatCountdown(seconds)).toBe(text);
  });
});
