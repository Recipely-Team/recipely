/**
 * Every backend endpoint path in one place. Paths are relative — `AxiosHttpClient`
 * prepends `API_BASE_URL`. Parameterised endpoints are builders that
 * encodeURIComponent their segments, matching the former inline templates.
 */
export const ApiRoutes = {
  games: {
    /** GET: the live games, localised (public). The hub is built from it, so new games need no release. */
    catalog: '/games',
    /** POST: a 10-minute token the game's own server verifies (signed in only). */
    session: (gameId: string): string => `/games/${encodeURIComponent(gameId)}/session`,
  },
  auth: {
    login: '/auth/login',
    register: '/auth/register',
    registerVerify: '/auth/register/verify',
    /** The emailed "finish creating my account" link: token in, session out. */
    registerVerifyLink: '/auth/register/verify-link',
    registerResend: '/auth/register/resend',
    social: '/auth/social',
    forgotPassword: '/auth/forgot-password',
    resetPassword: '/auth/reset-password',
    /** Trades the refresh token (body on native, cookie on web) for a new session. */
    refresh: '/auth/refresh',
    /** Revokes the refresh token's sign-in. */
    logout: '/auth/logout',
  },
  me: {
    root: '/me',
    profile: '/me/profile',
    favorites: '/me/favorites',
    likes: '/me/likes',
    recipes: '/me/recipes',
    /** The people the viewer blocked. */
    blocks: '/me/blocks',
    /** The signed-in user's creator claims: PUT `{ platform, handle }` to request one. */
    creator: '/me/creator',
    /** GET the chef to draw (premium items swapped once premium lapses), PUT a new look. */
    chef: '/me/chef',
    /** DELETE clears one platform's claim, whatever its status. */
    creatorPlatform: (platform: string): string => `/me/creator/${encodeURIComponent(platform)}`,
    deviceToken: '/me/device-token',
    devices: '/me/devices',
    notifications: '/me/notifications',
    notificationsReadAll: '/me/notifications/read-all',
    notificationRead: (id: string): string =>
      `/me/notifications/${encodeURIComponent(id)}/read`,
  },
  /** The viewer's folders of saved recipes (backend #486). */
  collections: {
    /** GET a page (`recipeId` adds `hasRecipe`); POST `{ name }`. */
    root: '/me/collections',
    /** GET, PATCH `{ name }`, DELETE. */
    one: (id: string): string => `/me/collections/${encodeURIComponent(id)}`,
    /** GET a page of the collection's recipes. */
    recipes: (id: string): string => `/me/collections/${encodeURIComponent(id)}/recipes`,
    /** PUT files the recipe (and saves it); DELETE takes it out. */
    recipe: (id: string, recipeId: string): string =>
      `/me/collections/${encodeURIComponent(id)}/recipes/${encodeURIComponent(recipeId)}`,
  },
  shopping: {
    /** GET a page; DELETE empties the list. */
    list: '/me/shopping-list',
    /** GET `{ unchecked }` — the cart badge (backend #394). */
    summary: '/me/shopping-list/summary',
    /** POST a batch of lines. */
    items: '/me/shopping-list/items',
    /** DELETE every checked line. */
    checked: '/me/shopping-list/items/checked',
    item: (id: string): string => `/me/shopping-list/items/${encodeURIComponent(id)}`,
  },
  household: {
    /** GET it, POST starts one, DELETE leaves it. */
    root: '/me/household',
    /** GET two short texts that change with the shared list and plan. */
    pulse: '/me/household/pulse',
    /** POST makes a new code. */
    invite: '/me/household/invite',
    /** GET who a code leads to. */
    preview: (code: string): string => `/me/household/invites/${encodeURIComponent(code)}`,
    join: '/me/household/join',
    member: (userId: string): string => `/me/household/members/${encodeURIComponent(userId)}`,
  },
  /** The viewer's weekly meal plan (backend #392); range routes take `from` / `to`. */
  mealPlan: {
    /** GET a range; DELETE clears it. */
    root: '/me/meal-plan',
    ingredients: '/me/meal-plan/ingredients',
    copy: '/me/meal-plan/copy',
    /** GET a drafted week from saved, liked and own recipes (recipely-backend #419). */
    suggestion: '/me/meal-plan/suggestion',
    entries: '/me/meal-plan/entries',
    entry: (id: string): string => `/me/meal-plan/entries/${encodeURIComponent(id)}`,
    /** POST marks eaten (logs to the diary); DELETE takes it back. */
    entryEaten: (id: string): string => `/me/meal-plan/entries/${encodeURIComponent(id)}/eaten`,
  },
  /** Cook from my fridge; both calls share the user's daily AI allowance. */
  fridge: {
    /** POST multipart `photos` (1–3) + optional `locale`. */
    scan: '/fridge/scan',
    /** POST JSON ingredients + filters. */
    ideas: '/fridge/ideas',
  },
  recipes: {
    root: '/recipes',
    trending: '/recipes/trending',
    cuisines: '/recipes/cuisines',
    categories: '/recipes/categories',
    generate: '/recipes/generate',
    /** Queues a background import and returns a job id, instead of waiting ~2 min. */
    importJobs: '/recipes/import/jobs',
    importJob: (id: string): string => `/recipes/import/jobs/${encodeURIComponent(id)}`,
    /** Photos of a recipe's pages, or a PDF, read into a draft (multipart, synchronous). */
    importFile: '/recipes/import/file',
    refine: '/recipes/refine',
    withMedia: '/recipes/with-media',
    drafts: '/recipes/drafts',
    draftsLatest: '/recipes/drafts/latest',
    byId: (id: string): string => `/recipes/${encodeURIComponent(id)}`,
    draft: (id: string): string => `/recipes/drafts/${encodeURIComponent(id)}`,
    like: (id: string): string => `/recipes/${encodeURIComponent(id)}/like`,
    favorite: (id: string): string => `/recipes/${encodeURIComponent(id)}/favorite`,
    /** The owner's gallery: one photo added, or one taken back off. */
    media: (id: string): string => `/recipes/${encodeURIComponent(id)}/media`,
    mediaItem: (id: string, mediaId: string): string =>
      `/recipes/${encodeURIComponent(id)}/media/${encodeURIComponent(mediaId)}`,
    /** The cover photo, removed everywhere it appears. */
    cover: (id: string): string => `/recipes/${encodeURIComponent(id)}/cover`,
    /** The caller's private note. */
    note: (id: string): string => `/recipes/${encodeURIComponent(id)}/note`,
    /** Owner: offer a private recipe for publishing. */
    publish: (id: string): string => `/recipes/${encodeURIComponent(id)}/publish`,
    /** Owner: take a recipe back to private. */
    unpublish: (id: string): string => `/recipes/${encodeURIComponent(id)}/unpublish`,
    comments: (recipeId: string): string =>
      `/recipes/${encodeURIComponent(recipeId)}/comments`,
    comment: (recipeId: string, commentId: string): string =>
      `/recipes/${encodeURIComponent(recipeId)}/comments/${encodeURIComponent(commentId)}`,
    commentLike: (recipeId: string, commentId: string): string =>
      `/recipes/${encodeURIComponent(recipeId)}/comments/${encodeURIComponent(commentId)}/like`,
    commentReport: (recipeId: string, commentId: string): string =>
      `/recipes/${encodeURIComponent(recipeId)}/comments/${encodeURIComponent(commentId)}/report`,
    cookedPhotos: (recipeId: string): string => `/recipes/${encodeURIComponent(recipeId)}/cooked-photos`,
    cookedPhoto: (recipeId: string, photoId: string): string =>
      `/recipes/${encodeURIComponent(recipeId)}/cooked-photos/${encodeURIComponent(photoId)}`,
    cookedPhotoReport: (recipeId: string, photoId: string): string =>
      `/recipes/${encodeURIComponent(recipeId)}/cooked-photos/${encodeURIComponent(photoId)}/report`,
  },
  users: {
    /** Approved creators with a published recipe; the backend registers it before `/users/:id`. */
    creators: '/users/creators',
    byId: (userId: string): string => `/users/${encodeURIComponent(userId)}`,
    /** A user's published recipes; open to guests. */
    recipes: (userId: string): string => `/users/${encodeURIComponent(userId)}/recipes`,
    /** POST to follow, DELETE to stop following (auth). */
    follow: (userId: string): string => `/users/${encodeURIComponent(userId)}/follow`,
    /** POST to block, DELETE to unblock (auth). */
    block: (userId: string): string => `/users/${encodeURIComponent(userId)}/block`,
  },
  feedback: '/feedback',
  /** The admin panel's on/off overrides of the app's feature flags; open to guests. */
  flags: '/flags',
  /** What this build must do: up to date, update available, update required. Open to guests and to blocked builds. */
  appVersion: '/app/version',
  /** Seasonal launch campaigns for this platform and region, running now or within a week. Open to guests. */
  launchCampaigns: '/app/campaigns',
  /** The signed-in user's food diary; every route is scoped to the session's user. */
  diary: {
    day: (date: string): string => `/diary/days/${encodeURIComponent(date)}`,
    dayWater: (date: string): string => `/diary/days/${encodeURIComponent(date)}/water`,
    month: (month: string): string => `/diary/months/${encodeURIComponent(month)}`,
    recent: '/diary/recent',
    entries: '/diary/entries',
    entry: (id: string): string => `/diary/entries/${encodeURIComponent(id)}`,
    goals: '/diary/goals',
    /** Candidate diary items from a meal description (JSON) or photo (multipart). */
    mealParse: '/diary/meal-parse',
    /** What the Add food sheet can log: grouped search, curated catalogue, branded packs, recent foods. */
    foods: {
      search: '/diary/foods/search',
      products: '/diary/foods/products',
      product: (foodId: string): string => `/diary/foods/products/${encodeURIComponent(foodId)}`,
      barcode: (barcode: string): string => `/diary/foods/products/barcode/${encodeURIComponent(barcode)}`,
      categories: '/diary/foods/categories',
      recent: '/diary/foods/recent',
    },
  },
  /** The viewer's Instagram link and comment-to-DM rules (backend #374). */
  instagram: {
    start: '/auth/instagram/start',
    connection: '/me/instagram',
    finalize: '/me/instagram/finalize',
    media: '/me/instagram/media',
    rules: '/me/instagram/rules',
    rule: (id: string): string => `/me/instagram/rules/${encodeURIComponent(id)}`,
    sends: (ruleId: string): string => `/me/instagram/rules/${encodeURIComponent(ruleId)}/sends`,
    stats: '/me/instagram/stats',
    /** No session: the DM's recipe link was opened. */
    dmOpen: (sendId: string): string => `/instagram/dm-sends/${encodeURIComponent(sendId)}/open`,
    dmSave: (sendId: string): string => `/me/instagram/dm-sends/${encodeURIComponent(sendId)}/save`,
  },
  assistant: {
    session: '/assistant/session',
    heartbeat: '/assistant/heartbeat',
    message: '/assistant/message',
    intentToken: '/assistant/intent-token',
  },
  /** App Attest / Play Integrity: the one-time Apple key registration (docs/security.md §Attestation). */
  attestation: {
    /** GET a single-use challenge for attesting a new App Attest key. */
    challenge: '/attestation/challenge',
    /** POST `{ keyId, attestation, challenge }` — registers the attested key's public half. */
    appleKey: '/attestation/apple-key',
  },
  /** Premium: the backend verifies a store purchase with Apple or Google and answers the entitlement. */
  subscriptions: {
    /** POST `{ platform, productId, transactionId, purchaseToken }` → `{ isPremium, expiresAt }`. */
    verify: '/subscriptions/verify',
    /** GET → `{ isPremium, expiresAt }` for the signed-in account. */
    status: '/subscriptions/status',
  },
} as const;
