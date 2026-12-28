import { StyleSheet, View } from 'react-native';
import { StoreStatus } from '@application/store/store-status';
import { CharConstants, ValueConstants } from '@core/constants';
import { FailureCode } from '@core/failure';
import { useLayout } from '@presentation/base/responsive/use-layout';
import { useTheme } from '@presentation/base/theme/context/use-theme';
import { ResponsiveContainer } from '@presentation/base/widgets/layout/responsive-container';
import { PageTitle } from '@presentation/base/widgets/head/page-title';
import { ErrorState } from '@presentation/base/widgets/feedback/error-state';
import { ConfirmSheet } from '@presentation/base/widgets/sheets/confirm-sheet';
import { CollectionNameSheet } from '@presentation/base/widgets/collections/collection-name-sheet';
import { useAssistantScrollable } from '@presentation/base/hooks/assistant/actions/use-assistant-scrollable';
import { useAssistantScreenContent } from '@presentation/base/hooks/assistant/use-assistant-screen-content';
import { useAssistantScreenReading } from '@presentation/base/hooks/assistant/use-assistant-screen-reading';
import { ListState } from '@presentation/base/hooks/assistant/args/describing/list-state';
import { listReading } from '@presentation/base/hooks/assistant/args/describing/list-reading';
import { recipeRoster } from '@presentation/base/hooks/assistant/args/describing/recipe-roster';
import { SCREEN_PART_SEPARATOR } from '@presentation/base/hooks/assistant/args/describing/screen-line';
import { ListSearchBar } from '@presentation/base/widgets/lists/list-search-bar';
import { NoListMatches } from '@presentation/base/widgets/lists/no-list-matches';
import { CollectionHeader } from '@presentation/app/collections/body/collection-header';
import { CollectionGrid } from '@presentation/app/collections/body/collection-grid';
import { CollectionMenuSheet } from '@presentation/app/collections/sheets/collection-menu-sheet';
import { useCollectionPage } from '@presentation/app/collections/hooks/use-collection-page';
import { CollectionSheet } from '@presentation/app/collections/model/collection-sheet';
import { useTranslations } from '@presentation/i18n';

/** How the assistant names this page's list of recipes. */
const ROSTER_LABEL = 'recipes';
const PHONE_COLUMNS = 2;
const GONE_CODES: ReadonlySet<FailureCode> = new Set([FailureCode.NotFound, FailureCode.Forbidden]);
const WIDE_COLUMNS = 3;

/**
 * /collections?id= — one collection of the viewer's saved recipes: its name and count,
 * its recipes in a grid, and More (rename, delete). A deleted or someone else's
 * collection shows a gone state with the way back.
 */
export const CollectionScreen = (): React.JSX.Element => {
  const t = useTranslations();
  const colors = useTheme().colors;
  const { isExpanded } = useLayout();
  const vm = useCollectionPage();
  const scrollable = useAssistantScrollable();
  const name = vm.collection?.name ?? CharConstants.empty;
  const list = vm.recipesList;
  const listState = list.status === StoreStatus.Loaded ? ListState.Ready : list.status === StoreStatus.Error ? ListState.Failed : ListState.Loading;
  const recipeNames = vm.recipes.map((recipe) => recipe.name);
  useAssistantScreenContent(() => [name, recipeRoster(ROSTER_LABEL, recipeNames, listState)].join(SCREEN_PART_SEPARATOR));
  useAssistantScreenReading(() => [name, listReading(ROSTER_LABEL, recipeNames, listState)].join(SCREEN_PART_SEPARATOR));

  // Only a missing or someone else's collection is gone; a dropped connection gets Retry.
  const isGone = vm.collectionId === null || (vm.failure !== null && GONE_CODES.has(vm.failure.code));
  const headerFailure = isGone ? null : vm.failure;
  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <PageTitle subject={name} />
      <ResponsiveContainer route="collection" gutter={false} fill>
        <CollectionHeader collection={vm.collection} onBack={vm.back} onMore={vm.openMenu} />
        {isGone ? (
          <ErrorState
            icon="folder-open-outline"
            title={t.collections.goneTitle}
            body={t.collections.goneBody}
            primaryLabel={t.collections.back}
            onPrimary={vm.back}
          />
        ) : (
          <>
            {vm.isSearchOffered ? <ListSearchBar value={vm.search.text} onChangeText={vm.search.onChangeText} /> : null}
            <CollectionGrid
              recipes={vm.recipes}
              columns={isExpanded ? WIDE_COLUMNS : PHONE_COLUMNS}
              isLoadingFirst={vm.isLoadingFirst}
              isLoadingMore={list.status === StoreStatus.Loaded && list.isLoadingMore}
              hasMore={list.status === StoreStatus.Loaded && list.hasMore}
              loadFailure={headerFailure ?? (list.status === StoreStatus.Error ? list.failure : null)}
              moreFailure={list.status === StoreStatus.Loaded ? list.moreFailure : null}
              scrollable={scrollable}
              onOpen={vm.openRecipe}
              onToggleSave={vm.toggleSave}
              onLoadMore={vm.loadMore}
              onRefresh={vm.refresh}
              onBrowse={vm.browse}
              noMatches={vm.search.isSearching ? <NoListMatches term={vm.search.term} onClear={vm.search.onClear} /> : null}
            />
          </>
        )}
      </ResponsiveContainer>
      <CollectionMenuSheet visible={vm.sheet === CollectionSheet.Menu} title={name} onRename={vm.askRename} onDelete={vm.askDelete} onClose={vm.closeSheet} />
      <CollectionNameSheet
        visible={vm.sheet === CollectionSheet.Rename}
        title={t.collections.renameTitle}
        confirmLabel={t.collections.save}
        initialName={name}
        onSubmit={vm.rename}
        onClose={vm.closeSheet}
      />
      <ConfirmSheet
        visible={vm.sheet === CollectionSheet.Delete}
        title={t.collections.deleteTitle}
        message={t.collections.deleteBody}
        confirmLabel={t.collections.delete}
        destructive
        loading={vm.isDeleting}
        error={vm.deleteError}
        onConfirm={() => void vm.confirmDelete(t.collections.deleteError)}
        onClose={vm.closeSheet}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  root: { flex: ValueConstants.one },
});

export default CollectionScreen;
