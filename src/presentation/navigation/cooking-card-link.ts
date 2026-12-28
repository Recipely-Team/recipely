import * as Linking from 'expo-linking';

/** The first part of a cooking card link; no route answers it, `cookingCardRoute` does. */
export const COOKING_CARD_PATH = 'cooking';

/** What a tap on the lock-screen card opens. The card adds `?step=` itself, as the step moves without the app. */
export const cookingCardLink = (recipeId: string): string =>
  Linking.createURL(`/${COOKING_CARD_PATH}/${encodeURIComponent(recipeId)}`);
