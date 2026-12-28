/** What a household shares, as the pulse names it. */
export const SharedThing = {
  Shopping: 'shopping',
  Plan: 'plan',
} as const;

export type SharedThingType = (typeof SharedThing)[keyof typeof SharedThing];
