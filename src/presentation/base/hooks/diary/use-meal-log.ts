import { useCallback, useEffect, useEffectEvent, useRef, useState } from 'react';
import { Chars, Numbers } from '@shared-kernel/core';
import type { MealSlotType } from '@domain/diary/meal-slot';
import type { MealCandidate } from '@domain/diary/meal/meal-candidate';
import type { MealParseInputType } from '@domain/diary/meal/meal-parse-input';
import { MealParseInputKind } from '@domain/diary/meal/meal-parse-input-kind';
import { useStores } from '@presentation/bootstrap/use-stores';
import { toPhotoNote } from '@domain/common/photo-note';
import { useMealPhotoPick } from '@presentation/base/hooks/diary/use-meal-photo-pick';
import { toMealPhotoInput } from '@presentation/base/utils/diary/to-meal-photo-input';
import type { PickedPhoto } from '@presentation/base/photo-pick/picked-photo';
import type { RecoveredPhotos } from '@presentation/base/photo-pick/recovered-photos';
import { parseDecimalInput } from '@presentation/base/utils/diary/parse-decimal-input';
import { MealLogPhase } from '@presentation/base/widgets/diary/add-food/meal/state/meal-log-phase';
import type { MealLogState } from '@presentation/base/widgets/diary/add-food/meal/state/meal-log-state';
import type { MealReviewRow } from '@presentation/base/widgets/diary/add-food/meal/state/meal-review-row';
import type { MealLog } from '@presentation/base/widgets/diary/add-food/meal/state/meal-log';
import { useLocale } from '@presentation/i18n';

/** What the panel lends the hook. */
interface MealLogOptions {
  /** The day and meal the sheet logs to. */
  date: string;
  meal: MealSlotType;
  /** A description to parse at once (the assistant's `logMeal`); null waits for the user. */
  initialText: string | null;
  /** A photo that came back after Android closed the app; read at once, like `initialText`. */
  initialPhoto: RecoveredPhotos | null;
  /** Logs the chosen candidates in `meal`; resolves one flag per candidate, true when it was saved. */
  onLog: (candidates: readonly MealCandidate[], meal: MealSlotType) => Promise<readonly boolean[]>;
}

const rowOf = (candidate: MealCandidate, index: number): MealReviewRow => ({
  key: String(index),
  candidate,
  included: true,
  gramsText: String(candidate.grams),
});

/**
 * "Describe or photograph your meal": a description or photo → the parser →
 * an editable confirm list → the chosen rows logged through the sheet's writes.
 *
 * @remarks
 * - **Page-scoped state** (like the auth forms): the list lives while the Add
 *   food sheet is open, and nothing else reads it.
 * - **Only the latest parse lands**: a late answer after "Start over" or a
 *   second parse is dropped.
 * - **Grams rescale through `MealCandidate.withGrams`** — the rule is the
 *   domain's; a box that does not read as a number keeps the last amount.
 * - **A partial save keeps the rows that failed**, so "Add" retries only them;
 *   a full save leaves the list as it was while the sheet closes.
 */
export const useMealLog = ({ date, meal, initialText, initialPhoto, onLog }: MealLogOptions): MealLog => {
  const { parseMeal } = useStores();
  const locale = useLocale();
  const pickPhotoInput = useMealPhotoPick(locale, { date, slot: meal });
  // A description handed in at mount is being parsed from the first render.
  const [state, setState] = useState<MealLogState>({
    phase: initialText === null && initialPhoto?.photos[Numbers.zero] === undefined ? MealLogPhase.Compose : MealLogPhase.Parsing,
  });
  const [text, setText] = useState(initialText ?? initialPhoto?.note.text ?? Chars.empty);
  const [isPhotoDenied, setPhotoDenied] = useState(false);
  const latest = useRef(Numbers.zero);

  /** The state a parse leads to, or null when a later request superseded it. */
  const request = useCallback(
    async (input: MealParseInputType): Promise<MealLogState | null> => {
      latest.current += Numbers.one;
      const ticket = latest.current;
      const result = await parseMeal.execute(input);
      if (ticket !== latest.current) return null;
      return result.ok
        ? { phase: MealLogPhase.Review, rows: result.value.items.map(rowOf), note: result.value.note }
        : { phase: MealLogPhase.Failed, failure: result.failure, retry: input };
    },
    [parseMeal],
  );
  const land = (next: MealLogState | null): void => {
    if (next !== null) setState(next);
  };
  const parse = useCallback(
    async (input: MealParseInputType): Promise<void> => {
      setState({ phase: MealLogPhase.Parsing });
      land(await request(input));
    },
    [request],
  );

  // A new assistant description replaces the field in the render it arrives in, and is parsed.
  const [described, setDescribed] = useState(initialText);
  if (initialText !== described) {
    setDescribed(initialText);
    if (initialText !== null) {
      setText(initialText);
      setState({ phase: MealLogPhase.Parsing });
    }
  }
  const parseDescription = useEffectEvent((description: string) => {
    void request({ kind: MealParseInputKind.Text, text: description, locale }).then(land);
  });
  useEffect(() => {
    if (initialText !== null) parseDescription(initialText);
  }, [initialText]);

  const parseRecovered = useEffectEvent((photo: PickedPhoto) => {
    void toMealPhotoInput(photo, locale, toPhotoNote(text)).then(request).then(land);
  });
  useEffect(() => {
    const photo = initialPhoto?.photos[Numbers.zero];
    if (photo !== undefined) parseRecovered(photo);
  }, [initialPhoto]);

  const updateRows = (change: (row: MealReviewRow) => MealReviewRow) =>
    setState((s) => (s.phase === MealLogPhase.Review ? { ...s, rows: s.rows.map(change) } : s));

  const rows = state.phase === MealLogPhase.Review ? state.rows : [];
  const chosen = rows.filter((row) => row.included);

  return {
    state,
    text,
    setText,
    photoDenied: isPhotoDenied,
    parseText: () => void parse({ kind: MealParseInputKind.Text, text, locale }),
    pickPhoto: () => {
      setPhotoDenied(false);
      void pickPhotoInput(text).then((picked) => {
        if (picked.photo !== null) void parse(picked.photo);
        else if (picked.denied) setPhotoDenied(true);
      });
    },
    retry: () => {
      if (state.phase === MealLogPhase.Failed) void parse(state.retry);
    },
    edit: () => {
      latest.current += Numbers.one;
      setState({ phase: MealLogPhase.Compose });
    },
    toggle: (key) => updateRows((row) => (row.key === key ? { ...row, included: !row.included } : row)),
    setGrams: (key, value) =>
      updateRows((row) => {
        if (row.key !== key) return row;
        const grams = parseDecimalInput(value);
        const candidate = grams !== null && grams > Numbers.zero ? row.candidate.withGrams(grams) : row.candidate;
        return { ...row, candidate, gramsText: value };
      }),
    selectedCount: chosen.length,
    selectedCalories: chosen.reduce((sum, row) => sum + row.candidate.nutrients().calories, Numbers.zero),
    add: async (chosenMeal) => {
      if (chosen.length === Numbers.zero) return;
      const saved = await onLog(chosen.map((row) => row.candidate), chosenMeal);
      if (saved.every(Boolean)) return;
      const savedKeys = new Set(chosen.filter((_, i) => saved[i] === true).map((row) => row.key));
      setState((s) => (s.phase === MealLogPhase.Review ? { ...s, rows: s.rows.filter((row) => !savedKeys.has(row.key)) } : s));
    },
  };
};
