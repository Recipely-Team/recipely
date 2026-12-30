import { Chars } from '@shared-kernel/core';
import { ActivityLevel } from '@domain/diary/goals/activity-level';
import { BodySex } from '@domain/diary/goals/body-sex';
import { GoalAim } from '@domain/diary/goals/goal-aim';
import type { BodyForm } from '@presentation/app/diary/model/goals/body-form';

/** The questions as they first open; only the three measurements must be filled in. */
export const EMPTY_BODY_FORM: BodyForm = {
  aim: GoalAim.Keep,
  isImperial: false,
  sex: BodySex.Unspecified,
  activity: ActivityLevel.Light,
  values: {
    cm: Chars.empty,
    kg: Chars.empty,
    feet: Chars.empty,
    inches: Chars.empty,
    pounds: Chars.empty,
    age: Chars.empty,
  },
};
