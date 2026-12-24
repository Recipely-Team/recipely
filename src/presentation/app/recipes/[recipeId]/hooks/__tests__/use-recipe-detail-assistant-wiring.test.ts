/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
const mockActions = jest.fn();
const mockConfirmations: { open: boolean; onConfirm: () => void; onCancel: () => void }[] = [];
let mockScroll: (direction: string) => boolean = () => false;
const mockMove = jest.fn(() => true);
const mockTimers = { startTimer: jest.fn(), pauseTimer: jest.fn(), resumeTimer: jest.fn(), stopTimer: jest.fn() };
jest.mock('@presentation/base/hooks/assistant/actions/use-assistant-recipe-actions', () => ({ useAssistantRecipeActions: (args: unknown) => mockActions(args) }));
jest.mock('@presentation/base/hooks/assistant/actions/collections/use-assistant-save-to-collection', () => ({ useAssistantSaveToCollection: jest.fn() }));
jest.mock('@presentation/base/hooks/assistant/actions/use-assistant-confirmation', () => ({
  useAssistantConfirmation: (open: boolean, onConfirm: () => void, onCancel: () => void) => mockConfirmations.push({ open, onConfirm, onCancel }),
}));
jest.mock('@presentation/base/hooks/assistant/actions/use-assistant-scroll', () => ({ useAssistantScroll: (scroll: (direction: string) => boolean) => { mockScroll = scroll; } }));
jest.mock('@presentation/base/hooks/assistant/args/scrolling/move-scroll-to', () => ({ moveScrollTo: (...args: unknown[]) => mockMove(...(args as [])) }));
jest.mock('@presentation/base/timers/timer-controls', () => ({
  startTimer: (...args: unknown[]) => mockTimers.startTimer(...args),
  pauseTimer: (...args: unknown[]) => mockTimers.pauseTimer(...args),
  resumeTimer: (...args: unknown[]) => mockTimers.resumeTimer(...args),
  stopTimer: (...args: unknown[]) => mockTimers.stopTimer(...args),
}));

import type { NativeScrollEvent, NativeSyntheticEvent, ScrollViewInstance } from 'react-native';
import { act } from 'react-test-renderer';
import { recipeEntityOf } from '@application/__fixtures__/recipe-entity-of';
import { renderHookIn } from '@presentation/base/test-support/render-hook';
import { cookTimerId } from '@presentation/app/recipes/[recipeId]/model/cook-timer-slot';
import type { UseRecipeDetailResult } from '@presentation/app/recipes/[recipeId]/model/use-recipe-detail-result';
import { useRecipeDetailAssistant } from '@presentation/app/recipes/[recipeId]/hooks/use-recipe-detail-assistant';

const recipe = recipeEntityOf({ id: 'soup', name: 'Mercimek Çorbası' });

const vmOf = (overrides: Partial<UseRecipeDetailResult> = {}): UseRecipeDetailResult =>
  ({
    recipeId: 'soup',
    recipe,
    commentState: undefined,
    isOwner: false,
    showDeleteSheet: false,
    shareOpen: false,
    promptVisible: false,
    onToggleSave: jest.fn(),
    onConfirmDelete: jest.fn(),
    onCloseDelete: jest.fn(),
    checkedIngredients: {},
    completedSteps: [],
    ...overrides,
  }) as unknown as UseRecipeDetailResult;

const mount = (vm: UseRecipeDetailResult) => {
  const ref = { current: { scrollTo: jest.fn() } as unknown as ScrollViewInstance };
  const hook = renderHookIn(() => useRecipeDetailAssistant(vm, ref));
  return { hook, ref };
};

const lastActionArgs = () => mockActions.mock.calls.at(-1)?.[0] as Record<string, unknown> & {
  onStartCookTimer: () => void;
  onPauseTimer: () => void;
  onResumeTimer: () => void;
  onStopTimer: () => void;
  onRequestUnsave: () => void;
  comments: string[];
  cookTimeMinutes: number;
  recipeName: string;
};

describe('useRecipeDetailAssistant', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockConfirmations.length = 0;
  });

  describe('the cook timer', () => {
    it('starts, pauses, resumes and stops the timer of this recipe, named after it', () => {
      mount(vmOf());
      const args = lastActionArgs();

      args.onStartCookTimer();
      args.onPauseTimer();
      args.onResumeTimer();
      args.onStopTimer();

      const id = cookTimerId('soup');
      expect(mockTimers.startTimer).toHaveBeenCalledWith(id, 'soup', 'Mercimek Çorbası', recipe.cookTimeMinutes);
      expect(mockTimers.pauseTimer).toHaveBeenCalledWith(id);
      expect(mockTimers.resumeTimer).toHaveBeenCalledWith(id);
      expect(mockTimers.stopTimer).toHaveBeenCalledWith(id);
    });

    it('starts a zero-minute timer with no name while the recipe has not loaded', () => {
      mount(vmOf({ recipe: undefined as never }));
      const args = lastActionArgs();

      args.onStartCookTimer();

      expect(mockTimers.startTimer).toHaveBeenCalledWith(cookTimerId('soup'), 'soup', '', 0);
      expect(args.comments).toEqual([]);
    });
  });

  it('gives the assistant the comments as "author: text"', () => {
    const comment = { authorDisplayName: 'Ayşe', body: 'Harika!' };
    mount(vmOf({ commentState: { items: [{ comment }] } as never }));

    expect(lastActionArgs().comments).toEqual(['Ayşe: Harika!']);
  });

  describe('scrolling by voice', () => {
    it('scrolls from where the user left off, once the page reported its offset', () => {
      const { hook, ref } = mount(vmOf());
      act(() => hook.current.onScroll({ nativeEvent: { contentOffset: { x: 0, y: 400 } } } as NativeSyntheticEvent<NativeScrollEvent>));

      const wasMoved = mockScroll('down');

      expect(wasMoved).toBe(true);
      expect(mockMove).toHaveBeenCalledWith(ref.current, expect.any(Number));
      const target = (mockMove.mock.calls[0] as unknown as [unknown, number])[1];
      expect(target).toBeGreaterThan(400);
    });
  });

  describe('removing a saved recipe by asking', () => {
    it('asks first, and unsaves only once confirmed', () => {
      const vm = vmOf();
      const { hook } = mount(vm);

      act(() => lastActionArgs().onRequestUnsave());
      expect(hook.current.unsavePending).toBe(true);
      act(() => hook.current.confirmUnsave());

      expect(vm.onToggleSave).toHaveBeenCalledTimes(1);
      expect(hook.current.unsavePending).toBe(false);
    });

    it('keeps the recipe saved when the user cancels', () => {
      const vm = vmOf();
      const { hook } = mount(vm);
      act(() => lastActionArgs().onRequestUnsave());

      act(() => hook.current.cancelUnsave());

      expect(vm.onToggleSave).not.toHaveBeenCalled();
      expect(hook.current.unsavePending).toBe(false);
    });

    it.each([
      ['the delete sheet', { showDeleteSheet: true }],
      ['the share sheet', { shareOpen: true }],
      ['the sign-in prompt', { promptVisible: true }],
    ])('does not listen for the unsave answer while %s is open', (_name, over) => {
      mount(vmOf(over as Partial<UseRecipeDetailResult>));
      act(() => lastActionArgs().onRequestUnsave());

      const unsaveListener = mockConfirmations.at(-1);

      expect(unsaveListener?.open).toBe(false);
    });
  });

  it('lets a spoken answer confirm or cancel the delete sheet', () => {
    const vm = vmOf({ showDeleteSheet: true });
    mount(vm);

    const deleteListener = mockConfirmations[0];

    expect(deleteListener?.open).toBe(true);
    deleteListener?.onConfirm();
    expect(vm.onConfirmDelete).toHaveBeenCalled();
    deleteListener?.onCancel();
    expect(vm.onCloseDelete).toHaveBeenCalled();
  });
});
