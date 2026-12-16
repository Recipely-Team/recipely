/** The sex the resting-energy formula asks for; it can be left out. */
export const BodySex = {
  Female: 'female',
  Male: 'male',
  Unspecified: 'unspecified',
} as const;

export type BodySexType = (typeof BodySex)[keyof typeof BodySex];
