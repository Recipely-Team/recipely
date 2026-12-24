/** The meal review: what a parsed row says about its figures, the note about estimates, and the failures with no action. */
import { NetworkFailure } from '@core/failure';
import { ErrorMessageKey } from '@core/failure/error-message-key';
import { MealSlot } from '@domain/diary/meal-slot';
import { MealParseNote, type MealParseNoteType } from '@domain/diary/meal/meal-parse-note';
import { mealCandidateOf } from '@domain/diary/__fixtures__/meal-candidate-of';
import { nutrientsOf } from '@domain/diary/__fixtures__/nutrients-of';
import { pressByLabel, pressByText, renderComponent, resolvePressStyles, textContent, typeIntoLabel } from '@presentation/base/test-support/render-component';
import { MealLogBody } from '@presentation/base/widgets/diary/add-food/meal/meal-log-body';
import { MealLogEntryButton } from '@presentation/base/widgets/diary/add-food/meal/meal-log-entry-button';
import { MealLogPhase } from '@presentation/base/widgets/diary/add-food/meal/state/meal-log-phase';
import type { MealLog } from '@presentation/base/widgets/diary/add-food/meal/state/meal-log';
import type { MealReviewRow } from '@presentation/base/widgets/diary/add-food/meal/state/meal-review-row';
import type { MealLogState } from '@presentation/base/widgets/diary/add-food/meal/state/meal-log-state';
import { t } from '@presentation/i18n';

/** A transport failure the server tagged with a catalogue key, as a quota or outage reply is. */
class KeyedFailure extends NetworkFailure {
  constructor(key: string) {
    super('keyed');
    Object.defineProperty(this, 'messageKey', { value: key });
  }
}

const logOf = (state: MealLogState, over: Partial<MealLog> = {}): MealLog => ({
  state,
  text: '',
  setText: jest.fn(),
  photoDenied: false,
  parseText: jest.fn(),
  pickPhoto: jest.fn(),
  retry: jest.fn(),
  edit: jest.fn(),
  toggle: jest.fn(),
  setGrams: jest.fn(),
  selectedCount: 1,
  selectedCalories: 200,
  add: jest.fn().mockResolvedValue(undefined),
  ...over,
});

const rowOf = (label: string, over: Partial<Parameters<typeof mealCandidateOf>[0]> = {}): MealReviewRow => ({
  key: label,
  candidate: mealCandidateOf({ label, ...over }),
  included: true,
  gramsText: '150',
});

const review = (rows: readonly MealReviewRow[], note: MealParseNoteType | null = null): MealLogState => ({ phase: MealLogPhase.Review, rows, note }) as MealLogState;

const mount = (log: MealLog) => renderComponent(<MealLogBody log={log} meal={MealSlot.Lunch} isSubmitting={false} />).root;

describe('MealLogBody review rows', () => {
  it('tags a row whose figures are the model’s estimate and shows its macros', () => {
    const texts = textContent(mount(logOf(review([rowOf('Pilav', { estimated: true })]))));

    expect(texts).toContain(t().diary.mealLogEstimated);
    expect(texts.some((text) => text.includes(t().diary.macroProteinShort))).toBe(true);
  });

  it('does not tag a row that matched the food list', () => {
    expect(textContent(mount(logOf(review([rowOf('Menemen')]))))).not.toContain(t().diary.mealLogEstimated);
  });

  it('shows calories alone for a food without macros', () => {
    const texts = textContent(mount(logOf(review([rowOf('Çay', { portion: nutrientsOf({ calories: 2 }) })]))));

    expect(texts.some((text) => text.includes(t().nutrition.kcal) && !text.includes(t().diary.macroProteinShort))).toBe(true);
  });

  it('sends the grams typed for a row to the log under that row’s key', () => {
    const log = logOf(review([rowOf('Pilav')]));

    typeIntoLabel(mount(log), t().diary.mealLogGrams.replace('{name}', 'Pilav'), '200');

    expect(log.setGrams).toHaveBeenCalledWith('Pilav', '200');
  });

  it('puts the ticked count and calories on the add button', () => {
    const log = logOf(review([rowOf('Pilav')]), { selectedCount: 2, selectedCalories: 1460 });

    expect(textContent(mount(log))).toContain(t().diary.mealLogAdd.replace('{n}', '2').replace('{k}', '1,460'));
  });
});

describe('MealLogBody review note', () => {
  it('warns that some values are rough when the parser said so', () => {
    const texts = textContent(mount(logOf(review([rowOf('Pilav')], MealParseNote.SomeEstimated))));

    expect(texts.some((text) => text.includes(t().diary.mealLogSomeEstimated))).toBe(true);
  });

  it('shows only the standing disclaimer otherwise', () => {
    const texts = textContent(mount(logOf(review([rowOf('Pilav')]))));

    expect(texts).toContain(t().diary.mealLogDisclaimer);
    expect(texts.some((text) => text.includes(t().diary.mealLogSomeEstimated))).toBe(false);
  });

  it('starts over from the link under the list, which dims while pressed', () => {
    const log = logOf(review([rowOf('Pilav')]));
    const root = mount(log);

    pressByText(root, t().diary.mealLogStartOver);

    expect(log.edit).toHaveBeenCalledTimes(1);
    const opacities = [true, false].map((pressed) =>
      resolvePressStyles(root, { pressed }).flat(2).find((entry) => typeof entry === 'object' && entry !== null && 'opacity' in entry),
    );
    expect(opacities[0]).not.toEqual(opacities[1]);
  });
});

describe('MealLogBody failures', () => {
  it.each([ErrorMessageKey.mealParseQuotaExceeded, ErrorMessageKey.mealParseUnavailable])('offers no action when the service says %s', (key) => {
    const log = logOf({ phase: MealLogPhase.Failed, failure: new KeyedFailure(key), retry: { kind: 'text' } } as unknown as MealLogState);
    const root = mount(log);

    expect(root.findAll((node) => typeof node.props['onPress'] === 'function' && textContent(node).includes(t().errors.retry))).toHaveLength(0);
    expect(root.findAll((node) => typeof node.props['onPress'] === 'function' && textContent(node).includes(t().diary.mealLogEdit))).toHaveLength(0);
  });
});

describe('MealLogEntryButton', () => {
  it('opens the meal description and dims while pressed', () => {
    const onPress = jest.fn();
    const { root } = renderComponent(<MealLogEntryButton onPress={onPress} />);

    pressByLabel(root, t().diary.mealLogEntry);

    expect(onPress).toHaveBeenCalledTimes(1);
    const [pressed, resting] = [true, false].map((state) => JSON.stringify(resolvePressStyles(root, { pressed: state })));
    expect(pressed).not.toBe(resting);
  });
});
