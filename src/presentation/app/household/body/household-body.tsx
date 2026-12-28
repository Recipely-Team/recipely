import { StyleSheet, View } from 'react-native';
import { StoreStatus } from '@application/store/store-status';
import { HouseholdHome } from '@presentation/app/household/body/household-home';
import { HouseholdJoinCard } from '@presentation/app/household/body/household-join-card';
import { HouseholdStart } from '@presentation/app/household/body/household-start';
import type { useHouseholdPage } from '@presentation/app/household/hooks/use-household-page';
import { HouseholdCard } from '@presentation/app/household/items/household-card';
import { HouseholdTextButton } from '@presentation/app/household/items/household-text-button';
import { failureContent, failureIcon, failureSeverity } from '@presentation/base/errors/failure-lookups';
import { useSignedInUserId } from '@presentation/base/hooks/auth/use-signed-in-user-id';
import { useShareHouseholdInvite } from '@presentation/base/hooks/household/use-share-household-invite';
import { controlSizes, fontSizes, fontWeights, radii, spacing } from '@presentation/base/theme';
import { SeverityType } from '@presentation/base/theme/colors/surfaces/severity-type';
import { ErrorState } from '@presentation/base/widgets/feedback/error-state';
import { FormBanner } from '@presentation/base/widgets/feedback/form-banner';
import { SkeletonLoader } from '@presentation/base/widgets/loading/skeleton-loader';
import { SizedText } from '@presentation/base/widgets/text/sized-text';
import { useTranslations } from '@presentation/i18n';
import { CharConstants } from '@core/constants';
import { HouseholdQuestionKind } from '@presentation/app/household/model/household-question-kind';

export interface HouseholdBodyProps {
  vm: ReturnType<typeof useHouseholdPage>;
}

const Loading = (): React.JSX.Element => (
  <View accessible accessibilityState={{ busy: true }} style={styles.stack}>
    <SkeletonLoader width="100%" height={controlSizes.promptInput} borderRadius={radii.lg} />
    <SkeletonLoader width="100%" height={controlSizes.promptInput} borderRadius={radii.lg} />
  </View>
);

/** What the page shows: the invite somebody opened, their household, or how to begin one. */
export const HouseholdBody = ({ vm }: HouseholdBodyProps): React.JSX.Element => {
  const t = useTranslations();
  const viewerId = useSignedInUserId();
  const share = useShareHouseholdInvite();
  const { state, household, invite, isPending } = vm;

  if (state.status === StoreStatus.Error) {
    const content = failureContent(t, state.failure);
    return (
      <ErrorState icon={failureIcon(state.failure)} severity={failureSeverity(state.failure)} title={content.title} body={content.body} primaryLabel={t.errors.retry} onPrimary={vm.retry} />
    );
  }
  if (state.status !== StoreStatus.Loaded) return <Loading />;

  if (household !== null) {
    const taken = t.errors.householdTaken;
    return (
      <>
        {invite.isOpen ? <FormBanner message={[taken.title, taken.body].join(CharConstants.newline)} severity={SeverityType.Neutral} onDismiss={invite.close} /> : null}
        <HouseholdHome
          household={household}
          viewerId={viewerId}
          isPending={isPending}
          onShare={share}
          onRenew={vm.renew}
          onRemove={(person) => vm.ask({ kind: HouseholdQuestionKind.Remove, person })}
          onLeave={() => vm.ask({ kind: HouseholdQuestionKind.Leave })}
        />
      </>
    );
  }

  const start = <HouseholdStart isPending={isPending} onStart={vm.start} onCode={invite.open} />;
  if (!invite.isOpen) return start;
  if (invite.people !== null) return <HouseholdJoinCard people={invite.people} isPending={isPending} onJoin={() => void vm.join()} onDismiss={invite.close} />;
  if (invite.failure === null) return <Loading />;
  const content = failureContent(t, invite.failure);
  return (
    <>
      <HouseholdCard isAlert>
        <SizedText size={fontSizes.body} weight={fontWeights.semibold}>
          {content.title}
        </SizedText>
        <SizedText size={fontSizes.body}>{content.body}</SizedText>
        {invite.isDead ? null : <HouseholdTextButton label={t.errors.retry} onPress={invite.retry} />}
      </HouseholdCard>
      {start}
    </>
  );
};

const styles = StyleSheet.create({
  stack: { gap: spacing.md },
});
