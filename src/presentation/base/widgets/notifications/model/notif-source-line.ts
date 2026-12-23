import type { TranslationsType } from '@presentation/i18n';
import { CreatorHandleRules } from '@domain/creators/creator-handle-rules';
import { importSourceLine } from '@presentation/base/widgets/notifications/model/import-source-line';
import type { NotifItem } from '@presentation/base/widgets/notifications/model/notif-item';

/** Where an import came from, or the creator handle a decision is about; `undefined` for other kinds. */
export const notifSourceLine = (t: TranslationsType, item: NotifItem): string | undefined => {
  if (item.source !== undefined) return importSourceLine(t, item.source);
  if (item.creator !== undefined && item.creator.handle !== null) return `${CreatorHandleRules.Prefix}${item.creator.handle}`;
  return undefined;
};
