import type { ReactElement } from 'react';
import { FlatList, type FlatListProps, type ListRenderItem, type StyleProp, type ViewStyle } from 'react-native';
import { ListConstants } from '@presentation/base/constants/list-constants';
import { LayoutDirection } from '@presentation/base/widgets/direction/layout-direction';
import { useIsRightToLeft } from '@presentation/i18n/use-is-right-to-left';

export interface HorizontalListProps<T>
  extends Pick<FlatListProps<T>, 'data' | 'keyExtractor' | 'contentContainerStyle' | 'accessibilityRole' | 'ItemSeparatorComponent' | 'ListHeaderComponentStyle'> {
  renderItem: ListRenderItem<T>;
  header?: ReactElement;
  onEndReached: () => void;
  style?: StyleProp<ViewStyle>;
}

/**
 * A sideways list that pages as it is scrolled, from whichever side the language starts on.
 *
 * @remarks
 * - **A list counts from the left, always.** Inside a mirrored page the browser's offsets turn negative and a
 *   phone opens at the far end, so in Arabic the next page never came, or came at once. The list itself
 *   therefore stays left-to-right and is flipped (`inverted`), and what it holds is laid out from the right again.
 */
export const HorizontalList = <T,>({ renderItem, header, style, ...list }: HorizontalListProps<T>): React.JSX.Element => {
  const isRightToLeft = useIsRightToLeft();
  const mirrored = (content: ReactElement | null): ReactElement | null =>
    isRightToLeft && content !== null ? <LayoutDirection isRightToLeft>{content}</LayoutDirection> : content;
  return (
    <LayoutDirection isRightToLeft={false} style={style}>
      <FlatList
        {...list}
        horizontal
        inverted={isRightToLeft}
        // Explicit: FlatList clips by default on Android, which crashes Fabric (rule R).
        removeClippedSubviews={false}
        initialNumToRender={ListConstants.initialRows}
        maxToRenderPerBatch={ListConstants.rowsPerBatch}
        windowSize={ListConstants.windowSize}
        onEndReachedThreshold={ListConstants.endReachedThreshold}
        showsHorizontalScrollIndicator={false}
        renderItem={(info) => mirrored(renderItem(info) as ReactElement | null)}
        ListHeaderComponent={mirrored(header ?? null) ?? undefined}
      />
    </LayoutDirection>
  );
};
