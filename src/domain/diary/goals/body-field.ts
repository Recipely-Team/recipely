import type { BodyProfileProps } from '@domain/diary/goals/body-profile-props';

/** The measurements that have a range. */
export type BodyFieldType = Exclude<keyof BodyProfileProps, 'sex'>;
