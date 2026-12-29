// The entries in the `errors` i18n namespace (each is { title, body, short }).
//
// Two tiers, in the order the resolver tries them:
//   1. key-tier — copy for one specific backend `messageKey`. Reserved for
//      errors the user can act on DIFFERENTLY than its neighbours (rephrase the
//      prompt vs. retry the AI vs. use an Instagram link vs. request a new code).
//   2. code-tier — the coarse per-`code` buckets, the fallback for every key we
//      have no dedicated copy for (and for any failure with no key at all).
export type FailureContentKeyType =
  // ── code-tier ──────────────────────────────────────────────────────────────
  | 'network'
  | 'timeout'
  | 'server'
  | 'notFound'
  | 'unauthorized'
  | 'forbidden'
  | 'conflict'
  | 'rateLimit'
  | 'validation'
  // Last-resort copy for a cancellation a screen forgot to swallow.
  | 'cancelled'
  | 'unknown'
  // ── key-tier: AI generation ────────────────────────────────────────────────
  | 'aiPromptRejected'
  | 'aiInvalidResponse'
  | 'aiUpstreamFailed'
  | 'aiCooldown'
  | 'aiUsageLimit'
  | 'promptRequired'
  | 'promptTooLong'
  | 'refineInstructionRequired'
  // ── key-tier: link import ──────────────────────────────────────────────────
  | 'importInvalidUrl'
  | 'importUnsupportedSource'
  | 'importFetchFailed'
  | 'importDurationExceeded'
  | 'importNoRecipeFound'
  | 'importNoRecipeOnPage'
  | 'importPageUnreachable'
  | 'importBusy'
  // ── key-tier: file import ──────────────────────────────────────────────────
  | 'importNoFile'
  | 'importUnsupportedFile'
  | 'importTooManyFiles'
  | 'importNoRecipeInFile'
  | 'importUnreadableFile'
  | 'recipeExists'
  | 'nameMeaningless'
  | 'promptMeaningless'
  | 'photoRejected'
  | 'photoUnchecked'
  | 'userUnavailable'
  | 'cookedPhotoLimit'
  // ── key-tier: publishing / editing ─────────────────────────────────────────
  | 'publishRejected'
  | 'publishBlockedCopyright'
  | 'editPublished'
  | 'photoNotFound'
  | 'nothingToEdit'
  // ── key-tier: food diary ───────────────────────────────────────────────────
  | 'diaryEntryNotFound'
  | 'diaryFoodNameTooLong'
  | 'diaryNutrientInvalid'
  | 'diaryGoalInvalid'
  // ── key-tier: meal logging from text or a photo ────────────────────────────
  | 'mealParseInputRequired'
  | 'mealParseTextTooLong'
  | 'mealParseUnsupportedPhoto'
  | 'mealParsePhotoRejected'
  | 'mealParsePhotoUnchecked'
  | 'mealParseQuotaExceeded'
  | 'mealParseUnavailable'
  // ── key-tier: cook from my fridge ─────────────────────────────────────────
  | 'fridgeQuotaExceeded'
  | 'fridgeNoPhotos'
  | 'fridgeTooManyPhotos'
  | 'fridgeUnsupportedPhoto'
  | 'fridgePhotoRejected'
  | 'fridgePhotoUnchecked'
  | 'fridgeNothingRecognised'
  | 'fridgeIngredientsRequired'
  | 'fridgeIngredientsInvalid'
  | 'fridgeUnavailable'
  // ── key-tier: creator tag ──────────────────────────────────────────────────
  | 'creatorHandleInvalid'
  | 'creatorHandleTaken'
  | 'creatorNotPending'
  | 'instagramNotConfigured'
  | 'instagramLinkInvalid'
  | 'instagramAccountLinked'
  | 'instagramNotConnected'
  | 'instagramReturnInvalid'
  // ── key-tier: shopping list ────────────────────────────────────────────────
  | 'shoppingLabelInvalid'
  | 'shoppingAmountInvalid'
  | 'householdTaken'
  | 'householdInviteDead'
  | 'shoppingListFull'
  | 'shoppingListChanged'
  | 'shoppingItemGone'
  // ── key-tier: meal plan ────────────────────────────────────────────────────
  | 'mealPlanEntryGone'
  | 'mealPlanRangeInvalid'
  | 'mealPlanEntryInvalid'
  | 'mealPlanDayFull'
  | 'contentBlocked'
  // ── key-tier: registration / verification ──────────────────────────────────
  | 'emailExists'
  | 'codeInvalid'
  | 'codeExpired'
  | 'codeAttemptsExceeded'
  | 'codeCooldown'
  | 'tooManyAttempts'
  | 'registrationExpired'
  | 'registrationLinkExpired'
  // ── key-tier: media upload ─────────────────────────────────────────────────
  | 'invalidMediaType'
  | 'invalidImageType'
  | 'fileTooLarge'
  // ── key-tier: session / password reset ─────────────────────────────────────
  | 'accountDeleted'
  | 'resetLinkInvalid'
  | 'resetLinkExpired'
  | 'resetLinkUsed'
  | 'passwordTooShort';
