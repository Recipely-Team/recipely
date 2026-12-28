import { ContentKind } from '@domain/recipes/contents/content-kind';

/** What can be avoided one by one, in the order the screen lists it. Meat and honey only come with a diet. */
export const AVOIDABLE_KINDS = [
  ContentKind.Gluten,
  ContentKind.Milk,
  ContentKind.Eggs,
  ContentKind.Peanuts,
  ContentKind.TreeNuts,
  ContentKind.Soy,
  ContentKind.Fish,
  ContentKind.Shellfish,
  ContentKind.Sesame,
  ContentKind.Mustard,
  ContentKind.Celery,
  ContentKind.Pork,
  ContentKind.Alcohol,
] as const;

export type AvoidableKindType = (typeof AVOIDABLE_KINDS)[number];
