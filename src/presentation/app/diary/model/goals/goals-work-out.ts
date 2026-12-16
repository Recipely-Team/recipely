import type { BodyFieldType } from '@domain/diary/goals/body-field';
import type { BodyForm } from '@presentation/app/diary/model/goals/body-form';
import type { BodyFormFieldType } from '@presentation/app/diary/model/goals/body-form-field';

/** The "Work out my goals" questions, as `useGoalsWorkOut` exposes them. */
export interface GoalsWorkOut {
  /** The questions are showing instead of the goal fields. */
  isAsking: boolean;
  form: BodyForm;
  /** The measurements to mark as wrong; empty until the first try. */
  wrongFields: readonly BodyFieldType[];
  /** The line above the filled-in goals, or null when nothing was worked out. */
  note: string | null;
  ask: () => void;
  goBack: () => void;
  change: (changes: Partial<Omit<BodyForm, 'values' | 'isImperial'>>) => void;
  type: (field: BodyFormFieldType, value: string) => void;
  setImperial: (isImperial: boolean) => void;
  /** Fills the goal fields, or marks what is missing. */
  finish: () => void;
  /** The fields no longer hold the worked-out goals, so the line above them goes. */
  forget: () => void;
}
