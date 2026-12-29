import type { TranslationsType } from '@presentation/i18n';
import { CharConstants } from '@core/constants';
import type { NotifItem } from '@presentation/base/widgets/notifications/model/notif-item';
import { NotifKind } from '@presentation/base/widgets/notifications/model/notif-kind';
import { notifActionText } from '@presentation/base/widgets/notifications/model/notif-action-text';
import { notifSourceLine } from '@presentation/base/widgets/notifications/model/notif-source-line';

interface BannerCopy {
  title: string;
  body: string;
  /** A comment's own words; the banner shows them muted, in curly quotes. */
  commentText: string | undefined;
}

/**
 * Title and body of a banner, from the row's own catalogue strings so the word order is right in every language.
 *
 * @remarks
 * - Reactions and follows: the sender is the title, the verb and recipe the body.
 * - A new recipe from a followed creator: the creator sentence is the title, the recipe the body.
 * - AI and import results: the result sentence is the title; an import's failure shows where it came from.
 * - Everything else (moderation, creator decisions, unknown kinds): the sender or the app name is the title, the row's sentence the body.
 */
export const bannerCopy = (t: TranslationsType, item: NotifItem): BannerCopy => {
  const action = notifActionText(t, item);
  switch (item.kind) {
    case NotifKind.CreatorRecipe:
    case NotifKind.AiDone:
    case NotifKind.ImportDone:
      return { title: action, body: item.recipeName ?? CharConstants.empty, commentText: undefined };
    case NotifKind.ImportFailed:
      return { title: action, body: notifSourceLine(t, item) ?? CharConstants.empty, commentText: undefined };
    case NotifKind.Comment:
      return { title: item.actor, body: action, commentText: item.body };
    default:
      return { title: item.actor, body: action, commentText: undefined };
  }
};
