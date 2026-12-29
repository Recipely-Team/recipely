/**
 * The rule editor screen: the right step for the wizard position, a load error
 * with retry, the wide-window stepper, and Continue / Save at the last step.
 */
/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
jest.mock('@expo/vector-icons/Ionicons', () => () => null);
jest.mock('expo-router', () => ({ useRouter: () => ({ push: jest.fn(), replace: jest.fn(), back: jest.fn() }), usePathname: () => '/automations/edit' }));

import type { UseRuleEditorResult } from '@presentation/app/automations/edit/model/use-rule-editor-result';

let mockVm: UseRuleEditorResult;
jest.mock('@presentation/app/automations/edit/hooks/use-rule-editor', () => ({ useRuleEditor: () => mockVm }));
function mockStep(type: string) {
  return (props: object) => jest.requireActual<typeof import('react')>('react').createElement(type, props);
}
jest.mock('@presentation/app/automations/edit/body/post-step', () => ({ PostStep: mockStep('mock-post') }));
jest.mock('@presentation/app/automations/edit/body/keywords-step', () => ({ KeywordsStep: mockStep('mock-keywords') }));
jest.mock('@presentation/app/automations/edit/body/recipe-step', () => ({ RecipeStep: mockStep('mock-recipe') }));
jest.mock('@presentation/app/automations/edit/body/message-step', () => ({ MessageStep: mockStep('mock-message') }));

import { createStore } from 'zustand/vanilla';
import { NetworkFailure } from '@core/failure';
import { StoreStatus } from '@application/store/store-status';
import type { ApplicationStores } from '@application/di/application-stores';
import { DmKeywords } from '@domain/instagram/dm/dm-keywords';
import { AutomationEditScreen } from '@presentation/app/automations/edit';
import { EditorStep } from '@presentation/app/automations/edit/model/editor-step';
import { inLayout } from '@presentation/base/test-support/in-layout';
import { pressByLabel, pressByText, renderComponent, textContent } from '@presentation/base/test-support/render-component';
import { t } from '@presentation/i18n';

const vmOf = (over: Partial<UseRuleEditorResult> = {}): UseRuleEditorResult => ({
  isLoading: false,
  loadFailure: null,
  retryLoad: jest.fn(),
  isEdit: false,
  step: EditorStep.Post,
  stepValid: [true, true, true, true],
  mediaId: null,
  keywords: DmKeywords.empty(),
  keywordInput: '',
  keywordError: null,
  recipeId: null,
  recipeName: null,
  recipeImage: null,
  dmText: '',
  replyOn: false,
  replyText: '',
  isSaving: false,
  isDeleteOpen: false,
  setMedia: jest.fn(),
  setKeywordInput: jest.fn(),
  addKeyword: jest.fn(),
  removeKeyword: jest.fn(),
  setRecipe: jest.fn(),
  setDmText: jest.fn(),
  setReplyOn: jest.fn(),
  setReplyText: jest.fn(),
  goTo: jest.fn(),
  next: jest.fn(),
  back: jest.fn(),
  close: jest.fn(),
  save: jest.fn(),
  openDelete: jest.fn(),
  closeDelete: jest.fn(),
  confirmDelete: jest.fn(),
  ...over,
});

const stores = (isLoaded = true): Partial<ApplicationStores> =>
  ({
    instagramStore: createStore(() => ({
      connection: isLoaded ? { status: StoreStatus.Loaded, connection: { displayHandle: '@mert' } } : { status: StoreStatus.Loading },
    })),
  }) as unknown as Partial<ApplicationStores>;

const show = (over: Partial<UseRuleEditorResult> = {}, isLoaded = true) => {
  mockVm = vmOf(over);
  return { vm: mockVm, ...renderComponent(<AutomationEditScreen />, stores(isLoaded)) };
};

const hasStep = (root: ReturnType<typeof renderComponent>['root'], type: string): boolean => root.findAllByType(type as never).length > 0;

describe('AutomationEditScreen', () => {
  it.each([
    [EditorStep.Post, 'mock-post'],
    [EditorStep.Keywords, 'mock-keywords'],
    [EditorStep.Recipe, 'mock-recipe'],
    [EditorStep.Message, 'mock-message'],
  ])('shows the step component for wizard position %s', (step, type) => {
    const { root } = show({ step });

    expect(hasStep(root, type)).toBe(true);
  });

  it('titles a new rule and an existing rule differently', () => {
    expect(textContent(show({ isEdit: false }).root)).toContain(t().instagram.newAutomation);
    expect(textContent(show({ isEdit: true }).root)).toContain(t().instagram.editAutomation);
  });

  it('shows no step while the rule is loading', () => {
    const { root } = show({ isLoading: true });

    expect(hasStep(root, 'mock-post')).toBe(false);
    const next = root.find((n) => n.props['accessibilityLabel'] === t().instagram.next && n.props['accessibilityState'] !== undefined);
    expect(next.props['accessibilityState']).toMatchObject({ disabled: true });
  });

  it('shows the load failure with a retry', () => {
    const { root, vm } = show({ loadFailure: new NetworkFailure('x') });

    pressByText(root, t().instagram.tryAgain);

    expect(vm.retryLoad).toHaveBeenCalled();
    expect(hasStep(root, 'mock-post')).toBe(false);
  });

  it('works before the Instagram connection has loaded', () => {
    const { root } = show({ step: EditorStep.Message }, false);

    expect(hasStep(root, 'mock-message')).toBe(true);
  });

  it('continues on a valid step, and goes back or closes', () => {
    const { root, vm } = show({ step: EditorStep.Keywords });

    pressByLabel(root, t().instagram.next);
    pressByText(root, t().instagram.back);

    expect(vm.next).toHaveBeenCalled();
    expect(vm.back).toHaveBeenCalled();
  });

  it('cannot continue from a step that is not valid yet', () => {
    const { root } = show({ step: EditorStep.Keywords, stepValid: [true, false, false, false] });

    const next = root.find((n) => n.props['accessibilityLabel'] === t().instagram.next && n.props['accessibilityState'] !== undefined);

    expect(next.props['accessibilityState']).toMatchObject({ disabled: true });
  });

  it('saves from the last step instead of continuing', () => {
    const { root, vm } = show({ step: EditorStep.Message });

    pressByLabel(root, t().instagram.save);

    expect(vm.save).toHaveBeenCalled();
    expect(vm.next).not.toHaveBeenCalled();
  });

  it('confirms deleting the rule from the sheet', () => {
    const { root, vm } = show({ step: EditorStep.Message, isEdit: true, isDeleteOpen: true });

    pressByLabel(root, t().instagram.deleteRule);

    expect(vm.confirmDelete).toHaveBeenCalled();
  });

  it('shows the stepper instead of the progress bar on a wide window', () => {
    mockVm = vmOf({ step: EditorStep.Recipe });
    const { root } = renderComponent(inLayout(<AutomationEditScreen />), stores());

    pressByText(root, t().instagram.stepPost);

    expect(mockVm.goTo).toHaveBeenCalledWith(EditorStep.Post);
  });
});
