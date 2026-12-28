/** How somebody eats. What each one leaves out is `DietProfile`'s to say. */
export const Diet = {
  None: 'none',
  Vegetarian: 'vegetarian',
  Vegan: 'vegan',
  Pescatarian: 'pescatarian',
} as const;

export type DietType = (typeof Diet)[keyof typeof Diet];
