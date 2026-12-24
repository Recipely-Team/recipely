import { readNumber } from '@presentation/base/hooks/assistant/args/diary/parsing/read-number';

describe('readNumber', () => {
  it.each([[undefined], [null]])('reports an absent field (%s) as undefined', (value) => {
    expect(readNumber(value)).toBeUndefined();
  });

  it('passes a number through, including zero', () => {
    expect(readNumber(0)).toBe(0);
    expect(readNumber(2.5)).toBe(2.5);
  });

  it('reads a numeric string with stray spaces', () => {
    expect(readNumber('  250 ')).toBe(250);
  });

  it('reports unreadable text as NaN rather than guessing', () => {
    expect(readNumber('two hundred')).toBeNaN();
  });

  it('reports a value of another type as NaN', () => {
    expect(readNumber({ amount: 3 })).toBeNaN();
    expect(readNumber(true)).toBeNaN();
  });
});
