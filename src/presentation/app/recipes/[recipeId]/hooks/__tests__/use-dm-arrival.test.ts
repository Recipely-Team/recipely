/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
let mockParams: { dm?: unknown } = {};
jest.mock('expo-router', () => ({ useLocalSearchParams: () => mockParams }));

import { createStore } from 'zustand/vanilla';
import type { ApplicationStores } from '@application/di/application-stores';
import { renderHookIn } from '@presentation/base/test-support/render-hook';
import { useDmArrival } from '@presentation/app/recipes/[recipeId]/hooks/use-dm-arrival';

const SEND_ID = '3f2b8c1e-4a5d-4e6f-8a9b-0c1d2e3f4a5b';

const mount = (recipeId: string) => {
  const arrive = jest.fn();
  renderHookIn(() => useDmArrival(recipeId), { dmArrivalStore: createStore(() => ({ arrive })) } as unknown as Partial<ApplicationStores>);
  return arrive;
};

describe('useDmArrival', () => {
  it('records that the user arrived from a direct message, by recipe and send id', () => {
    mockParams = { dm: SEND_ID };

    expect(mount('soup')).toHaveBeenCalledWith('soup', SEND_ID);
  });

  it.each([
    ['no dm parameter', {}],
    ['a dm parameter that is not an id', { dm: 'hello' }],
    ['a dm parameter that is not text', { dm: ['a', 'b'] }],
  ])('records nothing for %s', (_name, params) => {
    mockParams = params;

    expect(mount('soup')).not.toHaveBeenCalled();
  });

  it('records nothing before the recipe id is known', () => {
    mockParams = { dm: SEND_ID };

    expect(mount('')).not.toHaveBeenCalled();
  });
});
