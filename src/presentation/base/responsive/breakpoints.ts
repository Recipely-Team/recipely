/**
 * Width thresholds used across the app to decide which layout adapts to the
 * viewport. Mobile-first; everything below `tablet` renders the mobile shell.
 * Above `desktop` we render the web shell (sticky header + grids + caps).
 */
export const BREAKPOINTS = {
  tablet: 768,
  desktop: 900,
  wide: 1200,
} as const;

/**
 * Per-route content max-width caps on an expanded viewport. Mobile-first
 * screens (profile, createRecipe, settings, etc.) need a container or their
 * full-width controls span the whole desktop viewport.
 *
 * Browsing grids are capped far wider than reading surfaces on purpose. A cap
 * is a readability constraint — a 2000px line of instructions is unreadable,
 * which is why `recipeDetail` and the forms stay narrow. A grid of cards has no
 * line length to protect, so the same 1200 there just froze the feed at three
 * columns from a 1200px window all the way to a 4K one, wasting every pixel
 * past the cap.
 */
export const WEB_CONTENT_MAX_WIDTH = {
  default: 1200,
  recipes: 1720,
  myRecipes: 1720,
  profile: 720,
  /** Profile's two columns on a wide window: the identity card beside the settings. */
  profileWide: 1200,
  createRecipe: 760,
  aiGenerate: 760,
  importRecipe: 560,
  /** Cook from my fridge: a reading-width flow. */
  fridge: 560,
  /** Its ideas step, a grid of cards on a wide window. */
  fridgeIdeas: 920,
  recipeDetail: 980,
  /** Six creator cards across, as the prototype's Explore row. */
  creators: 1200,
  /** A creator's header reads like a profile; their recipe grid below shares the cap. */
  creatorProfile: 980,
  /** One collection: a recipe grid, three across at most. */
  collection: 980,
  notifications: 720,
  shoppingList: 720,
  blocked: 720,
  diet: 720,
  household: 720,
  /** The chef's wardrobe: preview column plus a four-across grid. */
  chef: 1080,
  /** The Games hub: two columns of game cards. */
  games: 960,
  diary: 1200,
  settings: 720,
  forms: 480,
} as const;
