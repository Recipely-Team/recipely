import { ErrorMessageKey } from '@core/failure';
import type { FailureContentKeyType } from '@presentation/base/errors/failure-content-key';

/**
 * The ONLY place a backend error key is turned into user copy.
 *
 * A `code` is lossy — `errors.ai.prompt_rejected` ("we refused your prompt") and
 * `errors.ai.invalid_response` ("the AI answered with nonsense, just retry")
 * both arrive as `unprocessable` → `ValidationFailure`, and the right advice is
 * opposite. The key is what tells them apart.
 *
 * Inclusion rule: a key earns an entry here ONLY when the user's next move
 * differs from that of the coarse code bucket. Purely internal keys
 * (`errors.internal.unexpected`, `errors.ai.provider_not_configured`,
 * `errors.unauthorized.missing_token`, the per-field `errors.validation.*`
 * form errors …) are intentionally absent: they fall back to the code-tier copy,
 * which already says the only useful thing ("something went wrong on our end",
 * "check the highlighted fields"). Never invent scary technical copy for an
 * error the user cannot act on.
 *
 * Unlisted / absent keys resolve to `undefined` and the caller falls back to the
 * code — which is exactly what an older backend (no `messageKey` on the wire)
 * produces, so the fallback path is the one that must always work.
 */
export const MESSAGE_KEY_TO_CONTENT_KEY: Record<string, FailureContentKeyType> = {
  [ErrorMessageKey.aiPromptRejected]: 'aiPromptRejected',
  [ErrorMessageKey.aiInvalidResponse]: 'aiInvalidResponse',
  [ErrorMessageKey.aiUpstreamFailed]: 'aiUpstreamFailed',
  [ErrorMessageKey.aiCooldown]: 'aiCooldown',
  [ErrorMessageKey.aiUsageLimit]: 'aiUsageLimit',
  [ErrorMessageKey.promptRequired]: 'promptRequired',
  [ErrorMessageKey.promptTooLong]: 'promptTooLong',
  [ErrorMessageKey.refineInstructionRequired]: 'refineInstructionRequired',

  [ErrorMessageKey.importInvalidUrl]: 'importInvalidUrl',
  [ErrorMessageKey.importUnsupportedSource]: 'importUnsupportedSource',
  [ErrorMessageKey.importUnsupportedSourceLegacy]: 'importUnsupportedSource',
  [ErrorMessageKey.importFetchFailed]: 'importFetchFailed',
  [ErrorMessageKey.importDurationExceeded]: 'importDurationExceeded',
  [ErrorMessageKey.importNoRecipeFound]: 'importNoRecipeFound',
  [ErrorMessageKey.importNoRecipeOnPage]: 'importNoRecipeOnPage',
  [ErrorMessageKey.importPageUnreachable]: 'importPageUnreachable',
  [ErrorMessageKey.importBusy]: 'importBusy',
  [ErrorMessageKey.importNoFile]: 'importNoFile',
  [ErrorMessageKey.importUnsupportedFile]: 'importUnsupportedFile',
  [ErrorMessageKey.importTooManyFiles]: 'importTooManyFiles',
  [ErrorMessageKey.importNoRecipeInFile]: 'importNoRecipeInFile',
  [ErrorMessageKey.importUnreadableFile]: 'importUnreadableFile',
  [ErrorMessageKey.recipeExists]: 'recipeExists',
  [ErrorMessageKey.nameMeaningless]: 'nameMeaningless',
  [ErrorMessageKey.promptMeaningless]: 'promptMeaningless',
  [ErrorMessageKey.photoRejected]: 'photoRejected',
  [ErrorMessageKey.photoUnchecked]: 'photoUnchecked',
  [ErrorMessageKey.userUnavailable]: 'userUnavailable',
  [ErrorMessageKey.cookedPhotoLimit]: 'cookedPhotoLimit',
  [ErrorMessageKey.publishRejected]: 'publishRejected',
  [ErrorMessageKey.publishBlockedCopyright]: 'publishBlockedCopyright',
  [ErrorMessageKey.editPublished]: 'editPublished',
  [ErrorMessageKey.photoNotFound]: 'photoNotFound',
  [ErrorMessageKey.nothingToEdit]: 'nothingToEdit',

  [ErrorMessageKey.diaryEntryNotFound]: 'diaryEntryNotFound',
  [ErrorMessageKey.diaryFoodNameTooLong]: 'diaryFoodNameTooLong',
  [ErrorMessageKey.diaryNutrientInvalid]: 'diaryNutrientInvalid',
  [ErrorMessageKey.diaryGoalInvalid]: 'diaryGoalInvalid',
  [ErrorMessageKey.mealParseInputRequired]: 'mealParseInputRequired',
  [ErrorMessageKey.mealParseTextTooLong]: 'mealParseTextTooLong',
  [ErrorMessageKey.mealParseUnsupportedPhoto]: 'mealParseUnsupportedPhoto',
  [ErrorMessageKey.mealParsePhotoRejected]: 'mealParsePhotoRejected',
  [ErrorMessageKey.mealParsePhotoUnchecked]: 'mealParsePhotoUnchecked',
  [ErrorMessageKey.mealParseQuotaExceeded]: 'mealParseQuotaExceeded',
  [ErrorMessageKey.mealParseUnavailable]: 'mealParseUnavailable',
  [ErrorMessageKey.fridgeQuotaExceeded]: 'fridgeQuotaExceeded',
  [ErrorMessageKey.fridgeNoPhotos]: 'fridgeNoPhotos',
  [ErrorMessageKey.fridgeTooManyPhotos]: 'fridgeTooManyPhotos',
  [ErrorMessageKey.fridgeUnsupportedPhoto]: 'fridgeUnsupportedPhoto',
  [ErrorMessageKey.fridgePhotoRejected]: 'fridgePhotoRejected',
  [ErrorMessageKey.fridgePhotoUnchecked]: 'fridgePhotoUnchecked',
  [ErrorMessageKey.fridgeNothingRecognised]: 'fridgeNothingRecognised',
  [ErrorMessageKey.fridgeIngredientsRequired]: 'fridgeIngredientsRequired',
  [ErrorMessageKey.fridgeIngredientsInvalid]: 'fridgeIngredientsInvalid',
  [ErrorMessageKey.fridgeUnavailable]: 'fridgeUnavailable',
  [ErrorMessageKey.contentBlocked]: 'contentBlocked',

  [ErrorMessageKey.creatorHandleInvalid]: 'creatorHandleInvalid',
  [ErrorMessageKey.creatorHandleTaken]: 'creatorHandleTaken',
  [ErrorMessageKey.creatorNotPending]: 'creatorNotPending',
  [ErrorMessageKey.instagramNotConfigured]: 'instagramNotConfigured',
  [ErrorMessageKey.instagramLinkInvalid]: 'instagramLinkInvalid',
  [ErrorMessageKey.instagramAccountLinked]: 'instagramAccountLinked',
  [ErrorMessageKey.instagramNotConnected]: 'instagramNotConnected',
  [ErrorMessageKey.instagramReturnInvalid]: 'instagramReturnInvalid',

  [ErrorMessageKey.shoppingLabelRequired]: 'shoppingLabelInvalid',
  [ErrorMessageKey.shoppingLabelTooLong]: 'shoppingLabelInvalid',
  [ErrorMessageKey.shoppingQuantityInvalid]: 'shoppingAmountInvalid',
  [ErrorMessageKey.shoppingUnitTooLong]: 'shoppingAmountInvalid',
  [ErrorMessageKey.householdTaken]: 'householdTaken',
  // The last place went to somebody else between the preview and the tap: for this person the invite is over too.
  [ErrorMessageKey.householdFull]: 'householdInviteDead',
  [ErrorMessageKey.householdInviteDead]: 'householdInviteDead',
  [ErrorMessageKey.shoppingListFull]: 'shoppingListFull',
  [ErrorMessageKey.shoppingListChanged]: 'shoppingListChanged',
  [ErrorMessageKey.shoppingItemNotFound]: 'shoppingItemGone',

  [ErrorMessageKey.mealPlanEntryNotFound]: 'mealPlanEntryGone',
  [ErrorMessageKey.mealPlanRangeInvalid]: 'mealPlanRangeInvalid',
  [ErrorMessageKey.mealPlanEntryInvalid]: 'mealPlanEntryInvalid',
  [ErrorMessageKey.mealPlanDayFull]: 'mealPlanDayFull',

  [ErrorMessageKey.emailExists]: 'emailExists',
  [ErrorMessageKey.codeInvalid]: 'codeInvalid',
  [ErrorMessageKey.codeExpired]: 'codeExpired',
  [ErrorMessageKey.codeAttemptsExceeded]: 'codeAttemptsExceeded',
  [ErrorMessageKey.codeCooldown]: 'codeCooldown',
  [ErrorMessageKey.tooManyAttempts]: 'tooManyAttempts',
  [ErrorMessageKey.registrationExpired]: 'registrationExpired',
  [ErrorMessageKey.registrationLinkExpired]: 'registrationLinkExpired',

  [ErrorMessageKey.invalidMediaType]: 'invalidMediaType',
  [ErrorMessageKey.invalidImageType]: 'invalidImageType',
  [ErrorMessageKey.fileTooLarge]: 'fileTooLarge',

  [ErrorMessageKey.accountDeleted]: 'accountDeleted',
  [ErrorMessageKey.resetLinkInvalid]: 'resetLinkInvalid',
  [ErrorMessageKey.resetLinkExpired]: 'resetLinkExpired',
  [ErrorMessageKey.resetLinkUsed]: 'resetLinkUsed',
  [ErrorMessageKey.passwordTooShort]: 'passwordTooShort',
};
