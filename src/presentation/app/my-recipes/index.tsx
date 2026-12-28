import { ListState } from '@presentation/base/hooks/assistant/args/describing/list-state';
import { useCallback, useMemo } from 'react';
import { StoreStatus } from '@application/store/store-status';
import { StyleSheet, View } from 'react-native';
import { type Href, useRouter } from 'expo-router';
import { useStores } from '@presentation/bootstrap/use-stores';
import { ScreenContainer } from '@presentation/base/widgets/layout/screen-container';
import { ConfirmSheet } from '@presentation/base/widgets/sheets/confirm-sheet';
import { TabType } from '@presentation/app/my-recipes/model/tab-type';
import { ResponsiveContainer } from '@presentation/base/widgets/layout/responsive-container';
import { showErrorToast } from '@presentation/base/feedback/show-toast';
import { WebMyRecipesHeader } from '@presentation/app/my-recipes/body/web-my-recipes-header';
import { WebMyRecipesTabs } from '@presentation/app/my-recipes/body/web-my-recipes-tabs';
import { MyRecipesHeader } from '@presentation/app/my-recipes/body/my-recipes-header';
import { MyRecipesTabs } from '@presentation/app/my-recipes/body/my-recipes-tabs';
import { MyRecipesList } from '@presentation/app/my-recipes/body/my-recipes-list';
import { CollectionStrip } from '@presentation/app/my-recipes/body/collection-strip';
import { useMyRecipesTab } from '@presentation/app/my-recipes/hooks/use-my-recipes-tab';
import { useMyRecipesAssistant } from '@presentation/app/my-recipes/hooks/use-my-recipes-assistant';
import { useMyRecipesShownList } from '@presentation/app/my-recipes/hooks/use-my-recipes-shown-list';
import { ListSearchBar } from '@presentation/base/widgets/lists/list-search-bar';
import { NoListMatches } from '@presentation/base/widgets/lists/no-list-matches';
import { gridColumnsFor } from '@presentation/app/my-recipes/model/grid-columns-for';
import { isFirstLoad } from '@presentation/app/my-recipes/model/is-first-load';
import { useReportFailure } from '@presentation/base/errors/use-report-failure';
import { useSaveRecipe } from '@presentation/base/hooks/recipes/use-save-recipe';
import { useLayout } from '@presentation/base/responsive/use-layout';
import { useTheme } from '@presentation/base/theme/context/use-theme';
import { spacing } from '@presentation/base/theme';
import { useTranslations } from '@presentation/i18n';
import { RoutePaths } from '@presentation/base/constants';
import { ValueConstants } from '@core/constants';

export const MyRecipesScreen = (): React.JSX.Element => {
  const t = useTranslations();
  const router = useRouter();
  const colors = useTheme().colors;
  const { hasTopNavigation, isExpanded, width } = useLayout();
  const { draftsStore, savedRecipesStore } = useStores();
  const { toggleSave } = useSaveRecipe();
  const [tab, setTab] = useMyRecipesTab();
  const { search, drafts, draftsListState, items, state: activeState, isRefreshing, onRefresh, ...shown } = useMyRecipesShownList(tab);

  const gridColumns = useMemo(() => gridColumnsFor(isExpanded, width), [isExpanded, width]);

  const activeCount = tab === TabType.Drafts ? drafts.length : items.length;
  const isTabFirstLoad = isFirstLoad(activeState.status, activeCount);
  // Trustworthy rows vs. finished waiting: a failed load ends the wait but is not an answer.
  const tabListState =
    activeState.status === StoreStatus.Loaded
      ? ListState.Ready
      : activeState.status === StoreStatus.Error
        ? ListState.Failed
        : ListState.Loading;
  const isTabSettled = activeState.status === StoreStatus.Loaded || activeState.status === StoreStatus.Error;
  // A failed load must not read as an empty list.
  const loadFailure = activeState.status === StoreStatus.Error ? activeState.failure : null;
  useReportFailure(loadFailure, 'MyRecipesScreen');

  // Stable handlers, so the list's memoised rows and `renderItem` hold across renders.
  const openRecipe = useCallback((id: string): void => router.push(RoutePaths.recipeDetail(id) as Href), [router]);

  const { drop } = search;
  const onToggleSave = (recipeId: string): void =>
    void toggleSave(recipeId).then(() => {
      // The saved list drops an unsaved row itself; its search is a separate list.
      if (tab === TabType.Saved && !savedRecipesStore.getState().savedIds.has(recipeId)) drop(recipeId);
    });

  const openCreate = (): void => router.push(RoutePaths.createRecipe);

  const openDraft = useCallback(
    (id: string): void => router.push({ pathname: RoutePaths.createRecipe, params: { draftId: id } }),
    [router],
  );

  const deleteDraft = useCallback(async (id: string): Promise<void> => {
    const result = await draftsStore.getState().deleteDraft(id);
    if (!result.ok) showErrorToast(result.failure);
  }, [draftsStore]);

  const assistant = useMyRecipesAssistant({
    tab,
    items,
    drafts,
    tabListState,
    isTabSettled,
    setTab,
    openRecipe,
    openDraft,
    deleteDraft,
    onRefresh,
  });

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <ConfirmSheet
        visible={assistant.isDraftDeletePending}
        title={t.assistant.deleteDraftTitle}
        message={t.assistant.deleteDraftMessage}
        confirmLabel={t.myRecipes.deleteRecipe}
        destructive
        onConfirm={assistant.confirmDraftDelete}
        onClose={assistant.cancelDraftDelete}
      />
      <ScreenContainer scrollable={false} padded={false}>
        <ResponsiveContainer route="myRecipes" gutter={false} fill>
          {hasTopNavigation ? (
            <View style={styles.webHeaderWrap}>
              <WebMyRecipesHeader onCreate={openCreate} />
            </View>
          ) : (
            <MyRecipesHeader onCreate={openCreate} />
          )}

          {hasTopNavigation ? (
            <View style={styles.webTabsWrap}>
              <WebMyRecipesTabs tabs={shown.tabDefs} active={tab} onChange={setTab} />
            </View>
          ) : (
            <MyRecipesTabs tabs={shown.tabDefs} active={tab} onChange={setTab} />
          )}

          {shown.isSearchOffered ? <ListSearchBar value={search.text} onChangeText={search.onChangeText} /> : null}

          <MyRecipesList
            tab={tab}
            drafts={drafts}
            items={items}
            gridColumns={gridColumns}
            isExpanded={isExpanded}
            onToggleSave={onToggleSave}
            onOpenRecipe={openRecipe}
            onOpenDraft={openDraft}
            onDeleteDraft={assistant.requestDraftDelete}
            isFirstLoad={isTabFirstLoad}
            loadFailure={loadFailure}
            onDraftsEndReached={() => void shown.loadMoreDrafts()}
            onItemsEndReached={shown.onItemsEndReached}
            {...shown.itemsFooter}
            isLoadingMoreDrafts={
              draftsListState.status === StoreStatus.Loaded && draftsListState.isLoadingMore
            }
            draftsMoreFailure={draftsListState.status === StoreStatus.Loaded ? draftsListState.moreFailure : null}
            isRefreshing={isRefreshing}
            onBrowse={() => router.replace(RoutePaths.recipes)}
            onCreate={openCreate}
            onRefresh={onRefresh}
            scrollable={assistant.scrollable}
            header={tab === TabType.Saved && !search.isSearching ? <CollectionStrip isExpanded={isExpanded} /> : null}
            noMatches={search.isSearching ? <NoListMatches term={search.term} onClear={search.onClear} /> : null}
          />
        </ResponsiveContainer>
      </ScreenContainer>
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: ValueConstants.one,
  },
  webHeaderWrap: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.lg,
  },
  webTabsWrap: {
    paddingHorizontal: spacing.lg,
  },
});

export default MyRecipesScreen;
