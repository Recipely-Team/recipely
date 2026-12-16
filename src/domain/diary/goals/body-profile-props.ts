import type { BodySexType } from '@domain/diary/goals/body-sex';

/** The measurements a `BodyProfile` is built from. */
export interface BodyProfileProps {
  readonly ageYears: number;
  readonly heightCm: number;
  readonly weightKg: number;
  readonly sex: BodySexType;
}
