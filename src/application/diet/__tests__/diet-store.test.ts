import { UnknownFailure } from '@core/failure';
import { fail } from '@core/result/result-helpers';
import { FakePreferenceStore } from '@application/__fixtures__/fake-preference-store';
import { dietProfileOf } from '@application/diet/diet-profile-of';
import type { dietStore as DietStoreModule } from '@application/diet/diet-store';
import { Diet } from '@domain/diet/diet';
import { DietProfile } from '@domain/diet/diet-profile';
import { PreferenceSlot } from '@domain/storage/preference-slot';

/** A fresh app start: the module reads the device once per start. */
const start = (prefs: unknown): typeof DietStoreModule => {
  let store!: typeof DietStoreModule;
  jest.isolateModules(() => {
    jest.doMock('@application/storage/get-preference-store', () => ({ getPreferenceStore: () => prefs }));
    store = (jest.requireActual('@application/diet/diet-store') as { dietStore: typeof DietStoreModule }).dietStore;
  });
  return store;
};
const dietIn = (store: typeof DietStoreModule, userId: string | null): string => dietProfileOf(store.getState().byPerson, userId).diet;
const vegan = DietProfile.empty.withDiet(Diet.Vegan);
const vegetarian = DietProfile.empty.withDiet(Diet.Vegetarian);

describe('dietStore', () => {
  it('keeps each person apart, and finds them again after a restart', async () => {
    const prefs = new FakePreferenceStore();
    const store = start(prefs);
    await store.getState().save('u1', vegan);
    await store.getState().save('u2', vegetarian);

    const later = start(prefs);
    await later.getState().hydrate();

    expect(dietIn(later, 'u1')).toBe(Diet.Vegan);
    expect(dietIn(later, 'u2')).toBe(Diet.Vegetarian);
    expect(dietIn(later, null)).toBe(Diet.None);
  });

  it('asks the device again when it could not be read, instead of taking that for "no diet"', async () => {
    const prefs = new FakePreferenceStore();
    await start(prefs).getState().save('u1', vegan);
    const later = start(prefs);
    jest.spyOn(prefs, 'get').mockResolvedValueOnce(fail(new UnknownFailure('locked')));
    await later.getState().hydrate();
    expect(dietIn(later, 'u1')).toBe(Diet.None);
    await later.getState().hydrate();
    expect(dietIn(later, 'u1')).toBe(Diet.Vegan);
  });

  it('starts somebody who signs in from what they chose as a guest', async () => {
    const store = start(new FakePreferenceStore());
    await store.getState().save(null, vegan);
    expect(dietIn(store, 'u1')).toBe(Diet.Vegan);
    await store.getState().save('u1', DietProfile.empty);
    expect(dietIn(store, 'u1')).toBe(Diet.None);
    expect(dietIn(store, null)).toBe(Diet.Vegan);
  });

  it('forgets a deleted account on the device too, and only that one', async () => {
    const prefs = new FakePreferenceStore();
    const store = start(prefs);
    await store.getState().save('u1', vegan);
    await store.getState().save('u2', vegetarian);

    await store.getState().forget('u1');

    expect(prefs.peek(PreferenceSlot.Diets)).not.toContain('u1');
    expect(dietIn(store, 'u2')).toBe(Diet.Vegetarian);
  });

  it.each(['not json', '4'])('starts empty when the stored value is %p', async (stored) => {
    const prefs = new FakePreferenceStore();
    prefs.seed(PreferenceSlot.Diets, stored);
    const store = start(prefs);
    await store.getState().hydrate();
    expect(store.getState().byPerson).toEqual({});
  });

  it('starts empty when the device cannot be read', async () => {
    const store = start({ get: async () => fail(new UnknownFailure('locked')), set: jest.fn() });
    await store.getState().hydrate();
    expect(dietIn(store, 'u1')).toBe(Diet.None);
  });
});
