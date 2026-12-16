import type { ActivityLevelType } from '@domain/diary/goals/activity-level';
import type { BodySexType } from '@domain/diary/goals/body-sex';
import type { GoalAimType } from '@domain/diary/goals/goal-aim';
import type { BodyFormFieldType } from '@presentation/app/diary/model/goals/body-form-field';

/** What someone has answered so far, the numbers as typed. */
export interface BodyForm {
  readonly aim: GoalAimType;
  readonly isImperial: boolean;
  readonly sex: BodySexType;
  readonly activity: ActivityLevelType;
  readonly values: Readonly<Record<BodyFormFieldType, string>>;
}
