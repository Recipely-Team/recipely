import { ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ResponsiveContainer } from '@presentation/base/widgets/layout/responsive-container';
import { useLayout } from '@presentation/base/responsive/use-layout';
import { useTheme } from '@presentation/base/theme/context/use-theme';
import { spacing, controlSizes } from '@presentation/base/theme';
import { useProfile } from '@presentation/app/profile/hooks/use-profile';
import { FeedbackDialog } from '@presentation/base/widgets/dialogs/feedback-dialog';
import { useTranslations } from '@presentation/i18n';
import { ProfileAppBar } from '@presentation/app/profile/body/profile-app-bar';
import { ProfileIdentity } from '@presentation/app/profile/body/profile-identity';
import { ProfileStats } from '@presentation/app/profile/body/profile-stats';
import { ProfileActions } from '@presentation/app/profile/body/profile-actions';
import { ProfileSettingsSections } from '@presentation/app/profile/body/profile-settings-sections';
import { ProfileAutomationsRow } from '@presentation/app/profile/body/profile-automations-row';
import { ProfileShoppingListRow } from '@presentation/app/profile/body/profile-shopping-list-row';
import { ProfileChefRow } from '@presentation/app/profile/body/profile-chef-row';
import { ProfileGamesRow } from '@presentation/app/profile/body/profile-games-row';
import { ProfilePremiumRow } from '@presentation/app/profile/body/profile-premium-row';
import { ProfileWebCard } from '@presentation/app/profile/body/profile-web-card';
import { useSignOutFlow } from '@presentation/app/profile/hooks/use-sign-out-flow';
import { profileWebMetrics } from '@presentation/app/profile/model/profile-web-metrics';
import { CharConstants, ValueConstants } from '@core/constants';
import { useAssistantProfileScreenActions } from '@presentation/app/profile/hooks/use-assistant-profile-screen-actions';
import { useAssistantScrollable } from '@presentation/base/hooks/assistant/actions/use-assistant-scrollable';
import { SeverityType } from '@presentation/base/theme/colors/surfaces/severity-type';

export const ProfileScreen = (): React.JSX.Element => {
  const t = useTranslations();
  const colors = useTheme().colors;
  const insets = useSafeAreaInsets();
  const { hasTopNavigation, isExpanded } = useLayout();
  const { width } = useWindowDimensions();
  const vm = useProfile();
  const signOut = useSignOutFlow();
  // Width, not platform: the prototype's two columns need room for the 320 card beside the settings.
  const isTwoColumn = isExpanded && width >= profileWebMetrics.twoColumnMinWidth;

  useAssistantProfileScreenActions({
    displayName: vm.displayName,
    handle: vm.handle,
    bio: vm.bio,
    stats: vm.stats,
    onPickAvatar: vm.onPickAvatar,
    onEditProfile: vm.onEditProfile,
  });
  const scrollable = useAssistantScrollable();

  const identity = (
    <ProfileIdentity
      displayName={vm.displayName}
      handle={vm.handle}
      bio={vm.bio}
      photoUri={vm.photoUri}
      isUploading={vm.isUploading}
      onPickAvatar={vm.onPickAvatar}
      onAddBio={vm.onEditProfile}
      isCreator={vm.isCreator}
    />
  );

  return (
    <View style={[styles.root, { backgroundColor: colors.background, paddingTop: hasTopNavigation ? ValueConstants.zero : insets.top }]}>
      {hasTopNavigation ? null : <ProfileAppBar />}
      <ScrollView
        {...scrollable}
        contentContainerStyle={{ paddingBottom: hasTopNavigation ? controlSizes.tabBar + spacing.xxl : spacing.xxl }}
        showsVerticalScrollIndicator={false}
      >
        {isTwoColumn ? (
          <ResponsiveContainer route="profileWide" gutter={false}>
            <View style={styles.columns}>
              <ProfileWebCard onSignOut={signOut.open}>
                {identity}
                <ProfileStats stats={vm.stats} isGrid />
                <ProfileActions onEditProfile={vm.onEditProfile} />
                <ProfilePremiumRow />
                <ProfileChefRow />
                <ProfileGamesRow />
                <ProfileShoppingListRow />
                <ProfileAutomationsRow />
              </ProfileWebCard>
              <View style={styles.rightColumn}>
                <ProfileSettingsSections signOut={signOut} isWide />
              </View>
            </View>
          </ResponsiveContainer>
        ) : (
          <ResponsiveContainer route="profile" gutter={false}>
            {identity}
            <ProfileStats stats={vm.stats} />
            <ProfileActions onEditProfile={vm.onEditProfile} />
            <ProfilePremiumRow />
            <ProfileChefRow />
            <ProfileGamesRow />
            <ProfileShoppingListRow />
            <ProfileAutomationsRow />
            <View style={styles.settingsSections}>
              <ProfileSettingsSections signOut={signOut} isWide={false} />
            </View>
          </ResponsiveContainer>
        )}
      </ScrollView>

      <FeedbackDialog
        severity={SeverityType.Danger}
        visible={vm.uploadError !== null}
        title={t.errors.genericTitle}
        message={vm.uploadError ?? CharConstants.empty}
        primaryLabel={t.common.ok}
        onPrimary={vm.onDismissUploadError}
        onClose={vm.onDismissUploadError}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: ValueConstants.one },
  settingsSections: {
    marginTop: spacing.lg,
  },
  columns: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: profileWebMetrics.columnGap,
    paddingHorizontal: profileWebMetrics.columnGap,
    paddingTop: profileWebMetrics.pageTop,
  },
  rightColumn: { flex: ValueConstants.one, minWidth: ValueConstants.zero },
});

export default ProfileScreen;
