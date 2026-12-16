import { useState } from 'react';
import { BodyProfile } from '@domain/diary/goals/body-profile';
import type { SuggestedGoals } from '@domain/diary/goals/suggested-goals';
import type { NutritionGoals } from '@domain/diary/nutrition/nutrition-goals';
import { EMPTY_BODY_FORM } from '@presentation/app/diary/model/goals/empty-body-form';
import type { GoalsWorkOut } from '@presentation/app/diary/model/goals/goals-work-out';
import { readBodyForm } from '@presentation/app/diary/model/goals/read-body-form';
import { switchBodyUnits } from '@presentation/app/diary/model/goals/switch-body-units';
import { useTranslations } from '@presentation/i18n';

/**
 * The "Work out my goals" questions inside the Daily goals sheet.
 *
 * @remarks
 * - **The answers are never stored**: the sheet opens with empty questions every time.
 * - **It only fills the fields**; saving stays the user's own press.
 * - **Mistakes show after the first try** and clear as each one is fixed.
 */
export const useGoalsWorkOut = (isVisible: boolean, waterGlasses: number, onWorkedOut: (goals: NutritionGoals) => void): GoalsWorkOut => {
  const t = useTranslations();
  const [form, setForm] = useState(EMPTY_BODY_FORM);
  const [isAsking, setAsking] = useState(false);
  const [hasTried, setTried] = useState(false);
  const [made, setMade] = useState<SuggestedGoals | null>(null);
  const [wasVisible, setWasVisible] = useState(isVisible);
  if (isVisible !== wasVisible) {
    setWasVisible(isVisible);
    if (isVisible) {
      setForm(EMPTY_BODY_FORM);
      setAsking(false);
      setTried(false);
      setMade(null);
    }
  }

  const measured = readBodyForm(form);
  const finish = (): void => {
    const body = BodyProfile.create(measured);
    const suggested = body.ok ? body.value.suggestGoals(form.activity, form.aim, waterGlasses) : body;
    if (!suggested.ok) return setTried(true);
    setMade(suggested.value);
    setAsking(false);
    onWorkedOut(suggested.value.goals);
  };

  const strings = t.diary.workOut;
  return {
    isAsking,
    form,
    wrongFields: hasTried ? BodyProfile.invalidFields(measured) : [],
    note: made === null ? null : made.keepsWeightInstead ? strings.keepsSteady : strings.done,
    ask: () => setAsking(true),
    goBack: () => setAsking(false),
    change: (changes) => setForm((current) => ({ ...current, ...changes })),
    type: (field, value) => setForm((current) => ({ ...current, values: { ...current.values, [field]: value } })),
    setImperial: (isImperial) => setForm((current) => switchBodyUnits(current, isImperial)),
    finish,
    forget: () => setMade(null),
  };
};
