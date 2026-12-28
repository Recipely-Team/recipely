import { cookingSessionStore } from '@application/recipes/cooking/cooking-session-store';
import { cookingCardLink } from '@presentation/navigation/cooking-card-link';
import { cookingCardRoute } from '@presentation/navigation/cooking-card-route';

jest.mock('expo-linking', () => ({ createURL: (path: string) => `recipely://${path}` }));

const open = (recipeId: string): void =>
  cookingSessionStore.getState().show({ recipeId, recipeName: 'Pilaf', steps: ['Wash', 'Cook'], stepIndex: 1 });

describe('cookingCardRoute', () => {
  beforeEach(() => cookingSessionStore.setState({ session: null }));

  it('opens cooking mode at the step the card shows after the app was closed', () => {
    expect(cookingCardRoute(`${cookingCardLink('a b')}?step=2`)).toBe('/recipes/a%20b/cook?step=2');
    expect(cookingCardRoute('recipely-dev://cooking/pilaf?step=2')).toBe('/recipes/pilaf/cook?step=2');
  });

  it('stays put while cooking mode is open, instead of stacking a second one', () => {
    open('pilaf');

    expect(cookingCardRoute('recipely://cooking/pilaf?step=2')).toBe('');
    expect(cookingCardRoute('recipely://cooking/soup?step=2')).toBe('/recipes/soup/cook?step=2');
  });

  it('opens the recipe when the card only had a timer', () => {
    expect(cookingCardRoute(cookingCardLink('pilaf'))).toBe('/recipes/pilaf');
  });

  it('leaves every other link alone', () => {
    expect(cookingCardRoute('/recipes/cooking')).toBeNull();
    expect(cookingCardRoute('https://recipely.net/recipes/cooking/x')).toBeNull();
    expect(cookingCardRoute('recipely://cooking')).toBeNull();
  });
});
