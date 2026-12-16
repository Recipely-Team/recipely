import { StyleSheet, View } from 'react-native';
import { ValueConstants } from '@core/constants';
import { StoreStatus } from '@application/store/store-status';
import { loadedItems } from '@application/store/paging/loaded-items';
import { useTheme } from '@presentation/base/theme/context/use-theme';
import { useGoBackOrHome } from '@presentation/base/hooks/navigation/use-go-back-or-home';
import { useAssistantScrollable } from '@presentation/base/hooks/assistant/actions/use-assistant-scrollable';
import { useAssistantScreenContent } from '@presentation/base/hooks/assistant/use-assistant-screen-content';
import { useAssistantScreenReading } from '@presentation/base/hooks/assistant/use-assistant-screen-reading';
import { ListState } from '@presentation/base/hooks/assistant/args/describing/list-state';
import { listReading } from '@presentation/base/hooks/assistant/args/describing/list-reading';
import { recipeRoster } from '@presentation/base/hooks/assistant/args/describing/recipe-roster';
import { ResponsiveContainer } from '@presentation/base/widgets/layout/responsive-container';
import { PageTitle } from '@presentation/base/widgets/head/page-title';
import { TitleBar } from '@presentation/base/widgets/navigation/title-bar';
import { useBlockedPeople } from '@presentation/app/blocked/hooks/use-blocked-people';
import { BlockedPeopleList } from '@presentation/app/blocked/body/blocked-people-list';
import { useTranslations } from '@presentation/i18n';

/** What the assistant calls the list. */
const ROSTER_LABEL = 'blocked people';

/** /blocked: the people the viewer blocked, and the way to take it back. Signed-out users are sent to sign-in by the auth guard. */
export const BlockedPeopleScreen = (): React.JSX.Element => {
  const t = useTranslations();
  const colors = useTheme().colors;
  const goBackOrHome = useGoBackOrHome();
  const vm = useBlockedPeople();
  const { status } = vm.list;
  const scrollable = useAssistantScrollable(status !== StoreStatus.Error);

  const names = loadedItems(vm.list).map((person) => person.displayName);
  const listState = status === StoreStatus.Loaded ? ListState.Ready : status === StoreStatus.Error ? ListState.Failed : ListState.Loading;
  useAssistantScreenContent(() => recipeRoster(ROSTER_LABEL, names, listState));
  useAssistantScreenReading(() => listReading(ROSTER_LABEL, names, listState));

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <PageTitle subject={t.blocks.title} />
      <ResponsiveContainer route="blocked" gutter={false} fill>
        <TitleBar title={t.blocks.title} onBack={goBackOrHome} />
        <BlockedPeopleList vm={vm} scrollable={scrollable} />
      </ResponsiveContainer>
    </View>
  );
};

const styles = StyleSheet.create({
  screen: { flex: ValueConstants.one },
});

export default BlockedPeopleScreen;
