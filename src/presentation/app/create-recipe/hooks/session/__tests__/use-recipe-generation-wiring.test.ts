/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
const mockRouter = { push: jest.fn(), replace: jest.fn() };
jest.mock('expo-router', () => ({ useRouter: () => mockRouter, useLocalSearchParams: () => ({}) }));
jest.mock('@presentation/base/feedback/show-toast', () => ({ showDangerToast: jest.fn(), showErrorToast: jest.fn() }));
jest.mock('@presentation/app/create-recipe/hooks/session/use-draft-resume', () => ({ useDraftResume: jest.fn() }));
const mockSeed: { current: { claimStart: () => boolean; onSeed: (r: unknown, opened: string | null) => void } | null } = { current: null };
jest.mock('@presentation/app/create-recipe/hooks/session/use-editable-seed', () => ({
  useEditableSeed: (args: never) => {
    mockSeed.current = args;
  },
}));
jest.mock('@presentation/app/create-recipe/hooks/session/use-generation-ticker', () => ({ useGenerationTicker: () => 0 }));
jest.mock('@presentation/app/create-recipe/hooks/session/use-draft-autosave', () => ({ useDraftAutosave: () => ({ cancel: jest.fn(), flush: jest.fn() }) }));
jest.mock('@presentation/app/create-recipe/hooks/session/use-refine-proposal', () => ({
  useRefineProposal: () => ({ proposal: null, onSubmitRefine: jest.fn(), onAcceptProposal: jest.fn(), onRejectProposal: jest.fn() }),
}));
jest.mock('@presentation/app/create-recipe/hooks/session/use-create-exit', () => ({
  useCreateExit: () => ({ markSaved: jest.fn(), onClose: jest.fn(), isExitOpen: false, onGenerateAnother: jest.fn(), onSaveDraftAndExit: jest.fn(), onDiscardAndExit: jest.fn(), onKeepEditing: jest.fn() }),
}));

import { useState } from 'react';
import { act } from 'react-test-renderer';
import { createStore } from 'zustand/vanilla';
import { dietStore } from '@application/diet/diet-store';
import { NetworkFailure } from '@core/failure';
import { StoreStatus } from '@application/store/store-status';
import type { ApplicationStores } from '@application/di/application-stores';
import { RoutePaths } from '@presentation/base/constants';
import { showErrorToast } from '@presentation/base/feedback/show-toast';
import { renderHookIn } from '@presentation/base/test-support/render-hook';
import { PhaseType } from '@presentation/app/create-recipe/model/phase-type';
import { emptyEditable } from '@presentation/app/create-recipe/model/drafting/empty-editable';
import { useRecipeGeneration } from '@presentation/app/create-recipe/hooks/session/use-recipe-generation';

const mount = (generateState: unknown = { status: StoreStatus.Idle }, latestDraft: unknown = null) => {
  const settle: { resolve: () => void } = { resolve: () => undefined };
  const authoring = {
    refineState: { status: StoreStatus.Idle },
    generateState,
    generateRecipe: jest.fn(() => new Promise<void>((resolve) => { settle.resolve = resolve; })),
    resetGenerateState: jest.fn(),
  };
  const recipeAuthoringStore = createStore(() => authoring);
  const draftsStore = createStore(() => ({ latestDraft, loadLatestDraft: jest.fn(), upsertDraft: jest.fn() }));
  const args: { draftId: string | undefined } = { draftId: undefined };
  const hook = renderHookIn(
    () => {
      const [recipe, setRecipe] = useState(emptyEditable);
      return { recipe, ...useRecipeGeneration({ recipe, setRecipe, activeDraftId: 'active', draftId: args.draftId, editRecipeId: undefined }) };
    },
    { recipeAuthoringStore, draftsStore } as unknown as Partial<ApplicationStores>,
  );
  return { hook, authoring, args, settle };
};

describe('useRecipeGeneration wiring', () => {
  // A request waits for the stored diet; read it once here so the request leaves on the press.
  beforeAll(() => dietStore.getState().hydrate());
  beforeEach(() => jest.clearAllMocks());

  it('does not call the AI for an empty or blank prompt', () => {
    const { hook, authoring } = mount();

    act(() => hook.current.onChangePrompt('   '));
    act(() => hook.current.onGenerate());

    expect(authoring.generateRecipe).not.toHaveBeenCalled();
    expect(hook.current.phase).toBe(PhaseType.Prompt);
  });

  it('drops the answer of a generation the user cancelled and stays on the prompt', async () => {
    const { hook, authoring, settle } = mount({ status: StoreStatus.Error, failure: new NetworkFailure('x') });
    act(() => hook.current.onChangePrompt('mercimek'));
    act(() => hook.current.onGenerate());
    expect(hook.current.phase).toBe(PhaseType.Generating);

    act(() => hook.current.onCancelGenerate());
    await act(async () => settle.resolve());

    expect(hook.current.phase).toBe(PhaseType.Prompt);
    expect(hook.current.generateError).toBeNull();
    expect(showErrorToast).not.toHaveBeenCalled();
    expect(authoring.resetGenerateState).toHaveBeenCalledTimes(1);
  });

  it('returns to the prompt without an error when the store ended in neither success nor failure', async () => {
    const { hook, settle } = mount({ status: StoreStatus.Idle });
    act(() => hook.current.onChangePrompt('mercimek'));
    await act(async () => hook.current.onGenerate());

    await act(async () => settle.resolve());

    expect(hook.current.phase).toBe(PhaseType.Prompt);
    expect(hook.current.generateError).toBeNull();
    expect(showErrorToast).not.toHaveBeenCalled();
  });

  it('regenerates from the prompt that made the draft, once there is one', async () => {
    const { hook, authoring, settle } = mount();
    expect(hook.current.canRegenerate).toBe(false);
    act(() => hook.current.onChangePrompt('  mercimek  '));
    await act(async () => hook.current.onGenerate());
    await act(async () => settle.resolve());

    expect(hook.current.canRegenerate).toBe(true);
    await act(async () => hook.current.onRegenerate());

    expect(authoring.generateRecipe).toHaveBeenLastCalledWith('mercimek', undefined);
  });

  describe('idea chips', () => {
    it('starts the prompt with the chip when the field is empty', () => {
      const { hook } = mount();

      act(() => hook.current.onAppendChip('Çorba'));

      expect(hook.current.prompt).toBe('Çorba');
    });

    it('adds a chip after what is typed, lower-cased with Turkish rules intact', () => {
      const { hook } = mount();
      act(() => hook.current.onChangePrompt('mercimek'));

      act(() => hook.current.onAppendChip('Hızlı'));

      expect(hook.current.prompt).toBe('mercimek, hızlı');
    });
  });

  describe('drafts and imports', () => {
    it('resumes the latest draft on the same screen', () => {
      const { hook } = mount(undefined, { id: 'd9' });

      hook.current.onResumeDraft();

      expect(mockRouter.replace).toHaveBeenCalledWith({ pathname: RoutePaths.createRecipe, params: { draftId: 'd9' } });
    });

    it('has nothing to resume when no draft was found', () => {
      const { hook } = mount();

      hook.current.onResumeDraft();

      expect(mockRouter.replace).not.toHaveBeenCalled();
    });

    it('opens the Instagram and file importers', () => {
      const { hook } = mount();

      hook.current.onImportFromInstagram();
      hook.current.onImportFromFile();

      expect(mockRouter.push).toHaveBeenNthCalledWith(1, RoutePaths.importRecipe);
      expect(mockRouter.push).toHaveBeenNthCalledWith(2, RoutePaths.importRecipeFromFile);
    });

    it('waits in the resuming phase when the screen is pointed at another draft', () => {
      const { hook, args } = mount();
      expect(hook.current.phase).toBe(PhaseType.Prompt);

      args.draftId = 'd2';
      hook.rerender();

      expect(hook.current.phase).toBe(PhaseType.Resuming);
    });

    it('stays where it is when the draft param goes away', () => {
      const { hook, args } = mount();
      args.draftId = 'd2';
      hook.rerender();
      act(() => hook.current.onStartBlank());

      args.draftId = undefined;
      hook.rerender();

      expect(hook.current.phase).toBe(PhaseType.Preview);
    });

    it('lets only the first seed start the preview, and records how it opened', () => {
      const { hook } = mount();

      expect(mockSeed.current?.claimStart()).toBe(true);
      expect(mockSeed.current?.claimStart()).toBe(false);
      act(() => mockSeed.current?.onSeed({ ...emptyEditable(), name: 'Kopya' }, '{"name":"Kopya"}'));

      expect(hook.current.phase).toBe(PhaseType.Preview);
      expect(hook.current.recipe.name).toBe('Kopya');
    });

    it('seeds a recipe without an opened snapshot too', () => {
      const { hook } = mount();

      act(() => mockSeed.current?.onSeed({ ...emptyEditable(), name: 'Yeni' }, null));

      expect(hook.current.recipe.name).toBe('Yeni');
    });
  });

  it('expands and collapses the refine chat', () => {
    const { hook } = mount();

    act(() => hook.current.onExpandChat());
    expect(hook.current.chatExpanded).toBe(true);
    act(() => hook.current.onCollapseChat());
    expect(hook.current.chatExpanded).toBe(false);
  });
});
