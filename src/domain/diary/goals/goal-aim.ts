/** What someone wants their daily goals to do to their weight. */
export const GoalAim = {
  Lose: 'lose',
  Keep: 'keep',
  Gain: 'gain',
} as const;

export type GoalAimType = (typeof GoalAim)[keyof typeof GoalAim];
