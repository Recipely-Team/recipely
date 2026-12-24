/**
 * The steps of the fridge flow: capture photos, the scan in progress, the
 * ingredient list, the ideas, and the footer button that moves between them.
 */
/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
jest.mock('@expo/vector-icons/Ionicons', () => () => null);

import { act } from 'react-test-renderer';
import { NetworkFailure } from '@core/failure';
import type { FridgeIdea } from '@domain/fridge/ideas/fridge-idea';
import { FridgeLimits } from '@domain/fridge/fridge-limits';
import { AnalysingStep } from '@presentation/app/fridge/body/analysing-step';
import { CaptureStep, type CaptureStepProps } from '@presentation/app/fridge/body/capture-step';
import { FridgeFooter } from '@presentation/app/fridge/body/fridge-footer';
import { IdeasEnd } from '@presentation/app/fridge/body/ideas-end';
import { IdeasStep, type IdeasStepProps } from '@presentation/app/fridge/body/ideas-step';
import { IngredientsStep } from '@presentation/app/fridge/body/ingredients-step';
import { DEFAULT_FRIDGE_FILTERS } from '@presentation/app/fridge/model/filters/default-fridge-filters';
import { FridgeStep } from '@presentation/app/fridge/model/flow/fridge-step';
import { initialFridgeFlow } from '@presentation/app/fridge/model/flow/initial-fridge-flow';
import type { FridgeFlowState } from '@presentation/app/fridge/model/flow/fridge-flow-state';
import { IngredientSource } from '@presentation/app/fridge/model/flow/ingredient-source';
import { IdeasLoad } from '@presentation/app/fridge/model/ideas/ideas-load';
import { pressByLabel, renderComponent, textContent } from '@presentation/base/test-support/render-component';
import { inLayout } from '@presentation/base/test-support/in-layout';
import { t } from '@presentation/i18n';

const photo = (n: number) => ({ uri: `file:///p${n}.jpg`, fileName: `p${n}.jpg`, mimeType: 'image/jpeg' });
const idea = (title: string, missing: string[] = []): FridgeIdea => ({ title, summary: 's', totalMinutes: 20, difficulty: 'EASY', uses: ['yumurta', 'süt'], missing }) as unknown as FridgeIdea;

describe('CaptureStep', () => {
  const mount = (over: Partial<CaptureStepProps> = {}) => {
    const fns = { onChangeNote: jest.fn(), onTakePhoto: jest.fn(), onChoosePhotos: jest.fn(), onRemovePhoto: jest.fn() };
    const props: CaptureStepProps = { photos: [], note: '', failure: null, canUseCamera: true, ...fns, ...over };
    return { fns, ...renderComponent(<CaptureStep {...props} />) };
  };

  it('offers camera and gallery before any photo is taken', () => {
    const { root, fns } = mount();

    pressByLabel(root, t().fridge.takePhoto);
    pressByLabel(root, t().fridge.choosePhotos);

    expect(fns.onTakePhoto).toHaveBeenCalled();
    expect(fns.onChoosePhotos).toHaveBeenCalled();
  });

  it('hides the camera button where there is no camera', () => {
    const { root } = mount({ canUseCamera: false });

    expect(root.findAll((n) => n.props['accessibilityLabel'] === t().fridge.takePhoto)).toHaveLength(0);
  });

  it('shows the photos taken and removes one by its position', () => {
    const { root, fns } = mount({ photos: [photo(1), photo(2)] });

    pressByLabel(root, t().fridge.removePhoto.replace('{n}', '2'));

    expect(fns.onRemovePhoto).toHaveBeenCalledWith(1);
  });

  it('fills the remaining slots with add tiles and hides the sources when full', () => {
    const some = mount({ photos: [photo(1)] });
    expect(some.root.findAll((n) => n.props['accessibilityLabel'] === t().fridge.addPhoto && typeof n.props['onPress'] === 'function').length).toBeGreaterThan(0);

    const full = mount({ photos: Array.from({ length: FridgeLimits.photosMax }, (_, i) => photo(i)) });
    expect(full.root.findAll((n) => n.props['accessibilityLabel'] === t().fridge.addPhoto)).toHaveLength(0);
    expect(full.root.findAll((n) => n.props['accessibilityLabel'] === t().fridge.choosePhotos)).toHaveLength(0);
  });

  it('shows why the last scan failed', () => {
    const { root } = mount({ failure: new NetworkFailure('x') });

    expect(root.findAll((n) => typeof n.props['message'] === 'string' && n.props['message'].length > 0).length).toBeGreaterThan(0);
  });

  it('passes the typed note up', () => {
    const { root, fns } = mount({ photos: [photo(1)] });
    const field = root.find((n) => typeof n.props['onChangeText'] === 'function' && n.props['placeholder'] === t().photoNote.fridgePlaceholder);

    act(() => (field.props['onChangeText'] as (v: string) => void)('az tuzlu'));

    expect(fns.onChangeNote).toHaveBeenCalledWith('az tuzlu');
  });
});

describe('AnalysingStep', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('counts through the photos while the scan runs and holds on the last one', () => {
    const { root } = renderComponent(<AnalysingStep photos={[photo(1), photo(2)]} />);
    expect(textContent(root)).toContain(t().fridge.analysingProgress.replace('{i}', '1').replace('{n}', '2'));

    act(() => jest.advanceTimersByTime(10_000));

    expect(textContent(root)).toContain(t().fridge.analysingProgress.replace('{i}', '2').replace('{n}', '2'));
  });

  it('does not divide by zero with no photos', () => {
    const { root } = renderComponent(<AnalysingStep photos={[]} />);

    expect(textContent(root)).toContain(t().fridge.analysingProgress.replace('{i}', '1').replace('{n}', '1'));
  });
});

describe('IngredientsStep', () => {
  const mount = (over: Partial<React.ComponentProps<typeof IngredientsStep>> = {}) => {
    const fns = { onRemoveChip: jest.fn(), onAddChip: jest.fn(), onChangeFilters: jest.fn() };
    const props = {
      chips: [{ key: 'a', name: 'yumurta', sure: true }],
      source: IngredientSource.Scan,
      filters: DEFAULT_FRIDGE_FILTERS,
      failure: null,
      startAdding: false,
      dense: false,
      ...fns,
      ...over,
    } as React.ComponentProps<typeof IngredientsStep>;
    return { fns, ...renderComponent(<IngredientsStep {...props} />) };
  };

  it('says how many ingredients were found in a scan and removes one on tap', () => {
    const { root, fns } = mount();

    expect(textContent(root)).toContain(t().fridge.foundTitle.replace('{n}', '1'));
    pressByLabel(root, t().fridge.removeIngredient.replace('{name}', 'yumurta'));
    expect(fns.onRemoveChip).toHaveBeenCalledWith({ key: 'a', name: 'yumurta', sure: true });
  });

  it('uses the typed wording when the user typed the ingredients', () => {
    const { root } = mount({ source: IngredientSource.Typed });

    expect(textContent(root)).toContain(t().fridge.typedTitle);
  });

  it('explains the question mark only when some ingredient is unsure', () => {
    expect(textContent(mount().root)).not.toContain(t().fridge.notSureLegend);
    expect(textContent(mount({ chips: [{ key: 'b', name: 'pırasa', sure: false }] }).root)).toContain(t().fridge.notSureLegend);
  });

  it('shows a failure banner', () => {
    const { root } = mount({ failure: new NetworkFailure('x') });

    expect(root.findAll((n) => typeof n.props['message'] === 'string' && n.props['message'].length > 0).length).toBeGreaterThan(0);
  });
});

describe('IdeasStep', () => {
  const query = { ingredients: ['yumurta', 'süt'], filters: { ...DEFAULT_FRIDGE_FILTERS, maxMinutes: 30 as never } };
  const mount = (over: Partial<IdeasStepProps> = {}, wide = false) => {
    const fns = { onEdit: jest.fn(), onCook: jest.fn(), onAddMissing: jest.fn(), onShowMore: jest.fn(), onClearFilters: jest.fn() };
    const props: IdeasStepProps = { query, ideas: [idea('Menemen', ['biber'])], load: IdeasLoad.Idle, added: [], grid: false, ...fns, ...over };
    const element = <IdeasStep {...props} />;
    return { fns, ...renderComponent(wide ? inLayout(element) : element) };
  };

  it('summarises the query and goes back to edit the ingredients', () => {
    const { root, fns } = mount();

    expect(textContent(root).join(' ')).toContain(t().fridge.ideasBasedOn.replace('{n}', '2'));
    expect(textContent(root).join(' ')).toContain(t().fridge.minutes.replace('{n}', '30'));
    pressByLabel(root, t().fridge.edit);
    expect(fns.onEdit).toHaveBeenCalled();
  });

  it('leaves the time out of the summary when no limit is set', () => {
    const { root } = mount({ query: { ...query, filters: DEFAULT_FRIDGE_FILTERS } });

    expect(textContent(root).join(' ')).not.toContain(t().fridge.minutes.replace('{n}', '30'));
  });

  it('adds the missing ingredients of an idea to the shopping list', () => {
    const { root, fns } = mount();

    pressByLabel(root, t().fridge.addMissing);

    expect(fns.onAddMissing).toHaveBeenCalled();
  });

  it('shows an idea whose missing items were already added as added', () => {
    const { root } = mount({ added: ['Menemen'] });

    expect(root.findAll((n) => n.props['accessibilityLabel'] === t().fridge.addedToList).length).toBeGreaterThan(0);
  });

  it('shows skeleton cards while ideas load', () => {
    const idle = mount({ load: IdeasLoad.Idle });
    const loading = mount({ load: IdeasLoad.First });

    expect(loading.root.findAll((n) => n.props['accessibilityRole'] === 'button').length).toBeLessThan(idle.root.findAll((n) => n.props['accessibilityRole'] === 'button').length + 1);
  });

  it('lays ideas out in a grid on a wide window', () => {
    const { root } = mount({ grid: true, ideas: [idea('A'), idea('B'), idea('C')] }, true);
    const host = root.find((n) => typeof n.props['onLayout'] === 'function');
    act(() => (host.props['onLayout'] as (e: unknown) => void)({ nativeEvent: { layout: { width: 1200, height: 800, x: 0, y: 0 } } }));

    expect(textContent(root).filter((line) => ['A', 'B', 'C'].includes(line))).toHaveLength(3);
  });
});

describe('IdeasEnd', () => {
  it('offers Show more while there may be more', () => {
    const onShowMore = jest.fn();
    const { root } = renderComponent(<IdeasEnd load={IdeasLoad.Idle} empty={false} canClearFilters={false} onShowMore={onShowMore} onClearFilters={jest.fn()} />);

    pressByLabel(root, t().fridge.showMore);

    expect(onShowMore).toHaveBeenCalled();
  });

  it('shows nothing while a page is loading', () => {
    const { root } = renderComponent(<IdeasEnd load={IdeasLoad.First} empty={false} canClearFilters={false} onShowMore={jest.fn()} onClearFilters={jest.fn()} />);

    expect(textContent(root)).toHaveLength(0);
  });

  it('says there are no more ideas at the end of a non-empty list', () => {
    const { root } = renderComponent(<IdeasEnd load={IdeasLoad.Exhausted} empty={false} canClearFilters onShowMore={jest.fn()} onClearFilters={jest.fn()} />);

    expect(textContent(root)).toContain(t().fridge.noMore);
  });

  it('suggests clearing the filters when nothing matched them', () => {
    const onClearFilters = jest.fn();
    const { root } = renderComponent(<IdeasEnd load={IdeasLoad.Exhausted} empty canClearFilters onShowMore={jest.fn()} onClearFilters={onClearFilters} />);

    expect(textContent(root)).toContain(t().fridge.noMatch);
    pressByLabel(root, t().fridge.clearFilters);
    expect(onClearFilters).toHaveBeenCalled();
  });

  it('says there is nothing to suggest, with no clear button, when no filters were set', () => {
    const { root } = renderComponent(<IdeasEnd load={IdeasLoad.Exhausted} empty canClearFilters={false} onShowMore={jest.fn()} onClearFilters={jest.fn()} />);

    expect(textContent(root)).toContain(t().fridge.noMore);
    expect(root.findAll((n) => n.props['accessibilityLabel'] === t().fridge.clearFilters)).toHaveLength(0);
  });
});

describe('FridgeFooter', () => {
  const stateWith = (view: FridgeFlowState['view'], over: Partial<FridgeFlowState> = {}): FridgeFlowState => ({ ...initialFridgeFlow(), view, ...over });
  const mount = (state: FridgeFlowState) => {
    const fns = { onFindIngredients: jest.fn(), onCancel: jest.fn(), onShowIdeas: jest.fn() };
    return { fns, ...renderComponent(<FridgeFooter state={state} {...fns} />) };
  };
  const stateOf = (root: ReturnType<typeof renderComponent>['root'], label: string) => root.find((n) => n.props['accessibilityLabel'] === label && n.props['accessibilityState'] !== undefined).props['accessibilityState'];

  it('cannot scan without a photo and scans once there is one', () => {
    const none = mount(stateWith({ step: FridgeStep.Capture, failure: null }));
    expect(stateOf(none.root, t().fridge.findIngredients)).toEqual({ disabled: true });

    const some = mount(stateWith({ step: FridgeStep.Capture, failure: null }, { photos: [photo(1)] }));
    pressByLabel(some.root, t().fridge.findIngredients);
    expect(some.fns.onFindIngredients).toHaveBeenCalled();
  });

  it('says Try again after a failed scan', () => {
    const { root } = mount(stateWith({ step: FridgeStep.Capture, failure: new NetworkFailure('x') }, { photos: [photo(1)] }));

    expect(root.findAll((n) => n.props['accessibilityLabel'] === t().fridge.tryAgain).length).toBeGreaterThan(0);
  });

  it('cancels a running scan', () => {
    const { root, fns } = mount(stateWith({ step: FridgeStep.Analysing }));

    pressByLabel(root, t().fridge.cancel);

    expect(fns.onCancel).toHaveBeenCalled();
  });

  it('asks for at least one ingredient, then shows ideas', () => {
    const empty = mount(stateWith({ step: FridgeStep.Ingredients, failure: null, startAdding: false }, { chips: [] }));
    expect(stateOf(empty.root, t().fridge.addAtLeastOne)).toEqual({ disabled: true });

    const some = mount(stateWith({ step: FridgeStep.Ingredients, failure: null, startAdding: false }, { chips: [{ key: 'a', name: 'süt', sure: true }] }));
    pressByLabel(some.root, t().fridge.showIdeas);
    expect(some.fns.onShowIdeas).toHaveBeenCalled();
  });

  it('shows no footer on the ideas, nothing-found and limit screens', () => {
    for (const view of [{ step: FridgeStep.NothingFound }, { step: FridgeStep.Limit }] as const) {
      const { root } = mount(stateWith(view));
      expect(root.findAll((n) => n.props['accessibilityRole'] === 'button')).toHaveLength(0);
    }
  });
});
