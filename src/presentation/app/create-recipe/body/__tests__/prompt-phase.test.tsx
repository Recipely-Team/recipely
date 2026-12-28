/**
 * The "describe your recipe" screen: Generate waits for a prompt, ideas append,
 * a generation error is shown, and a saved draft can be resumed.
 */
/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
jest.mock('@expo/vector-icons/Ionicons', () => () => null);
jest.mock('@expo/vector-icons/MaterialCommunityIcons', () => () => null);

import { createStore } from 'zustand/vanilla';
import type { ApplicationStores } from '@application/di/application-stores';
import type { RecipeDraft } from '@domain/drafts/recipe-draft';
import { PromptPhase, type PromptPhaseProps } from '@presentation/app/create-recipe/body/prompt-phase';
import { pressByLabel, renderComponent, textContent, typeIntoLabel } from '@presentation/base/test-support/render-component';
import { upperCase } from '@presentation/i18n/upper-case';
import { t } from '@presentation/i18n';
import { pinDate } from '@presentation/base/test-support/clock/pin-date';

pinDate();

const INSETS = { top: 20, bottom: 10, left: 0, right: 0 };

const mount = (over: Partial<PromptPhaseProps> = {}) => {
  const fns = {
    onChangePrompt: jest.fn(),
    onAppendChip: jest.fn(),
    onGenerate: jest.fn(),
    onStartBlank: jest.fn(),
    onImportFromInstagram: jest.fn(),
    onImportFromFile: jest.fn(),
    onClose: jest.fn(),
    onResumeDraft: jest.fn(),
  };
  const props: PromptPhaseProps = { insets: INSETS, prompt: '', generateError: null, latestDraft: null, isDietLeftOut: false, onToggleDiet: jest.fn(), ...fns, ...over };
  const fridgeStore = createStore(() => ({ availability: 'off', checkAvailability: jest.fn() })) as unknown as ApplicationStores['fridgeStore'];
  return { fns, ...renderComponent(<PromptPhase {...props} />, { fridgeStore }) };
};

const draftNamed = (name: string | undefined): RecipeDraft =>
  ({ id: 'd', ownerId: 'u', prompt: '', snapshot: { name }, chatHistory: [], createdAt: new Date(), updatedAt: new Date() }) as unknown as RecipeDraft;

describe('PromptPhase', () => {
  it('cannot generate while the prompt is empty or only spaces', () => {
    const empty = mount({ prompt: '' });
    const spaces = mount({ prompt: '   ' });

    for (const { root } of [empty, spaces]) {
      const cta = root.find((n) => n.props['accessibilityLabel'] === t().createRecipe.generate && n.props['disabled'] !== undefined);
      expect(cta.props['disabled']).toBe(true);
    }
  });

  it('generates once there is a prompt', () => {
    const { root, fns } = mount({ prompt: 'tavuklu pilav' });

    pressByLabel(root, t().createRecipe.generate);

    expect(fns.onGenerate).toHaveBeenCalledTimes(1);
  });

  it('passes typed text up and appends an idea chip', () => {
    const { root, fns } = mount();
    const chip = t().createRecipe.ideaChips[0] as string;

    typeIntoLabel(root, t().createRecipe.promptPlaceholder, 'karnıyarık');
    pressByLabel(root, chip);

    expect(fns.onChangePrompt).toHaveBeenCalledWith('karnıyarık');
    expect(fns.onAppendChip).toHaveBeenCalledWith(chip);
  });

  it('shows the error from the last generation attempt', () => {
    const { root } = mount({ generateError: 'Could not reach the kitchen' });

    expect(textContent(root)).toContain('Could not reach the kitchen');
  });

  it('closes, starts blank and starts the two imports', () => {
    const { root, fns } = mount();

    pressByLabel(root, t().createRecipe.cancel);
    pressByLabel(root, t().createRecipe.startBlank);
    pressByLabel(root, t().importRecipe.pasteEntry);
    pressByLabel(root, t().fileImport.entry);

    expect(fns.onClose).toHaveBeenCalled();
    expect(fns.onStartBlank).toHaveBeenCalled();
    expect(fns.onImportFromInstagram).toHaveBeenCalled();
    expect(fns.onImportFromFile).toHaveBeenCalled();
  });

  it('offers no resume card without a saved draft', () => {
    const { root } = mount();

    expect(root.findAll((n) => n.props['accessibilityLabel'] === upperCase(t().createRecipe.resumeDraft))).toHaveLength(0);
  });

  it('resumes the saved draft and names it', () => {
    const { root, fns } = mount({ latestDraft: draftNamed('Lahmacun') });

    expect(textContent(root)).toContain('Lahmacun');
    pressByLabel(root, upperCase(t().createRecipe.resumeDraft));
    expect(fns.onResumeDraft).toHaveBeenCalled();
  });

  it('calls an unnamed draft untitled instead of showing a blank', () => {
    const { root } = mount({ latestDraft: draftNamed('   ') });

    expect(textContent(root)).toContain(t().drafts.untitled);
  });
});
