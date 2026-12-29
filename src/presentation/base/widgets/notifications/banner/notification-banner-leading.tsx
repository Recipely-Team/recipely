import { StyleSheet, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useTheme } from '@presentation/base/theme/context/use-theme';
import { avatarSizes, borderWidths, decorSizes, iconSizes, spacing } from '@presentation/base/theme';
import { ValueConstants } from '@core/constants';
import { AvatarImage } from '@presentation/base/widgets/media/avatar-image';
import type { NotifItem } from '@presentation/base/widgets/notifications/model/notif-item';
import { bannerBadge } from '@presentation/base/widgets/notifications/model/banner-badge';
import { NotifLeading } from '@presentation/base/widgets/notifications/notif-leading';

export interface NotificationBannerLeadingProps {
  item: NotifItem;
}

/**
 * The banner's leading mark: a person's avatar with a small kind badge for reactions and follows,
 * otherwise exactly what the Notifications row leads with.
 */
export const NotificationBannerLeading = ({ item }: NotificationBannerLeadingProps): React.JSX.Element => {
  const colors = useTheme().colors;
  const badge = bannerBadge(item.kind);
  if (badge === undefined) return <NotifLeading item={item} />;
  return (
    <View style={styles.avatar}>
      <AvatarImage uri={item.actorPhotoUrl} name={item.actor} size={avatarSizes.md} />
      <View
        style={[
          styles.badge,
          { backgroundColor: badge.isDanger ? colors.danger : colors.primary, borderColor: colors.surface },
        ]}
      >
        <Ionicons name={badge.icon} size={iconSizes.xs} color={badge.isDanger ? colors.onDanger : colors.primaryText} />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  avatar: { flexShrink: ValueConstants.zero },
  badge: {
    position: 'absolute',
    right: -spacing.xs,
    bottom: -spacing.xs,
    width: decorSizes.notifBadge,
    height: decorSizes.notifBadge,
    borderRadius: decorSizes.notifBadge / ValueConstants.two,
    borderWidth: borderWidths.medium,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
