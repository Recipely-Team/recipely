import { BaseValueObject } from '@core/value-object/base-value-object';

class Label extends BaseValueObject<string> {
  constructor(value: string) {
    super(value);
  }
}

describe('BaseValueObject', () => {
  it('reads as its value', () => {
    expect(`${new Label('Menemen')}`).toBe('Menemen');
  });

  it('is equal to another holding the same value, and to no other', () => {
    expect(new Label('a').equals(new Label('a'))).toBe(true);
    expect(new Label('a').equals(new Label('b'))).toBe(false);
  });
});
