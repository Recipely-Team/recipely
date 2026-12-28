import type { TranslationsType } from '@presentation/i18n';
import type { Failure } from '@presentation/base/types';
import { FailureCode } from '@core/failure';
import { SeverityType } from '@presentation/base/theme/colors/surfaces/severity-type';
import type { IoniconNameType } from '@presentation/base/errors/ionicon-name';
import type { FailureContentKeyType } from '@presentation/base/errors/failure-content-key';
import type { FailureContent } from '@presentation/base/errors/failure-content';
import { MESSAGE_KEY_TO_CONTENT_KEY } from '@presentation/base/errors/message-key-to-content-key';

// WHY: user copy is ALWAYS selected from a stable machine key — never from the
// backend's raw `message` sentence, which may be unlocalised, a leaked internal
// detail, or an "HTTP 400" placeholder. Two tiers, most specific first:
//
//   1. `failure.messageKey` — the backend error-catalogue key. The only channel
//      that can separate two errors sharing one `code` (a refused prompt and an
//      unusable AI response are both `unprocessable`), so it wins when we have
//      dedicated copy for it.
//   2. `failure.code` — the coarse bucket set by the failure's class. The
//      fallback for an unrecognised key, for client-raised/transport failures
//      (no key at all), and for a backend older than the catalogue rollout.
//      Behaviour here is unchanged from before the key channel existed.
//
// Everything downstream (content, toast message, severity, icon) is derived from
// the SAME resolved content key, so a failure can never read as one thing and be
// coloured as another.
// Exhaustive by construction: `FailureCode` is a closed union, so a new code
// that arrives without copy here is a compile error rather than a silent
// fall-through to the "unknown" wording.
const CODE_TO_KEY: Record<FailureCode, FailureContentKeyType> = {
  [FailureCode.Network]: 'network',
  [FailureCode.Timeout]: 'timeout',
  [FailureCode.Server]: 'server',
  [FailureCode.NotFound]: 'notFound',
  [FailureCode.Unauthorized]: 'unauthorized',
  [FailureCode.Forbidden]: 'forbidden',
  [FailureCode.Conflict]: 'conflict',
  [FailureCode.RateLimit]: 'rateLimit',
  [FailureCode.Validation]: 'validation',
  [FailureCode.Cancelled]: 'cancelled',
  [FailureCode.Unknown]: 'unknown',
};

const KEY_TO_SEVERITY: Partial<Record<FailureContentKeyType, SeverityType>> = {
  notFound: SeverityType.Neutral,
  rateLimit: SeverityType.Warning,
  // Waiting or retrying, not an error: neutral.
  cancelled: SeverityType.Neutral,
  aiCooldown: SeverityType.Warning,
  userUnavailable: SeverityType.Neutral,
  cookedPhotoLimit: SeverityType.Warning,
  aiUsageLimit: SeverityType.Warning,
  codeCooldown: SeverityType.Warning,
  tooManyAttempts: SeverityType.Warning,
  importBusy: SeverityType.Warning,
  importNoRecipeFound: SeverityType.Neutral,
  importNoRecipeOnPage: SeverityType.Neutral,
  importNoFile: SeverityType.Neutral,
  importTooManyFiles: SeverityType.Warning,
  importNoRecipeInFile: SeverityType.Neutral,
  registrationExpired: SeverityType.Neutral,
  registrationLinkExpired: SeverityType.Neutral,
  resetLinkInvalid: SeverityType.Warning,
  resetLinkExpired: SeverityType.Warning,
  resetLinkUsed: SeverityType.Warning,
  codeExpired: SeverityType.Warning,
  creatorNotPending: SeverityType.Neutral,
  instagramNotConfigured: SeverityType.Neutral,
  instagramLinkInvalid: SeverityType.Warning,
  householdTaken: SeverityType.Neutral,
  householdInviteDead: SeverityType.Neutral,
  shoppingListFull: SeverityType.Warning,
  shoppingListChanged: SeverityType.Neutral,
  shoppingItemGone: SeverityType.Neutral,
  mealPlanEntryGone: SeverityType.Neutral,
  mealPlanRangeInvalid: SeverityType.Warning,
  mealPlanEntryInvalid: SeverityType.Warning,
  mealPlanDayFull: SeverityType.Warning,
  mealParseQuotaExceeded: SeverityType.Warning,
  mealParseUnavailable: SeverityType.Neutral,
  mealParsePhotoUnchecked: SeverityType.Warning,
  fridgeQuotaExceeded: SeverityType.Warning,
  fridgePhotoUnchecked: SeverityType.Warning,
  fridgeNothingRecognised: SeverityType.Neutral,
  fridgeUnavailable: SeverityType.Neutral,
};

const KEY_TO_ICON: Partial<Record<FailureContentKeyType, IoniconNameType>> = {
  network: 'cloud-offline-outline',
  timeout: 'time-outline',
  server: 'warning-outline',
  notFound: 'search-outline',
  unauthorized: 'lock-closed-outline',
  forbidden: 'lock-closed-outline',
  conflict: 'alert-circle-outline',
  rateLimit: 'hourglass-outline',
  validation: 'alert-circle-outline',
  cancelled: 'close-circle-outline',
  unknown: 'sad-outline',

  aiPromptRejected: 'alert-circle-outline',
  aiInvalidResponse: 'sparkles-outline',
  aiUpstreamFailed: 'sparkles-outline',
  aiCooldown: 'hourglass-outline',
  aiUsageLimit: 'sparkles-outline',
  promptRequired: 'create-outline',
  promptTooLong: 'cut-outline',
  refineInstructionRequired: 'chatbubble-ellipses-outline',

  importInvalidUrl: 'link-outline',
  importUnsupportedSource: 'link-outline',
  importFetchFailed: 'cloud-download-outline',
  importDurationExceeded: 'time-outline',
  importNoRecipeFound: 'search-outline',
  importNoRecipeOnPage: 'search-outline',
  importPageUnreachable: 'globe-outline',
  importBusy: 'hourglass-outline',
  importNoFile: 'add-circle-outline',
  importUnsupportedFile: 'ban-outline',
  importTooManyFiles: 'layers-outline',
  importNoRecipeInFile: 'search-outline',
  importUnreadableFile: 'document-outline',
  recipeExists: 'copy-outline',

  creatorHandleInvalid: 'at-outline',
  creatorHandleTaken: 'person-circle-outline',
  creatorNotPending: 'refresh-outline',
  instagramNotConfigured: 'logo-instagram',
  instagramLinkInvalid: 'time-outline',
  instagramAccountLinked: 'person-circle-outline',
  instagramNotConnected: 'logo-instagram',
  instagramReturnInvalid: 'link-outline',
  householdTaken: 'people-outline',
  householdInviteDead: 'people-outline',
  shoppingListFull: 'cart-outline',
  shoppingListChanged: 'refresh-outline',
  shoppingItemGone: 'cart-outline',
  mealPlanEntryGone: 'calendar-outline',
  mealPlanRangeInvalid: 'calendar-outline',
  mealPlanEntryInvalid: 'alert-circle-outline',
  mealPlanDayFull: 'calendar-outline',
  contentBlocked: 'hand-left-outline',

  emailExists: 'mail-outline',
  codeInvalid: 'keypad-outline',
  codeExpired: 'time-outline',
  codeAttemptsExceeded: 'lock-closed-outline',
  codeCooldown: 'hourglass-outline',
  tooManyAttempts: 'hourglass-outline',
  registrationExpired: 'refresh-outline',
  registrationLinkExpired: 'link-outline',

  invalidMediaType: 'images-outline',
  invalidImageType: 'image-outline',
  fileTooLarge: 'cloud-upload-outline',

  accountDeleted: 'person-remove-outline',
  resetLinkInvalid: 'link-outline',
  resetLinkExpired: 'time-outline',
  resetLinkUsed: 'checkmark-done-outline',
  passwordTooShort: 'key-outline',

  mealParseInputRequired: 'create-outline',
  mealParseTextTooLong: 'cut-outline',
  mealParseUnsupportedPhoto: 'image-outline',
  mealParsePhotoRejected: 'image-outline',
  mealParsePhotoUnchecked: 'time-outline',
  mealParseQuotaExceeded: 'hourglass-outline',
  mealParseUnavailable: 'cloud-offline-outline',

  fridgeQuotaExceeded: 'hourglass-outline',
  fridgeNoPhotos: 'camera-outline',
  fridgeTooManyPhotos: 'images-outline',
  fridgeUnsupportedPhoto: 'image-outline',
  fridgePhotoRejected: 'image-outline',
  fridgePhotoUnchecked: 'time-outline',
  fridgeNothingRecognised: 'search-outline',
  fridgeIngredientsRequired: 'add-circle-outline',
  fridgeIngredientsInvalid: 'create-outline',
  fridgeUnavailable: 'cloud-offline-outline',
};

const FALLBACK_ICON: IoniconNameType = 'sad-outline';

/** The dedicated content key for a failure's `messageKey`, if we have copy for it. */
const dedicatedKeyFor = (failure: Failure): FailureContentKeyType | undefined =>
  failure.messageKey === undefined ? undefined : MESSAGE_KEY_TO_CONTENT_KEY[failure.messageKey];

/** Read as partial: a code from a newer server than this table still lands on the generic copy. */
const KEY_BY_CODE: Partial<Record<string, FailureContentKeyType>> = CODE_TO_KEY;

const keyFor = (failure: Failure): FailureContentKeyType =>
  dedicatedKeyFor(failure) ?? KEY_BY_CODE[failure.code] ?? 'unknown';

/** The semantic severity a failure should be rendered with (defaults to danger). */
export const failureSeverity = (failure: Failure): SeverityType =>
  KEY_TO_SEVERITY[keyFor(failure)] ?? 'danger';

/** Localized title + body for a full-screen or section error state. */
export const failureContent = (t: TranslationsType, failure: Failure): FailureContent => {
  const entry = t.errors[keyFor(failure)];
  return { title: entry.title, body: entry.body };
};

/** Short, single-line message for a transient toast. */
export const failureToastMessage = (t: TranslationsType, failure: Failure): string =>
  t.errors[keyFor(failure)].short;

/**
 * The short copy written specifically for this failure's `messageKey`, or
 * `undefined` when the failure carries no key or one we have no dedicated copy
 * for. Callers use it to decide whether the backend told them something precise
 * enough to say out loud — if it is `undefined`, they fall back to their own
 * screen-level copy (e.g. "rephrase your prompt") rather than the coarse bucket.
 */
export const failureKeyMessage = (t: TranslationsType, failure: Failure): string | undefined => {
  const key = dedicatedKeyFor(failure);
  return key === undefined ? undefined : t.errors[key].short;
};

/** The illustration icon for a failure's full-screen / section state. */
export const failureIcon = (failure: Failure): IoniconNameType =>
  KEY_TO_ICON[keyFor(failure)] ?? FALLBACK_ICON;
