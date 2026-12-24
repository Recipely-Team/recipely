import { act } from 'react-test-renderer';
import { createStore } from 'zustand/vanilla';
import { AssistantAction } from '@domain/assistant/actions/assistant-action-type';
import type { ApplicationStores } from '@application/di/application-stores';
import { emptyFilters } from '@presentation/app/recipes/model/filtering/ui-filter-defaults';
import type { UiFilters } from '@presentation/app/recipes/model/filtering/ui-filters';
import { SortKey } from '@presentation/app/recipes/model/sorting/sort-key';
import { renderAssistantHook } from '@presentation/base/test-support/render-assistant-hook';
import { t } from '@presentation/i18n';
import { Difficulty } from '@domain/recipes/difficulty';
import { difficultyLabel } from '@presentation/base/taxonomy/difficulty-label';
import { useAssistantFeedActions } from '@presentation/app/recipes/hooks/use-assistant-feed-actions';

const CUISINES = [{ key: 'italian', name: 'İtalyan', emoji: '' }];
const CATEGORIES = [{ key: 'soup', name: 'Çorba', emoji: '' }];

const mount = (filters: UiFilters = emptyFilters, isCatalogueLoaded = true) => {
  const spies = {
    onToggleCuisineQuick: jest.fn(),
    onToggleCategory: jest.fn(),
    onDifficultyChange: jest.fn(),
    onSetMaxTime: jest.fn(),
    onRemoveCategory: jest.fn(),
    onRemoveDifficulty: jest.fn(),
    onRemoveMaxTime: jest.fn(),
    onClearSearch: jest.fn(),
    onClearAllFilters: jest.fn(),
    onChangeSort: jest.fn(),
    onRefresh: jest.fn(),
  };
  const taxonomyStore = createStore(() => ({ cuisines: isCatalogueLoaded ? CUISINES : [], categories: isCatalogueLoaded ? CATEGORIES : [] }));
  const handle = renderAssistantHook(() => useAssistantFeedActions({ filters, ...spies }), { taxonomyStore } as unknown as Partial<ApplicationStores>);
  const run = (action: string, arg?: string) => act(async () => handle.registry.run(action, arg));
  return { ...handle, spies, run };
};

describe('useAssistantFeedActions edge cases', () => {
  describe.each([[AssistantAction.AddFilter], [AssistantAction.RemoveFilter]])('%s', (action) => {
    it('asks for kind=value when the argument is not one', async () => {
      const { run } = mount();

      expect(await run(action, 'italian')).toMatchObject({ ok: false, error: 'expected_kind_equals_value' });
    });

    it('refuses a filter kind the feed does not have', async () => {
      const { run } = mount();

      expect(await run(action, 'colour=red')).toMatchObject({ ok: false, error: 'unknown_filter' });
    });

    it('names the unknown cuisine, or says the catalogue is not loaded yet', async () => {
      expect(await mount().run(action, 'cuisine=klingon')).toMatchObject({ ok: false, error: 'unknown_cuisine' });
      expect(await mount(emptyFilters, false).run(action, 'cuisine=klingon')).toMatchObject({ ok: false, error: 'not_ready' });
    });

    it('names the unknown category, or says the catalogue is not loaded yet', async () => {
      expect(await mount().run(action, 'category=moon dust')).toMatchObject({ ok: false, error: 'unknown_category' });
      expect(await mount(emptyFilters, false).run(action, 'category=moon dust')).toMatchObject({ ok: false, error: 'not_ready' });
    });

    it('refuses a difficulty that is not one', async () => {
      const { run } = mount();

      expect(await run(action, 'difficulty=impossible')).toMatchObject({ ok: false, error: 'unknown_difficulty' });
    });
  });

  describe('addFilter', () => {
    it('does not toggle a category that is already on, so "add" can never switch it off', async () => {
      const { run, spies } = mount({ ...emptyFilters, categories: ['soup'] });

      const result = await run(AssistantAction.AddFilter, 'category=Çorba');

      expect(result).toMatchObject({ ok: true, n: { category: 1 } });
      expect(spies.onToggleCategory).not.toHaveBeenCalled();
    });

    it('does not toggle a cuisine that is already on', async () => {
      const { run, spies } = mount({ ...emptyFilters, cuisines: ['italian'] });

      await run(AssistantAction.AddFilter, 'cuisine=italian');

      expect(spies.onToggleCuisineQuick).not.toHaveBeenCalled();
    });

    it('adds a category and reports one more', async () => {
      const { run, spies } = mount();

      const result = await run(AssistantAction.AddFilter, 'category=çorba');

      expect(spies.onToggleCategory).toHaveBeenCalledWith('soup');
      expect(result).toMatchObject({ ok: true, n: { category: 1 } });
    });

    it('sets a time limit, and refuses one that is not a number', async () => {
      const { run, spies } = mount();

      await run(AssistantAction.AddFilter, 'maxTime=30');

      expect(spies.onSetMaxTime).toHaveBeenCalledWith(30);
      expect(await run(AssistantAction.AddFilter, 'maxTime=soon')).toMatchObject({ ok: false, error: 'not_a_number' });
    });

    it('accepts a difficulty by its translated name', async () => {
      const { run, spies } = mount();

      await run(AssistantAction.AddFilter, `difficulty=${difficultyLabel(t(), Difficulty.Easy)}`);

      expect(spies.onDifficultyChange).toHaveBeenCalledWith(Difficulty.Easy);
    });
  });

  describe('removeFilter', () => {
    it('says a cuisine that was not applied was not applied', async () => {
      const { run, spies } = mount();

      expect(await run(AssistantAction.RemoveFilter, 'cuisine=italian')).toMatchObject({ ok: false, error: 'not_applied' });
      expect(spies.onToggleCuisineQuick).not.toHaveBeenCalled();
    });

    it('removes an applied cuisine and reports one fewer', async () => {
      const { run, spies } = mount({ ...emptyFilters, cuisines: ['italian'] });

      const result = await run(AssistantAction.RemoveFilter, 'cuisine=italian');

      expect(spies.onToggleCuisineQuick).toHaveBeenCalledWith('italian');
      expect(result).toMatchObject({ ok: true, n: { cuisine: 0 } });
    });

    it('removes the category, the difficulty, the time limit and the search', async () => {
      const { run, spies } = mount({ ...emptyFilters, categories: ['soup'] });

      await run(AssistantAction.RemoveFilter, 'category=soup');
      await run(AssistantAction.RemoveFilter, `difficulty=${Difficulty.Easy}`);
      await run(AssistantAction.RemoveFilter, 'maxTime=any');
      await run(AssistantAction.RemoveFilter, 'search=whatever');

      expect(spies.onRemoveCategory).toHaveBeenCalledWith('soup');
      expect(spies.onRemoveDifficulty).toHaveBeenCalledWith(Difficulty.Easy);
      expect(spies.onRemoveMaxTime).toHaveBeenCalled();
      expect(spies.onClearSearch).toHaveBeenCalled();
    });
  });

  describe('sort', () => {
    it('sorts by the key in any spelling', async () => {
      const { run, spies } = mount();

      await run(AssistantAction.Sort, 'Most Liked');

      expect(spies.onChangeSort).toHaveBeenCalledWith(SortKey.MostLiked);
    });

    it('sorts by the name shown on the sort chip', async () => {
      const { run, spies } = mount();

      await run(AssistantAction.Sort, t().recipes.sortTime);

      expect(spies.onChangeSort).toHaveBeenCalledWith(SortKey.Time);
    });

    it.each([[undefined], ['by colour']])('refuses a sort order of %p', async (arg) => {
      const { run, spies } = mount();

      expect(await run(AssistantAction.Sort, arg)).toMatchObject({ ok: false, error: 'unknown_sort' });
      expect(spies.onChangeSort).not.toHaveBeenCalled();
    });
  });
});
