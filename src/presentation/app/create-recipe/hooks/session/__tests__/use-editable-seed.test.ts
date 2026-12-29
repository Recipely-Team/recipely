/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
const mockGoBackOrHome = jest.fn();
jest.mock('@presentation/base/hooks/navigation/use-go-back-or-home', () => ({ useGoBackOrHome: () => mockGoBackOrHome }));
jest.mock('@presentation/base/feedback/show-toast', () => ({ showErrorToast: jest.fn() }));

import { act } from 'react-test-renderer';
import { createStore } from 'zustand/vanilla';
import { NetworkFailure } from '@core/failure';
import { StoreStatus } from '@application/store/store-status';
import { recipeEntityOf } from '@application/__fixtures__/recipe-entity-of';
import type { ApplicationStores } from '@application/di/application-stores';
import { showErrorToast } from '@presentation/base/feedback/show-toast';
import { userOf } from '@presentation/base/test-support/user-of';
import { authStoreOf } from '@presentation/base/test-support/auth-store-of';
import { renderHookIn } from '@presentation/base/test-support/render-hook';
import { useEditableSeed } from '@presentation/app/create-recipe/hooks/session/use-editable-seed';

const SOUP = recipeEntityOf({ id: 'soup', name: 'Mercimek Çorbası' });

type Detail = { status: string; recipe?: unknown; failure?: unknown };

const mount = (args: { editRecipeId?: string; fromRecipeId?: string; draftId?: string; claim?: boolean; isSignedIn?: boolean } = {}, byId: Record<string, Detail> = {}) => {
  const load = jest.fn(async () => undefined);
  const recipeDetailStore = createStore(() => ({ byId, load }));
  const authStore = authStoreOf(args.isSignedIn === false ? null : userOf());
  const onSeed = jest.fn();
  const claimStart = jest.fn(() => args.claim ?? true);
  renderHookIn(
    () => useEditableSeed({ editRecipeId: args.editRecipeId, fromRecipeId: args.fromRecipeId, draftId: args.draftId, claimStart, onSeed }),
    { authStore, recipeDetailStore } as unknown as Partial<ApplicationStores>,
  );
  return { load, onSeed, claimStart, recipeDetailStore, authStore };
};

describe('useEditableSeed', () => {
  beforeEach(() => jest.clearAllMocks());

  it('does nothing for a plain new recipe', () => {
    const { load, onSeed, claimStart } = mount();

    expect(load).not.toHaveBeenCalled();
    expect(onSeed).not.toHaveBeenCalled();
    expect(claimStart).not.toHaveBeenCalled();
  });

  describe('editing a saved recipe', () => {
    it('loads it, and seeds the editor with what "unchanged" is measured against', () => {
      const { load, onSeed } = mount({ editRecipeId: 'soup' }, { soup: { status: StoreStatus.Loaded, recipe: SOUP } });

      expect(load).toHaveBeenCalledWith('soup');
      expect(onSeed).toHaveBeenCalledTimes(1);
      expect(onSeed).toHaveBeenCalledWith(expect.objectContaining({ name: 'Mercimek Çorbası' }), expect.stringContaining('Mercimek Çorbası'));
    });

    it('asks for a private recipe only once the session is back, not as a stranger on a reload', () => {
      const { load, authStore } = mount({ editRecipeId: 'soup', isSignedIn: false });
      expect(load).not.toHaveBeenCalled();

      act(() => authStore.setState(authStoreOf(userOf()).getState()));

      expect(load).toHaveBeenCalledTimes(1);
      expect(load).toHaveBeenCalledWith('soup');
    });

    it('waits while the recipe is still loading', () => {
      const { onSeed } = mount({ editRecipeId: 'soup' }, { soup: { status: StoreStatus.Loading } });

      expect(onSeed).not.toHaveBeenCalled();
    });

    it('seeds once, even when the store changes afterwards', () => {
      const { onSeed, recipeDetailStore } = mount({ editRecipeId: 'soup' }, { soup: { status: StoreStatus.Loaded, recipe: SOUP } });

      act(() => recipeDetailStore.setState({ byId: { soup: { status: StoreStatus.Loaded, recipe: recipeEntityOf({ id: 'soup', name: 'Başka ad' }) } } } as never));

      expect(onSeed).toHaveBeenCalledTimes(1);
    });

    it('tells the user and leaves the screen when the recipe cannot be loaded', () => {
      const failure = new NetworkFailure('offline');

      const { onSeed } = mount({ editRecipeId: 'soup' }, { soup: { status: StoreStatus.Error, failure } });

      expect(showErrorToast).toHaveBeenCalledWith(failure);
      expect(mockGoBackOrHome).toHaveBeenCalled();
      expect(onSeed).not.toHaveBeenCalled();
    });
  });

  describe('making a recipe again from another', () => {
    it('loads the source once the start is claimed and seeds a copy with nothing to compare against', () => {
      const { load, onSeed, claimStart } = mount({ fromRecipeId: 'soup' }, { soup: { status: StoreStatus.Loaded, recipe: SOUP } });

      expect(claimStart).toHaveBeenCalled();
      expect(load).toHaveBeenCalledWith('soup');
      expect(onSeed).toHaveBeenCalledWith(expect.objectContaining({ name: 'Mercimek Çorbası' }), null);
    });

    it('waits for the session before it claims the start', () => {
      const { claimStart, load, authStore } = mount({ fromRecipeId: 'soup', isSignedIn: false });
      expect(claimStart).not.toHaveBeenCalled();

      act(() => authStore.setState(authStoreOf(userOf()).getState()));

      expect(load).toHaveBeenCalledWith('soup');
    });

    it('leaves the start to whoever claimed it first', () => {
      const { load } = mount({ fromRecipeId: 'soup', claim: false });

      expect(load).not.toHaveBeenCalled();
    });

    it.each([
      ['an empty source id', { fromRecipeId: '' }],
      ['a draft being resumed', { fromRecipeId: 'soup', draftId: 'd1' }],
      ['a recipe being edited', { fromRecipeId: 'soup', editRecipeId: 'other' }],
    ])('does not start for %s', (_name, args) => {
      const { claimStart } = mount(args);

      expect(claimStart).not.toHaveBeenCalled();
    });

    it('does not seed again when the copy was already seeded by an edit', () => {
      const { onSeed } = mount(
        { editRecipeId: 'soup', fromRecipeId: 'soup' },
        { soup: { status: StoreStatus.Loaded, recipe: SOUP } },
      );

      expect(onSeed).toHaveBeenCalledTimes(1);
    });
  });
});
