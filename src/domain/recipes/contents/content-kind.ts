/** What an ingredient may hold that somebody avoids. Keep in step with recipely-backend `domain/recipes/contents/content-kind.ts`. */
export const ContentKind = {
  Gluten: 'gluten',
  Milk: 'milk',
  Eggs: 'eggs',
  Peanuts: 'peanuts',
  TreeNuts: 'treeNuts',
  Soy: 'soy',
  Fish: 'fish',
  Shellfish: 'shellfish',
  Sesame: 'sesame',
  Mustard: 'mustard',
  Celery: 'celery',
  Pork: 'pork',
  Alcohol: 'alcohol',
  Meat: 'meat',
  Honey: 'honey',
} as const;

export type ContentKindType = (typeof ContentKind)[keyof typeof ContentKind];
