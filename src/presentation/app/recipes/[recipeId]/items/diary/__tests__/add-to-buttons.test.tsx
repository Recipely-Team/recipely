/** "Add to diary" and "Add to plan" under a recipe: hidden when they cannot work, otherwise one tap to their sheet. */
/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
const mockDiary = { current: null as unknown };
const mockPlan = { current: null as unknown };
jest.mock('@presentation/app/recipes/[recipeId]/hooks/use-add-to-diary', () => ({ useAddToDiary: () => mockDiary.current }));
jest.mock('@presentation/app/recipes/[recipeId]/hooks/use-add-to-plan', () => ({ useAddToPlan: () => mockPlan.current }));
jest.mock('@presentation/base/widgets/diary/add-food/add-food-sheet', () => ({ AddFoodSheet: (): null => null }));
jest.mock('@presentation/base/widgets/meal-plan/add-to-plan-sheet', () => ({ AddToPlanSheet: (): null => null }));
jest.mock('@presentation/base/widgets/sheets/sign-in-prompt-sheet', () => ({ SignInPromptSheet: (): null => null }));

import { recipeEntityOf } from '@application/__fixtures__/recipe-entity-of';
import { AddToDiaryButton } from '@presentation/app/recipes/[recipeId]/items/diary/add-to-diary-button';
import { AddToPlanButton } from '@presentation/app/recipes/[recipeId]/items/diary/add-to-plan-button';
import { flatStyle } from '@presentation/base/test-support/flat-style';
import { pressByText, renderComponent, resolvePressStyles, textContent } from '@presentation/base/test-support/render-component';
import { opacities } from '@presentation/base/theme';
import { t } from '@presentation/i18n';

const sheetModel = (open = jest.fn()): Record<string, unknown> => ({
  request: null,
  open,
  close: jest.fn(),
  openDiary: jest.fn(),
  openPlan: jest.fn(),
  promptVisible: false,
  promptMessage: undefined,
  closePrompt: jest.fn(),
  goToSignIn: jest.fn(),
});

describe('AddToDiaryButton', () => {
  const recipe = recipeEntityOf();

  it('draws nothing for a recipe without calories', () => {
    mockDiary.current = { ...sheetModel(), food: null };
    const { root } = renderComponent(<AddToDiaryButton recipe={recipe} inCard={false} />);

    expect(textContent(root)).toHaveLength(0);
  });

  it.each([[true], [false]])('opens the add-food sheet on tap (inside the nutrition card: %s)', (inCard) => {
    const open = jest.fn();
    mockDiary.current = { ...sheetModel(open), food: { name: 'Menemen' } };
    const { root } = renderComponent(<AddToDiaryButton recipe={recipe} inCard={inCard} />);

    pressByText(root, t().diary.addToDiary);

    expect(open).toHaveBeenCalledTimes(1);
    const [pressed] = resolvePressStyles(root, { pressed: true });
    expect(flatStyle(pressed).opacity).toBe(opacities.pressedSubtle);
  });
});

describe('AddToPlanButton', () => {
  const recipe = recipeEntityOf();

  it('is hidden while the meal planner flag is off', () => {
    mockPlan.current = { ...sheetModel(), enabled: false };
    const { root } = renderComponent(<AddToPlanButton recipe={recipe} inCard={false} />);

    expect(textContent(root)).toHaveLength(0);
  });

  it.each([[true], [false]])('opens the plan sheet on tap (in the sidebar: %s)', (inCard) => {
    const open = jest.fn();
    mockPlan.current = { ...sheetModel(open), enabled: true };
    const { root } = renderComponent(<AddToPlanButton recipe={recipe} inCard={inCard} />);

    pressByText(root, t().mealPlan.addToPlan);

    expect(open).toHaveBeenCalledTimes(1);
    const [pressed] = resolvePressStyles(root, { pressed: true });
    expect(flatStyle(pressed).opacity).toBe(opacities.pressedSubtle);
  });
});
