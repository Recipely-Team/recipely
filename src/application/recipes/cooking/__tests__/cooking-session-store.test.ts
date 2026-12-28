import { cookingSessionStore } from '@application/recipes/cooking/cooking-session-store';

const PILAF = { recipeId: 'pilaf', recipeName: 'Pilaf', steps: ['Wash', 'Cook'], stepIndex: 0 };

describe('cookingSessionStore', () => {
  beforeEach(() => cookingSessionStore.setState({ session: null }));

  it('moves the open recipe to a step taken elsewhere', () => {
    cookingSessionStore.getState().show(PILAF);

    cookingSessionStore.getState().moveTo('pilaf', 1);

    expect(cookingSessionStore.getState().session).toEqual({ ...PILAF, stepIndex: 1 });
  });

  it('ignores a step of a recipe that is not open, and the step it is already on', () => {
    cookingSessionStore.getState().moveTo('pilaf', 1);
    expect(cookingSessionStore.getState().session).toBeNull();

    cookingSessionStore.getState().show(PILAF);
    cookingSessionStore.getState().moveTo('soup', 1);
    cookingSessionStore.getState().moveTo('pilaf', 0);
    expect(cookingSessionStore.getState().session).toBe(PILAF);
  });

  it('closes only its own recipe: the next cooking screen may already be open', () => {
    cookingSessionStore.getState().show(PILAF);

    cookingSessionStore.getState().close('soup');
    expect(cookingSessionStore.getState().session).toBe(PILAF);

    cookingSessionStore.getState().close('pilaf');
    expect(cookingSessionStore.getState().session).toBeNull();
  });
});
