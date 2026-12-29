import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CharConstants, ValueConstants } from '@core/constants';
import { AssistantAction } from '@domain/assistant/actions/assistant-action-type';
import { AssistantActionError } from '@domain/assistant/actions/assistant-action-error';
import type { AssistantActionResultType } from '@domain/assistant/actions/assistant-action-result';
import { HouseholdBody } from '@presentation/app/household/body/household-body';
import { useHouseholdPage } from '@presentation/app/household/hooks/use-household-page';
import { useAssistantAction } from '@presentation/base/hooks/assistant/actions/use-assistant-action';
import { useAssistantConfirmation } from '@presentation/base/hooks/assistant/actions/use-assistant-confirmation';
import { useAssistantScrollable } from '@presentation/base/hooks/assistant/actions/use-assistant-scrollable';
import { useAssistantScreenContent } from '@presentation/base/hooks/assistant/use-assistant-screen-content';
import { useAssistantScreenReading } from '@presentation/base/hooks/assistant/use-assistant-screen-reading';
import { listReading } from '@presentation/base/hooks/assistant/args/describing/list-reading';
import { useGoBackOrHome } from '@presentation/base/hooks/navigation/use-go-back-or-home';
import { useTheme } from '@presentation/base/theme/context/use-theme';
import { controlSizes, spacing } from '@presentation/base/theme';
import { HouseholdCopyToken } from '@presentation/base/utils/household/household-copy-token';
import { PageTitle } from '@presentation/base/widgets/head/page-title';
import { ResponsiveContainer } from '@presentation/base/widgets/layout/responsive-container';
import { TitleBar } from '@presentation/base/widgets/navigation/title-bar';
import { ConfirmSheet } from '@presentation/base/widgets/sheets/confirm-sheet';
import { useTranslations } from '@presentation/i18n';
import { HouseholdQuestionKind } from '@presentation/app/household/model/household-question-kind';

/**
 * /household: the people who share the viewer's shopping list and meal plan, and the invite
 * (`?code=`) that lets somebody in. Signed-out users are sent to sign-in by the auth guard, which
 * keeps the code.
 */
export const HouseholdScreen = (): React.JSX.Element => {
  const t = useTranslations();
  const colors = useTheme().colors;
  const insets = useSafeAreaInsets();
  const goBackOrHome = useGoBackOrHome();
  const scrollable = useAssistantScrollable();
  const vm = useHouseholdPage();
  const { household, invite, question } = vm;
  const isJoinAsked = invite.people !== null;

  useAssistantScreenContent(() =>
    isJoinAsked
      ? `invite to the household of ${invite.people?.[ValueConstants.zero]?.displayName ?? CharConstants.empty}, waiting for a yes`
      : `household=${household?.members.map((person) => person.displayName).join(CharConstants.commaSpace) ?? 'none'}`,
  );
  useAssistantScreenReading(() =>
    isJoinAsked
      ? [t.household.joinQ.replace(HouseholdCopyToken.name, () => invite.people?.[ValueConstants.zero]?.displayName ?? CharConstants.empty), t.household.joinBody].join(CharConstants.newline)
      : listReading(t.household.title, household?.members.map((person) => person.displayName) ?? [], vm.listState),
  );
  useAssistantAction(AssistantAction.LeaveHousehold, (): Promise<AssistantActionResultType> => {
    if (household === null) return Promise.resolve({ ok: false, error: AssistantActionError.NotFound });
    vm.ask({ kind: HouseholdQuestionKind.Leave });
    return Promise.resolve({ ok: true, awaiting: true });
  });
  // Never both: an invite is asked of somebody in no household, the sheet of somebody in one.
  useAssistantConfirmation(
    question !== null || isJoinAsked,
    () => void (question === null ? vm.join() : vm.answerQuestion()),
    question === null ? invite.close : vm.closeQuestion,
  );

  const isRemoving = question?.kind === HouseholdQuestionKind.Remove;
  const sheet = isRemoving
    ? { title: t.household.removeQ.replace(HouseholdCopyToken.name, () => question.person.displayName), message: t.household.removeBody, confirmLabel: t.household.removeDo }
    : { title: t.household.leaveQ, message: t.household.leaveBody, confirmLabel: t.household.leaveDo };

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <PageTitle subject={t.household.title} />
      <ResponsiveContainer route="household" gutter={false} fill>
        <TitleBar title={t.household.title} onBack={goBackOrHome} />
        <ScrollView {...scrollable} keyboardShouldPersistTaps="handled" contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + controlSizes.fab + spacing.xxl }]}>
          <HouseholdBody vm={vm} />
        </ScrollView>
      </ResponsiveContainer>
      <ConfirmSheet visible={question !== null} {...sheet} destructive loading={vm.isPending} onConfirm={() => void vm.answerQuestion()} onClose={vm.closeQuestion} />
    </View>
  );
};

const styles = StyleSheet.create({
  screen: { flex: ValueConstants.one },
  content: { paddingHorizontal: spacing.lg, paddingTop: spacing.lg, gap: spacing.md },
});

export default HouseholdScreen;
