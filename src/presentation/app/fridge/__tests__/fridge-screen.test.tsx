/**
 * The fridge screen: the right step body per flow state, the header's back or
 * close, the dead-end screens and what their buttons do.
 */
/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
jest.mock('@expo/vector-icons/Ionicons', () => () => null);
const mockRouter = { push: jest.fn(), replace: jest.fn(), back: jest.fn() };
jest.mock('expo-router', () => ({ useRouter: () => mockRouter, usePathname: () => '/fridge' }));
const mockClose = jest.fn();
jest.mock('@presentation/base/hooks/navigation/use-go-back-or-home', () => ({ useGoBackOrHome: () => mockClose }));
jest.mock('@presentation/base/hooks/assistant/actions/use-assistant-photo-note', () => ({ useAssistantPhotoNote: () => undefined }));
jest.mock('@presentation/app/fridge/hooks/use-assistant-fridge-actions', () => ({ useAssistantFridgeActions: () => undefined }));
jest.mock('@presentation/app/fridge/hooks/use-fridge-idea-actions', () => ({ useFridgeIdeaActions: () => mockIdeas }));
jest.mock('@presentation/app/fridge/hooks/use-fridge-flow', () => ({ useFridgeFlow: () => mockFlow }));

import type { FridgeFlowState } from '@presentation/app/fridge/model/flow/fridge-flow-state';
let mockFlow: Record<string, unknown> & { state: FridgeFlowState };
const mockIdeas = { cook: jest.fn(), addMissing: jest.fn(async () => true) };

import { act } from 'react-test-renderer';
import FridgeScreen from '@presentation/app/fridge';
import { RoutePaths } from '@presentation/base/constants';
import { DEFAULT_FRIDGE_FILTERS } from '@presentation/app/fridge/model/filters/default-fridge-filters';
import { FridgeStep } from '@presentation/app/fridge/model/flow/fridge-step';
import { initialFridgeFlow } from '@presentation/app/fridge/model/flow/initial-fridge-flow';
import { IdeasLoad } from '@presentation/app/fridge/model/ideas/ideas-load';
import { inLayout } from '@presentation/base/test-support/in-layout';
import { pressByLabel, pressByText, renderComponent, textContent } from '@presentation/base/test-support/render-component';
import { PickSource } from '@presentation/base/utils/pick-source';
import { t } from '@presentation/i18n';

const flowOf = (view: FridgeFlowState['view'], over: Partial<FridgeFlowState> = {}) => {
  const fns = {
    addPhotos: jest.fn(), removePhoto: jest.fn(), changeNote: jest.fn(), findIngredients: jest.fn(), cancelScan: jest.fn(),
    retake: jest.fn(), typeInstead: jest.fn(), removeChip: jest.fn(), addChip: jest.fn(), changeFilters: jest.fn(), showIdeas: jest.fn(),
    showMore: jest.fn(), clearFiltersAndRetry: jest.fn(), markAdded: jest.fn(), back: jest.fn(),
  };
  return { ...fns, state: { ...initialFridgeFlow(), view, ...over } };
};

const show = (view: FridgeFlowState['view'], over: Partial<FridgeFlowState> = {}, wide = false) => {
  mockFlow = flowOf(view, over);
  const { root } = renderComponent(wide ? inLayout(<FridgeScreen />) : <FridgeScreen />);
  return { root, flow: mockFlow as ReturnType<typeof flowOf> };
};

describe('FridgeScreen', () => {
  beforeEach(() => {
    mockRouter.replace.mockClear();
    mockClose.mockClear();
  });

  it('starts on the capture step and closes the screen from the header', () => {
    const { root } = show({ step: FridgeStep.Capture, failure: null });

    expect(textContent(root)).toContain(t().fridge.captureTitle);
    pressByLabel(root, t().common.close);
    expect(mockClose).toHaveBeenCalled();
  });

  it('takes or chooses photos from the capture step', () => {
    const { root, flow } = show({ step: FridgeStep.Capture, failure: null });

    pressByLabel(root, t().fridge.takePhoto);
    pressByLabel(root, t().fridge.choosePhotos);

    expect(flow.addPhotos).toHaveBeenNthCalledWith(1, PickSource.Camera);
    expect(flow.addPhotos).toHaveBeenNthCalledWith(2, PickSource.Library);
  });

  it('cancels the scan from the header while analysing', () => {
    const { root, flow } = show({ step: FridgeStep.Analysing });

    pressByLabel(root, t().common.back);

    expect(flow.cancelScan).toHaveBeenCalled();
  });

  it('goes one step back from the ingredients step', () => {
    const { root, flow } = show({ step: FridgeStep.Ingredients, failure: null, startAdding: false }, { chips: [{ key: 'a', name: 'süt', sure: true }] });

    pressByLabel(root, t().common.back);

    expect(flow.back).toHaveBeenCalled();
  });

  it('shows the nothing-found screen with retake and type-instead', () => {
    const { root, flow } = show({ step: FridgeStep.NothingFound });

    pressByLabel(root, t().fridge.retake);
    pressByLabel(root, t().fridge.typeInstead);

    expect(flow.retake).toHaveBeenCalled();
    expect(flow.typeInstead).toHaveBeenCalled();
  });

  it('sends the user to browse recipes from the limit screen, or back', () => {
    const { root } = show({ step: FridgeStep.Limit });

    pressByLabel(root, t().fridge.browseRecipes);
    pressByLabel(root, t().common.back);

    expect(mockRouter.replace).toHaveBeenCalledWith(RoutePaths.recipes);
    expect(mockClose).toHaveBeenCalled();
  });

  it('marks an idea as added only when its missing ingredients were really added', async () => {
    const idea = { title: 'Menemen', summary: 's', totalMinutes: 20, difficulty: 'EASY', uses: ['süt'], missing: ['biber'] };
    const view = { step: FridgeStep.Ideas, query: { ingredients: ['süt'], filters: DEFAULT_FRIDGE_FILTERS }, ideas: [idea], load: IdeasLoad.Idle, added: [] } as never;
    const { root, flow } = show(view);

    pressByLabel(root, t().fridge.addMissing);
    await act(async () => {});
    expect(flow.markAdded).toHaveBeenCalledWith('Menemen');

    mockIdeas.addMissing.mockResolvedValueOnce(false);
    pressByLabel(root, t().fridge.addMissing);
    await act(async () => {});
    expect(flow.markAdded).toHaveBeenCalledTimes(1);
  });

  it('uses the wider layout for ideas on a wide window', () => {
    const view = { step: FridgeStep.Ideas, query: { ingredients: ['süt'], filters: DEFAULT_FRIDGE_FILTERS }, ideas: [], load: IdeasLoad.Exhausted, added: [] } as never;
    const { root } = show(view, {}, true);

    expect(textContent(root)).toContain(t().fridge.ideasTitle);
  });

  it('opens the scan from the footer when photos are chosen', () => {
    const { root, flow } = show({ step: FridgeStep.Capture, failure: null }, { photos: [{ uri: 'file:///a.jpg', fileName: 'a.jpg', mimeType: 'image/jpeg' }] });

    pressByLabel(root, t().fridge.findIngredients);

    expect(flow.findIngredients).toHaveBeenCalled();
  });

  it('shows the ideas step footer-free and the footer on the ingredient step in a wide window', () => {
    const { root, flow } = show({ step: FridgeStep.Ingredients, failure: null, startAdding: false }, { chips: [{ key: 'a', name: 'süt', sure: true }] }, true);

    pressByLabel(root, t().fridge.showIdeas);
    pressByText(root, t().fridge.add);

    expect(flow.showIdeas).toHaveBeenCalled();
  });

  it('wires the ideas actions: edit, cook, show more and clear filters', () => {
    const idea = { title: 'Menemen', summary: 's', totalMinutes: 20, difficulty: 'EASY', uses: ['süt'], missing: [] };
    const filters = { ...DEFAULT_FRIDGE_FILTERS, diet: 'vegan' as never };
    const idle = { step: FridgeStep.Ideas, query: { ingredients: ['süt'], filters }, ideas: [idea], load: IdeasLoad.Idle, added: [] } as never;
    const { root, flow } = show(idle);

    pressByLabel(root, t().fridge.edit);
    pressByLabel(root, ['Menemen', t().fridge.minutes.replace('{n}', '20'), t().recipes.difficultyEasy].join(', '));
    pressByLabel(root, t().fridge.showMore);

    expect(flow.back).toHaveBeenCalled();
    expect(mockIdeas.cook).toHaveBeenCalledWith(idea);
    expect(flow.showMore).toHaveBeenCalled();

    const empty = show({ step: FridgeStep.Ideas, query: { ingredients: ['süt'], filters }, ideas: [], load: IdeasLoad.Exhausted, added: [] } as never);
    pressByLabel(empty.root, t().fridge.clearFilters);
    expect(empty.flow.clearFiltersAndRetry).toHaveBeenCalled();
  });
});
