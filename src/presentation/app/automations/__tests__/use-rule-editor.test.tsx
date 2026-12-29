/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
let mockCanGoBack = true;
const mockRouter = { back: jest.fn(), replace: jest.fn(), canGoBack: () => mockCanGoBack, push: jest.fn() };
let mockParams: { ruleId?: string } = {};
jest.mock('expo-router', () => ({
  useRouter: () => mockRouter,
  useLocalSearchParams: () => mockParams,
  useFocusEffect: (callback: () => void) => {
    jest.requireActual<typeof import('react')>('react').useEffect(callback, [callback]);
  },
}));
jest.mock('@presentation/base/feedback/show-toast', () => ({ showErrorToast: jest.fn(), showSuccessToast: jest.fn() }));

import { act } from 'react-test-renderer';
import { fail, ok } from '@core/result/result-helpers';
import { configureAutomationsStore } from '@application/instagram/automations-store';
import { ListDmRulesUseCase } from '@application/instagram/rules/list-dm-rules-use-case';
import { GetDmRuleUseCase } from '@application/instagram/rules/get-dm-rule-use-case';
import { SaveDmRuleUseCase } from '@application/instagram/rules/save-dm-rule-use-case';
import { SetDmRuleEnabledUseCase } from '@application/instagram/rules/set-dm-rule-enabled-use-case';
import { DeleteDmRuleUseCase } from '@application/instagram/rules/delete-dm-rule-use-case';
import { ListInstagramMediaUseCase } from '@application/instagram/rules/list-instagram-media-use-case';
import { ListDmSendsUseCase } from '@application/instagram/activity/list-dm-sends-use-case';
import { SearchRecipeGroupUseCase } from '@application/diary/foods/search/search-recipe-group-use-case';
import { fakeFoodCatalogRepository } from '@application/diary/foods/__fixtures__/food-fixtures';
import { connectionOf, dmRuleOf, fakeInstagramRepository } from '@application/instagram/__fixtures__/instagram-fixtures';
import { instagramStoreOf } from '@presentation/base/test-support/instagram-store-of';
import { NetworkFailure, NotFoundFailure } from '@core/failure';
import type { ApplicationStores } from '@application/di/application-stores';
import { renderComponent } from '@presentation/base/test-support/render-component';
import { useRuleEditor } from '@presentation/app/automations/edit/hooks/use-rule-editor';
import type { UseRuleEditorResult } from '@presentation/app/automations/edit/model/use-rule-editor-result';
import { EditorStep } from '@presentation/app/automations/edit/model/editor-step';
import { t } from '@presentation/i18n';
import { showErrorToast, showSuccessToast } from '@presentation/base/feedback/show-toast';
import { DmRuleLimits } from '@domain/instagram/dm/dm-rule-limits';

const setup = (connection = connectionOf(), ruleAnswer: Parameters<ReturnType<typeof fakeInstagramRepository>['getRule']['mockResolvedValue']>[0] | null = null) => {
  const repo = fakeInstagramRepository();
  repo.createRule.mockResolvedValue(ok(dmRuleOf()));
  repo.updateRule.mockResolvedValue(ok(dmRuleOf()));
  repo.getRule.mockResolvedValue(ruleAnswer ?? ok(dmRuleOf({ keywords: ['tarif'], publicReplyText: 'Sent 👌' })));
  const automationsStore = configureAutomationsStore({
    listRules: new ListDmRulesUseCase(repo),
    getRule: new GetDmRuleUseCase(repo),
    saveRule: new SaveDmRuleUseCase(repo),
    setEnabled: new SetDmRuleEnabledUseCase(repo),
    deleteRule: new DeleteDmRuleUseCase(repo),
    listMedia: new ListInstagramMediaUseCase(repo),
    listSends: new ListDmSendsUseCase(repo),
    searchMyRecipes: new SearchRecipeGroupUseCase(fakeFoodCatalogRepository()),
  });
  const hook: { current: UseRuleEditorResult | null } = { current: null };
  const Probe = (): null => {
    hook.current = useRuleEditor();
    return null;
  };
  renderComponent(<Probe />, { automationsStore, instagramStore: instagramStoreOf(connection).store } as unknown as Partial<ApplicationStores>);
  const vm = (): UseRuleEditorResult => {
    if (hook.current === null) throw new Error('not rendered');
    return hook.current;
  };
  return { repo, vm };
};

describe('useRuleEditor', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockParams = {};
    mockCanGoBack = true;
  });

  it('gates every step on what the server would accept, then creates the rule', async () => {
    const { repo, vm } = setup();
    expect(vm().step).toBe(EditorStep.Post);
    act(() => vm().next());
    expect(vm().step).toBe(EditorStep.Post);

    act(() => vm().setMedia('m1'));
    act(() => vm().next());
    expect(vm().step).toBe(EditorStep.Keywords);
    act(() => vm().addKeyword('x'.repeat(41)));
    expect(vm().keywordError).toBe(t().instagram.keywordInvalid);
    act(() => vm().addKeyword('  Tarif  Lütfen '));
    expect(vm().keywords.value).toEqual(['tarif lütfen']);
    act(() => vm().next());
    act(() => vm().setRecipe('rec1', 'Menemen', null));
    act(() => vm().next());
    expect(vm().step).toBe(EditorStep.Message);

    act(() => vm().setDmText('Hi {name}'));
    expect(vm().stepValid[EditorStep.Message]).toBe(false);
    act(() => vm().save());
    expect(repo.createRule).not.toHaveBeenCalled();

    act(() => vm().setDmText('Hi {name} {link}'));
    act(() => vm().setReplyOn(true));
    act(() => vm().setReplyText('   '));
    expect(vm().stepValid[EditorStep.Message]).toBe(false);
    act(() => vm().setReplyText('Sent it 👌'));
    await act(async () => vm().save());
    expect(repo.createRule).toHaveBeenCalledWith(
      expect.objectContaining({ mediaId: 'm1', keywords: ['tarif lütfen'], recipeId: 'rec1', dmText: 'Hi {name} {link}', publicReplyText: 'Sent it 👌' }),
    );
    expect(mockRouter.back).toHaveBeenCalled();
  });

  it('fills an existing rule once, keeps its post, and saves only through PATCH', async () => {
    mockParams = { ruleId: 'r1' };
    const { repo, vm } = setup();
    await act(async () => undefined);
    expect(vm().isLoading).toBe(false);
    expect(vm().step).toBe(EditorStep.Keywords);
    expect([vm().mediaId, vm().keywords.value, vm().replyOn]).toEqual(['m1', ['tarif'], true]);
    act(() => vm().setMedia('other'));
    expect(vm().mediaId).toBe('m1');
    act(() => vm().goTo(EditorStep.Message));
    await act(async () => vm().save());
    expect(repo.updateRule).toHaveBeenCalledWith('r1', expect.objectContaining({ keywords: ['tarif'], publicReplyText: 'Sent 👌' }));
    expect(repo.createRule).not.toHaveBeenCalled();
  });

  // A deleted rule's editor spun forever.
  it('shows a rule that cannot be opened as an error with Try again, not a spinner', async () => {
    mockParams = { ruleId: 'gone' };
    const { repo, vm } = setup(connectionOf(), fail(new NotFoundFailure('gone')));
    await act(async () => undefined);
    expect(vm().loadFailure).not.toBeNull();
    expect(vm().isLoading).toBe(false);
    act(() => vm().retryLoad());
    expect(repo.getRule).toHaveBeenCalledTimes(2);
  });

  it('sends the user to Automations when no Instagram account is linked', async () => {
    setup(connectionOf({ connected: false, status: null }));
    await act(async () => undefined);
    expect(mockRouter.replace).toHaveBeenCalledWith('/automations');
  });

  describe('keywords', () => {
    it('removes a keyword the user added, leaving the others', () => {
      const { vm } = setup();
      act(() => vm().addKeyword('tarif'));
      act(() => vm().addKeyword('malzeme'));
      act(() => vm().removeKeyword('tarif'));
      expect(vm().keywords.value).toEqual(['malzeme']);
    });

    it('says the list is full, not that the word is invalid, once the keyword limit is reached', () => {
      const { vm } = setup();
      for (let i = 0; i < DmRuleLimits.KeywordsMax; i += 1) act(() => vm().addKeyword(`word${i}`));
      const filled = vm().keywords.value.length;
      act(() => vm().addKeyword('one more'));
      expect(vm().keywords.value).toHaveLength(filled);
      expect(vm().keywordError).toBe(t().instagram.keywordsMax);
    });

    it('clears the error and the input after a valid keyword, and the error as soon as the user types again', () => {
      const { vm } = setup();
      act(() => vm().addKeyword(''));
      expect(vm().keywordError).toBe(t().instagram.keywordInvalid);
      act(() => vm().setKeywordInput('t'));
      expect(vm().keywordError).toBeNull();
      act(() => vm().addKeyword('tarif'));
      expect([vm().keywordInput, vm().keywordError]).toEqual(['', null]);
    });
  });

  describe('navigating the steps', () => {
    it('back on the first step of a new rule leaves the editor', () => {
      const { vm } = setup();
      act(() => vm().back());
      expect(mockRouter.back).toHaveBeenCalled();
    });

    it('back leaves through the Automations route when there is no history to go back to', () => {
      mockCanGoBack = false;
      const { vm } = setup();
      act(() => vm().close());
      expect(mockRouter.replace).toHaveBeenCalledWith('/automations');
      expect(mockRouter.back).not.toHaveBeenCalled();
    });

    it('back from the keywords step of a new rule returns to the post step, but an existing rule leaves (its post is fixed)', async () => {
      const fresh = setup();
      act(() => fresh.vm().setMedia('m1'));
      act(() => fresh.vm().next());
      act(() => fresh.vm().back());
      expect(fresh.vm().step).toBe(EditorStep.Post);
      expect(mockRouter.back).not.toHaveBeenCalled();

      mockParams = { ruleId: 'r1' };
      const edit = setup();
      await act(async () => undefined);
      act(() => edit.vm().back());
      expect(mockRouter.back).toHaveBeenCalledTimes(1);
    });

    it('does not jump forward past an invalid step, but may always jump back', () => {
      const { vm } = setup();
      act(() => vm().goTo(EditorStep.Message));
      expect(vm().step).toBe(EditorStep.Post);
      act(() => vm().setMedia('m1'));
      act(() => vm().next());
      act(() => vm().goTo(EditorStep.Post));
      expect(vm().step).toBe(EditorStep.Post);
    });

    it('next does nothing on the last step', () => {
      const { vm } = setup();
      act(() => vm().setMedia('m1'));
      act(() => vm().addKeyword('tarif'));
      act(() => vm().setRecipe('rec1', 'Menemen', null));
      act(() => vm().goTo(EditorStep.Message));
      act(() => vm().next());
      expect(vm().step).toBe(EditorStep.Message);
    });
  });

  describe('opening an existing rule', () => {
    it('falls back to the recipe id as its name and the default reply when the rule carries neither', async () => {
      mockParams = { ruleId: 'r1' };
      const { vm } = setup(connectionOf(), ok(dmRuleOf({ recipe: null, publicReplyText: null })));
      await act(async () => undefined);
      expect([vm().recipeName, vm().recipeImage, vm().replyOn, vm().replyText]).toEqual(['rec1', null, false, t().instagram.defaultReply]);
    });

    it('an empty ruleId param is a new rule, not an edit', () => {
      mockParams = { ruleId: '' };
      const { repo, vm } = setup();
      expect([vm().isEdit, vm().step]).toEqual([false, EditorStep.Post]);
      expect(repo.getRule).not.toHaveBeenCalled();
    });

    it('retryLoad on a new rule asks the server for nothing', () => {
      const { repo, vm } = setup();
      act(() => vm().retryLoad());
      expect(repo.getRule).not.toHaveBeenCalled();
    });
  });

  describe('saving and deleting', () => {
    it('does not send a rule that has a post and keywords but no recipe', async () => {
      const { repo, vm } = setup();
      act(() => vm().setMedia('m1'));
      act(() => vm().addKeyword('tarif'));
      await act(async () => vm().save());
      expect(repo.createRule).not.toHaveBeenCalled();
    });

    it('keeps the editor open and shows the failure when the server refuses the save', async () => {
      mockParams = { ruleId: 'r1' };
      const { repo, vm } = setup();
      await act(async () => undefined);
      const failure = new NetworkFailure('offline');
      repo.updateRule.mockResolvedValueOnce(fail(failure));
      await act(async () => vm().save());
      expect(showErrorToast).toHaveBeenCalledWith(failure);
      expect(mockRouter.back).not.toHaveBeenCalled();
      expect(vm().isSaving).toBe(false);
    });

    it('ignores a second Save tap while the first is still in flight', async () => {
      mockParams = { ruleId: 'r1' };
      const { repo, vm } = setup();
      await act(async () => undefined);
      act(() => {
        vm().save();
      });
      act(() => {
        vm().save();
      });
      await act(async () => undefined);
      expect(repo.updateRule).toHaveBeenCalledTimes(1);
      expect(showSuccessToast).toHaveBeenCalledTimes(1);
    });

    it('opens and closes the delete confirmation without deleting', async () => {
      mockParams = { ruleId: 'r1' };
      const { repo, vm } = setup();
      await act(async () => undefined);
      act(() => vm().openDelete());
      expect(vm().isDeleteOpen).toBe(true);
      act(() => vm().closeDelete());
      expect(vm().isDeleteOpen).toBe(false);
      expect(repo.deleteRule).not.toHaveBeenCalled();
    });

    it('deletes the rule, confirms with a toast and returns to the Automations list', async () => {
      mockParams = { ruleId: 'r1' };
      const { repo, vm } = setup();
      await act(async () => undefined);
      act(() => vm().openDelete());
      await act(async () => vm().confirmDelete());
      expect(repo.deleteRule).toHaveBeenCalledWith('r1');
      expect(showSuccessToast).toHaveBeenCalledWith(t().instagram.deleted);
      expect(mockRouter.replace).toHaveBeenCalledWith('/automations');
      expect(vm().isDeleteOpen).toBe(false);
    });

    it('closes the confirmation and shows the failure when the delete is refused, staying on the editor', async () => {
      mockParams = { ruleId: 'r1' };
      const { repo, vm } = setup();
      await act(async () => undefined);
      const failure = new NetworkFailure('offline');
      repo.deleteRule.mockResolvedValueOnce(fail(failure));
      act(() => vm().openDelete());
      await act(async () => vm().confirmDelete());
      expect(showErrorToast).toHaveBeenCalledWith(failure);
      expect(mockRouter.replace).not.toHaveBeenCalledWith('/automations');
      expect(vm().isDeleteOpen).toBe(false);
    });

    it('confirming a delete on a rule that was never saved does nothing', async () => {
      const { repo, vm } = setup();
      await act(async () => vm().confirmDelete());
      expect(repo.deleteRule).not.toHaveBeenCalled();
    });
  });
});
