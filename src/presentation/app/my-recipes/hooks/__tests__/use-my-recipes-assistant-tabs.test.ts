/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
const mockListRows = jest.fn();
jest.mock('@presentation/base/hooks/assistant/actions/use-assistant-list-recipe-actions', () => ({
  useAssistantListRecipeActions: (rows: unknown) => mockListRows(rows),
}));
jest.mock('@presentation/app/my-recipes/hooks/use-assistant-my-recipes-actions', () => ({ useAssistantMyRecipesActions: jest.fn() }));

import { act } from 'react-test-renderer';
import type { RecipeDraft } from '@domain/drafts/recipe-draft';
import { recipeSummaryOf } from '@application/__fixtures__/recipe-summary-of';
import { ListState } from '@presentation/base/hooks/assistant/args/describing/list-state';
import { renderAssistantHook } from '@presentation/base/test-support/render-assistant-hook';
import { TabType } from '@presentation/app/my-recipes/model/tab-type';
import { useMyRecipesAssistant } from '@presentation/app/my-recipes/hooks/use-my-recipes-assistant';

const ITEMS = [recipeSummaryOf('r1', 'Mercimek Çorbası'), recipeSummaryOf('r2', 'Menemen')];
const DRAFTS = [{ id: 'd1', prompt: 'chicken', snapshot: { name: 'Yogurt chicken' } }] as unknown as RecipeDraft[];

const mount = (tab: TabType) => {
  const deleteDraft = jest.fn(async (_id: string) => undefined);
  const result: { current: ReturnType<typeof useMyRecipesAssistant> | null } = { current: null };
  const handle = renderAssistantHook(() => {
    result.current = useMyRecipesAssistant({
      tab,
      items: ITEMS,
      drafts: DRAFTS,
      tabListState: ListState.Ready,
      isTabSettled: true,
      setTab: jest.fn(),
      openRecipe: jest.fn(),
      openDraft: jest.fn(),
      deleteDraft,
      onRefresh: jest.fn(),
    });
  });
  return { ...handle, deleteDraft, hook: () => result.current };
};

describe('useMyRecipesAssistant by tab', () => {
  beforeEach(() => jest.clearAllMocks());

  it.each([TabType.Saved, TabType.Liked, TabType.Created])('tells the model the recipe names on the %s tab', (tab) => {
    const { registry } = mount(tab);

    expect(registry.screenContext).toContain('Mercimek Çorbası');
    expect(registry.screenReading).toContain('Menemen');
    expect(registry.screenContext).not.toContain('Yogurt chicken');
  });

  it('tells the model the draft names on the drafts tab, and gives the recipe actions no rows to act on', () => {
    const { registry } = mount(TabType.Drafts);

    expect(registry.screenContext).toContain('Yogurt chicken');
    expect(registry.screenReading).toContain('Yogurt chicken');
    expect(registry.screenContext).not.toContain('Menemen');
    expect(mockListRows).toHaveBeenCalledWith([]);
  });

  it('lets the recipe actions act on the rows of a recipe tab', () => {
    mount(TabType.Created);

    expect(mockListRows).toHaveBeenCalledWith(ITEMS);
  });

  describe('deleting a draft by asking', () => {
    it('deletes the draft that was asked about once confirmed, and stops pending', () => {
      const { hook, deleteDraft } = mount(TabType.Drafts);

      act(() => hook()?.requestDraftDelete('d1'));
      expect(hook()?.isDraftDeletePending).toBe(true);
      act(() => hook()?.confirmDraftDelete());

      expect(deleteDraft).toHaveBeenCalledWith('d1');
      expect(hook()?.isDraftDeletePending).toBe(false);
    });

    it('deletes nothing when confirmed with no draft asked about', () => {
      const { hook, deleteDraft } = mount(TabType.Drafts);

      act(() => hook()?.confirmDraftDelete());

      expect(deleteDraft).not.toHaveBeenCalled();
    });

    it('keeps the draft on cancel', () => {
      const { hook, deleteDraft } = mount(TabType.Drafts);
      act(() => hook()?.requestDraftDelete('d1'));

      act(() => hook()?.cancelDraftDelete());

      expect(deleteDraft).not.toHaveBeenCalled();
      expect(hook()?.isDraftDeletePending).toBe(false);
    });
  });
});
