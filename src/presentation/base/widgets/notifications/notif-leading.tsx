import { StyleSheet, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { iconSizes, avatarSizes, colorAlphas } from '@presentation/base/theme';
import { ValueConstants } from '@core/constants';
import { ProvenanceSeal } from '@presentation/base/widgets/badges/provenance-seal';
import { SealSurface } from '@presentation/base/widgets/badges/seal-surface';
import { AvatarImage } from '@presentation/base/widgets/media/avatar-image';
import type { NotifItem } from '@presentation/base/widgets/notifications/model/notif-item';
import { NotifKind } from '@presentation/base/widgets/notifications/model/notif-kind';
import { useKindMeta } from '@presentation/base/widgets/notifications/hooks/use-kind-meta';

export interface NotifLeadingProps {
  item: NotifItem;
}

/**
 * The leading mark of a notification that is not a person's reaction: a followed creator's avatar,
 * an import's provenance seal, or the kind's icon disc.
 *
 * @remarks
 * Shared by the Notifications row and the in-app banner, so the two never drift apart.
 */
export const NotifLeading = ({ item }: NotifLeadingProps): React.JSX.Element => {
  const meta = useKindMeta(item.kind);
  if (item.kind === NotifKind.CreatorRecipe) {
    return (
      <View style={styles.seal}>
        <AvatarImage uri={item.actorPhotoUrl} name={item.actor} size={avatarSizes.md} />
      </View>
    );
  }
  if (item.source !== undefined) {
    return (
      <View style={styles.seal}>
        <ProvenanceSeal marks={[item.source.platform]} surface={SealSurface.Page} size={avatarSizes.md} decorative />
      </View>
    );
  }
  return (
    <View style={[styles.iconCircle, { backgroundColor: meta.color + colorAlphas.wash }]}>
      <Ionicons name={meta.icon} size={iconSizes.xl} color={meta.color} />
    </View>
  );
};

const styles = StyleSheet.create({
  iconCircle: {
    width: avatarSizes.md,
    height: avatarSizes.md,
    borderRadius: avatarSizes.md / ValueConstants.two,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: ValueConstants.zero,
  },
  seal: { flexShrink: ValueConstants.zero },
});
