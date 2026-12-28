/** The viewer's own recipe lists a search can stay inside; any other id is a collection's. */
export const RecipeListScope = {
  Saved: 'saved',
  Liked: 'liked',
  Created: 'created',
} as const;
