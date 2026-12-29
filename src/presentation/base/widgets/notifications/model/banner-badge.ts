import type { KindMeta } from '@presentation/base/widgets/notifications/model/kind-meta';
import { NotifKind } from '@presentation/base/widgets/notifications/model/notif-kind';

/** The small disc on a person's avatar: which glyph, and whether it is the like (danger) tone. */
interface BannerBadge {
  icon: KindMeta['icon'];
  isDanger: boolean;
}

const BADGES: Partial<Record<NotifKind, BannerBadge>> = {
  [NotifKind.Like]: { icon: 'heart', isDanger: true },
  [NotifKind.Comment]: { icon: 'chatbubble', isDanger: false },
  [NotifKind.Favorite]: { icon: 'bookmark', isDanger: false },
  [NotifKind.CookedPhoto]: { icon: 'camera', isDanger: false },
  [NotifKind.Follow]: { icon: 'person-add', isDanger: false },
};

/** The badge for a person's reaction; `undefined` for every kind that leads with something else. */
export const bannerBadge = (kind: NotifKind): BannerBadge | undefined => BADGES[kind];
