import { isFormData, optional } from '@core/guards/type-guards';

describe('optional', () => {
  it('omits the key entirely when there is no value', () => {
    expect(optional('bio', undefined)).toEqual({});
    expect('bio' in optional('bio', undefined)).toBe(false);
  });

  it('omits an empty string, which is not a value worth sending', () => {
    expect(optional('bio', '')).toEqual({});
  });

  it('includes the key when there is a value', () => {
    expect(optional('bio', 'cook')).toEqual({ bio: 'cook' });
  });
});

describe('isFormData', () => {
  it('recognises a multipart body and nothing that merely looks like one', () => {
    expect([isFormData(new FormData()), isFormData({}), isFormData(null)]).toEqual([true, false, false]);
  });

  describe('where the runtime has no FormData global', () => {
    const original = globalThis.FormData;
    afterEach(() => {
      globalThis.FormData = original;
    });

    it('answers false rather than throwing', () => {
      Reflect.deleteProperty(globalThis, 'FormData');

      expect(isFormData({})).toBe(false);
    });
  });

});
