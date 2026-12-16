import { CharConstants } from '@core/constants';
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
    cm: CharConstants.empty,
    kg: CharConstants.empty,
    feet: CharConstants.empty,
    inches: CharConstants.empty,
    pounds: CharConstants.empty,
    age: CharConstants.empty,
  },
};
