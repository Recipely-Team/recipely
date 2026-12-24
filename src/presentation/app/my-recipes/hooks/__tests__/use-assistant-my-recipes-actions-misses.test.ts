import { AssistantAction } from '@domain/assistant/actions/assistant-action-type';
import { AssistantActionError } from '@domain/assistant/actions/assistant-action-error';
import type { RecipeDraft } from '@domain/drafts/recipe-draft';
import type { RecipeSummaryEntity } from '@domain/recipes/recipe-summary-entity';
import { renderAssistantHook } from '@presentation/base/test-support/render-assistant-hook';
import { TabType } from '@presentation/app/my-recipes/model/tab-type';
import { useAssistantMyRecipesActions } from '@presentation/app/my-recipes/hooks/use-assistant-my-recipes-actions';

const ITEMS = [{ id: 'r1', name: 'Mercimek Çorbası' }] as RecipeSummaryEntity[];
const DRAFTS = [{ id: 'd1', prompt: 'tavuk', snapshot: { name: 'Yoğurtlu Tavuk' } }] as RecipeDraft[];

const mount = () => {
  const spies = { onSwitchTab: jest.fn(), onOpenRecipe: jest.fn(), onOpenDraft: jest.fn(), onRequestDeleteDraft: jest.fn(), onRefresh: jest.fn() };
  const { registry } = renderAssistantHook(() =>
    useAssistantMyRecipesActions({ tab: TabType.Created, items: ITEMS, drafts: DRAFTS, isTabSettled: true, ...spies }),
  );
  return { registry, spies };
};

describe('useAssistantMyRecipesActions when nothing matches', () => {
  it('says the tab is unknown, and stays put, when no tab was named', async () => {
    const { registry, spies } = mount();

    expect(await registry.run(AssistantAction.SwitchTab)).toEqual({ ok: false, error: AssistantActionError.UnknownTab });
    expect(spies.onSwitchTab).not.toHaveBeenCalled();
  });

  it('opens nothing when the recipe is not in this list', async () => {
    const { registry, spies } = mount();

    expect(await registry.run(AssistantAction.OpenRecipe, 'pizza')).toMatchObject({ ok: false });
    expect(spies.onOpenRecipe).not.toHaveBeenCalled();
  });

  it.each([
    [AssistantAction.OpenDraft, 'onOpenDraft'],
    [AssistantAction.DeleteDraft, 'onRequestDeleteDraft'],
  ] as const)('says not_found for a %s that names no draft', async (action, spy) => {
    const { registry, spies } = mount();

    expect(await registry.run(action, 'pizza')).toMatchObject({ ok: false, error: AssistantActionError.NotFound });
    expect(spies[spy]).not.toHaveBeenCalled();
  });
});
