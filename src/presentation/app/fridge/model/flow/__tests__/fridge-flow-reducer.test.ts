import { ErrorMessageKey, NetworkFailure, ValidationFailure } from '@core/failure';
import { FridgeDiet } from '@domain/fridge/ideas/fridge-diet';
import type { FridgeIdea } from '@domain/fridge/ideas/fridge-idea';
import { Difficulty } from '@domain/recipes/difficulty';
import { FridgeConfidence } from '@domain/fridge/scan/fridge-confidence';
import { FridgeLimits } from '@domain/fridge/fridge-limits';
import { PHOTO_NOTE_MAX_CHARS } from '@domain/common/photo-note';
import { DEFAULT_FRIDGE_FILTERS } from '@presentation/app/fridge/model/filters/default-fridge-filters';
import type { FridgeFlowActionType } from '@presentation/app/fridge/model/flow/fridge-flow-action';
import type { FridgeFlowState } from '@presentation/app/fridge/model/flow/fridge-flow-state';
import { fridgeFlowReducer } from '@presentation/app/fridge/model/flow/fridge-flow-reducer';
import { FridgeStep } from '@presentation/app/fridge/model/flow/fridge-step';
import { initialFridgeFlow } from '@presentation/app/fridge/model/flow/initial-fridge-flow';
import { IdeasLoad } from '@presentation/app/fridge/model/ideas/ideas-load';

const photo = (name: string) => ({ uri: `file:///${name}`, fileName: name, mimeType: 'image/jpeg' });
const idea = (title: string): FridgeIdea => ({ title, summary: '', totalMinutes: 20, difficulty: Difficulty.Easy, uses: [], missing: [] });
const quota = new ValidationFailure('quota', undefined, ErrorMessageKey.fridgeQuotaExceeded);
const nothing = new ValidationFailure('nothing', undefined, ErrorMessageKey.fridgeNothingRecognised);

const run = (actions: FridgeFlowActionType[], from: FridgeFlowState = initialFridgeFlow()): FridgeFlowState =>
  actions.reduce(fridgeFlowReducer, from);
const analysing = (): FridgeFlowState => run([{ type: 'photosAdded', photos: [photo('a.jpg')] }, { type: 'scanStarted' }]);
const withChips = (...names: string[]): FridgeFlowState =>
  run([{ type: 'typeInstead' }, ...names.map((name) => ({ type: 'chipAdded', name }) as const)]);
const ideasShown = (load: 'first' | 'more' | 'idle' | 'exhausted' = 'first', ideas: FridgeIdea[] = []): FridgeFlowState => {
  const state = run([{ type: 'ideasStarted', query: { ingredients: ['egg'], filters: DEFAULT_FRIDGE_FILTERS } }]);
  return state.view.step === FridgeStep.Ideas ? { ...state, view: { ...state.view, load, ideas } } : state;
};

describe('fridgeFlowReducer: photos and note', () => {
  it('keeps at most the photos one scan takes, dropping the rest', () => {
    const state = run([{ type: 'photosAdded', photos: [photo('1'), photo('2')] }, { type: 'photosAdded', photos: [photo('3'), photo('4')] }]);

    expect(state.photos.map((p) => p.fileName)).toEqual(['1', '2', '3'].slice(0, FridgeLimits.photosMax));
  });

  it('removes the photo at the index and leaves the others in order', () => {
    const state = run([{ type: 'photosAdded', photos: [photo('1'), photo('2'), photo('3')] }, { type: 'photoRemoved', index: 1 }]);

    expect(state.photos.map((p) => p.fileName)).toEqual(['1', '3']);
  });

  it('cuts a note at the length the server takes', () => {
    const state = run([{ type: 'noteChanged', note: 'x'.repeat(PHOTO_NOTE_MAX_CHARS + 20) }]);

    expect(state.note).toHaveLength(PHOTO_NOTE_MAX_CHARS);
  });

  it('does not start a scan without a photo', () => {
    const state = initialFridgeFlow();

    expect(fridgeFlowReducer(state, { type: 'scanStarted' })).toBe(state);
  });

  it('retaking clears photos and note and returns to capture', () => {
    const state = run([{ type: 'photosAdded', photos: [photo('1')] }, { type: 'noteChanged', note: 'top shelf' }, { type: 'retake' }]);

    expect([state.photos, state.note, state.view]).toEqual([[], '', { step: FridgeStep.Capture, failure: null }]);
  });
});

describe('fridgeFlowReducer: scanning', () => {
  it('lands on the ingredients, marking only confident ones as sure', () => {
    const state = run([{ type: 'scanSucceeded', ingredients: [{ name: 'Yumurta', confidence: FridgeConfidence.High }, { name: 'Süt', confidence: FridgeConfidence.Low }] }], analysing());

    expect(state.view).toMatchObject({ step: FridgeStep.Ingredients, failure: null, startAdding: false });
    expect(state.chips.map((c) => [c.name, c.sure])).toEqual([['Yumurta', true], ['Süt', false]]);
  });

  it('says nothing was found when the scan saw nothing', () => {
    expect(run([{ type: 'scanSucceeded', ingredients: [] }], analysing()).view.step).toBe(FridgeStep.NothingFound);
  });

  it('ignores a scan answer that arrives after the user went back to capture', () => {
    const capture = initialFridgeFlow();

    expect(fridgeFlowReducer(capture, { type: 'scanSucceeded', ingredients: [{ name: 'x', confidence: FridgeConfidence.High }] })).toBe(capture);
    expect(fridgeFlowReducer(capture, { type: 'scanFailed', failure: new NetworkFailure() })).toBe(capture);
  });

  it.each([
    ['a quota refusal', quota, FridgeStep.Limit],
    ['a nothing-recognised refusal', nothing, FridgeStep.NothingFound],
    ['any other failure', new NetworkFailure('offline'), FridgeStep.Capture],
  ])('goes to the right step for %s', (_name, failure, step) => {
    expect(run([{ type: 'scanFailed', failure }], analysing()).view.step).toBe(step);
  });

  it('keeps the failure on the capture step so it can be shown', () => {
    const failure = new NetworkFailure('offline');
    const view = run([{ type: 'scanFailed', failure }], analysing()).view;

    expect(view.step === FridgeStep.Capture && view.failure).toBe(failure);
  });

  it('cancelling returns to capture with the photos kept', () => {
    const state = run([{ type: 'scanCancelled' }], analysing());

    expect([state.view, state.photos]).toEqual([{ step: FridgeStep.Capture, failure: null }, [photo('a.jpg')]]);
  });
});

describe('fridgeFlowReducer: ingredient chips', () => {
  it('typing instead starts with no chips and the add field open', () => {
    const state = run([{ type: 'typeInstead' }]);

    expect(state.view).toMatchObject({ step: FridgeStep.Ingredients, startAdding: true });
    expect(state.chips).toEqual([]);
  });

  it('adds a typed ingredient as a sure chip with its own key, and ignores a duplicate in any case', () => {
    const state = withChips('Yumurta', 'yumurta', '  YUMURTA ');

    expect(state.chips.map((c) => [c.name, c.sure])).toEqual([['Yumurta', true]]);
    expect(state.nextKey).toBe(1);
  });

  it('removes a chip by key and restores it at its old place, once', () => {
    const state = withChips('a', 'b', 'c');
    const removed = state.chips[1]!;
    const without = fridgeFlowReducer(state, { type: 'chipRemoved', key: removed.key });
    const restored = fridgeFlowReducer(without, { type: 'chipRestored', chip: removed, index: 1 });

    expect(without.chips.map((c) => c.name)).toEqual(['a', 'c']);
    expect(restored.chips.map((c) => c.name)).toEqual(['a', 'b', 'c']);
    expect(fridgeFlowReducer(restored, { type: 'chipRestored', chip: removed, index: 0 })).toBe(restored);
  });

  it('restores a chip past the end at the end', () => {
    const state = withChips('a');
    const chip = { key: '99', name: 'z', sure: true };

    expect(fridgeFlowReducer(state, { type: 'chipRestored', chip, index: 50 }).chips.map((c) => c.name)).toEqual(['a', 'z']);
  });
});

describe('fridgeFlowReducer: filters', () => {
  it('merges changed filters and clears back to the defaults but keeps the servings', () => {
    const changed = run([{ type: 'filtersChanged', filters: { diet: FridgeDiet.Vegan, servings: 4 } }]);
    const cleared = fridgeFlowReducer(changed, { type: 'filtersCleared' });

    expect(changed.filters).toMatchObject({ diet: FridgeDiet.Vegan, servings: 4 });
    expect(cleared.filters).toEqual({ ...DEFAULT_FRIDGE_FILTERS, servings: 4 });
  });
});

describe('fridgeFlowReducer: ideas', () => {
  it('starts on the first page with nothing shown yet', () => {
    expect(ideasShown().view).toMatchObject({ step: FridgeStep.Ideas, ideas: [], load: IdeasLoad.First, added: [] });
  });

  it('shows what came back and is ready for more', () => {
    const state = fridgeFlowReducer(ideasShown(), { type: 'ideasLoaded', ideas: [idea('Menemen')] });

    expect(state.view).toMatchObject({ load: IdeasLoad.Idle });
    expect(state.view.step === FridgeStep.Ideas && state.view.ideas.map((i) => i.title)).toEqual(['Menemen']);
  });

  it('appends only ideas it has not shown, ignoring the case of the title, and is exhausted when a page adds none', () => {
    const shown = ideasShown(IdeasLoad.More, [idea('Menemen')]);
    const state = fridgeFlowReducer(shown, { type: 'ideasLoaded', ideas: [idea('MENEMEN')] });

    expect(state.view).toMatchObject({ load: IdeasLoad.Exhausted });
  });

  it('ignores a page that arrives when nothing is loading, or outside the ideas step', () => {
    const idle = ideasShown(IdeasLoad.Idle);

    expect(fridgeFlowReducer(idle, { type: 'ideasLoaded', ideas: [idea('x')] })).toBe(idle);
    expect(fridgeFlowReducer(initialFridgeFlow(), { type: 'ideasLoaded', ideas: [idea('x')] }).view.step).toBe(FridgeStep.Capture);
  });

  it('asks for more only when settled, and not twice', () => {
    const idle = ideasShown(IdeasLoad.Idle);
    const asking = fridgeFlowReducer(idle, { type: 'moreStarted' });

    expect(asking.view).toMatchObject({ load: IdeasLoad.More });
    expect(fridgeFlowReducer(asking, { type: 'moreStarted' })).toBe(asking);
    expect(fridgeFlowReducer(initialFridgeFlow(), { type: 'moreStarted' }).view.step).toBe(FridgeStep.Capture);
  });

  it('returns to the ingredients with the failure when the first page fails', () => {
    const failure = new NetworkFailure('offline');
    const view = fridgeFlowReducer(ideasShown(IdeasLoad.First), { type: 'ideasFailed', failure }).view;

    expect(view.step === FridgeStep.Ingredients && view.failure).toBe(failure);
  });

  it('keeps the ideas shown when a later page fails', () => {
    const view = fridgeFlowReducer(ideasShown(IdeasLoad.More, [idea('a')]), { type: 'ideasFailed', failure: new NetworkFailure() }).view;

    expect(view).toMatchObject({ step: FridgeStep.Ideas, load: IdeasLoad.Idle });
  });

  it('shows the limit screen when the quota is spent, and ignores a failure outside the ideas step', () => {
    expect(fridgeFlowReducer(ideasShown(), { type: 'ideasFailed', failure: quota }).view.step).toBe(FridgeStep.Limit);
    const capture = initialFridgeFlow();
    expect(fridgeFlowReducer(capture, { type: 'ideasFailed', failure: quota })).toBe(capture);
  });

  it('remembers which ideas were added to the shopping list, only while on the ideas step', () => {
    const state = fridgeFlowReducer(ideasShown(), { type: 'addedToList', title: 'Menemen' });
    const capture = initialFridgeFlow();

    expect(state.view.step === FridgeStep.Ideas && state.view.added).toEqual(['Menemen']);
    expect(fridgeFlowReducer(capture, { type: 'addedToList', title: 'x' })).toBe(capture);
  });
});

describe('fridgeFlowReducer: back', () => {
  it('goes from ideas to ingredients, and from ingredients or nothing-found to capture', () => {
    expect(fridgeFlowReducer(ideasShown(), { type: 'back' }).view.step).toBe(FridgeStep.Ingredients);
    expect(fridgeFlowReducer(withChips('a'), { type: 'back' }).view.step).toBe(FridgeStep.Capture);
    expect(run([{ type: 'scanSucceeded', ingredients: [] }, { type: 'back' }], analysing()).view.step).toBe(FridgeStep.Capture);
  });

  it('stays where it is on capture, analysing and limit', () => {
    const capture = initialFridgeFlow();
    const limit = run([{ type: 'scanFailed', failure: quota }], analysing());

    expect(fridgeFlowReducer(capture, { type: 'back' })).toBe(capture);
    expect(fridgeFlowReducer(analysing(), { type: 'back' }).view.step).toBe(FridgeStep.Analysing);
    expect(fridgeFlowReducer(limit, { type: 'back' })).toBe(limit);
  });
});
