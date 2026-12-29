import type { TranslationsType } from '@presentation/i18n';
import { CharConstants } from '@core/constants';
import { creatorPlatformName } from '@presentation/base/widgets/creators/creator-platform-name';
import { CREATOR_SLOT } from '@presentation/base/widgets/notifications/model/creator-slot';
import type { NotifItem } from '@presentation/base/widgets/notifications/model/notif-item';
import { NotifKind } from '@presentation/base/widgets/notifications/model/notif-kind';

/** The `{platform}` slot in the creator decision sentences. */
const PLATFORM_SLOT = '{platform}';

const creatorLine = (t: TranslationsType, template: string, n: NotifItem): string =>
  // A platform this build cannot name: the row still says something, never blank.
  n.creator === undefined ? t.notifications.genericLabel : template.replace(PLATFORM_SLOT, creatorPlatformName(t, n.creator.platform));

const withRecipe = (label: string, n: NotifItem): string => `${label} ${n.recipeName ?? CharConstants.empty}`;

/**
 * The sentence a notification says after its sender, in the catalogue's word order.
 *
 * @remarks
 * Shared by the Notifications row and the in-app banner, so both read the same in every language.
 * Never empty: an unknown kind falls back to the generic label.
 */
export const notifActionText = (t: TranslationsType, n: NotifItem): string => {
  const labels = t.notifications;
  switch (n.kind) {
    case NotifKind.Comment: return withRecipe(labels.commented, n);
    case NotifKind.CookedPhoto: return withRecipe(labels.cooked, n);
    case NotifKind.Like: return withRecipe(labels.liked, n);
    case NotifKind.Favorite: return withRecipe(labels.saved, n);
    case NotifKind.AiDone: return labels.aiDoneLabel;
    case NotifKind.ImportDone: return labels.importDoneLabel;
    case NotifKind.ImportFailed: return labels.importFailedLabel;
    case NotifKind.ModerationApproved: return withRecipe(labels.modOk, n);
    case NotifKind.ModerationPending: return withRecipe(labels.modPending, n);
    case NotifKind.Follow: return labels.followed;
    case NotifKind.CreatorApproved: return creatorLine(t, labels.creatorApproved, n);
    case NotifKind.CreatorRejected: return creatorLine(t, labels.creatorRejected, n);
    case NotifKind.CreatorRecipe: return labels.newRecipeFrom.replace(CREATOR_SLOT, n.actor);
    case NotifKind.Generic: return n.recipeName ?? labels.genericLabel;
  }
};
