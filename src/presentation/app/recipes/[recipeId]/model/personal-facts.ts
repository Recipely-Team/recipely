import { CharConstants } from '@core/constants';
import type { DietCheck } from '@domain/diet/diet-check';
import { DietCheckStatus } from '@domain/diet/diet-check-status';

/** The viewer's note and what they avoid in this recipe, as screen-line parts; nothing when they have neither. */
export const personalFacts = (note: string | null, check: DietCheck): readonly string[] => [
  ...(note === null ? [] : [`myNote="${note}"`]),
  ...(check.status === DietCheckStatus.NotAsked ? [] : [`dietCheck=${check.status}`]),
  ...(check.status === DietCheckStatus.Found ? [`avoidedHere=${check.kinds.join(CharConstants.comma)}`] : []),
];
