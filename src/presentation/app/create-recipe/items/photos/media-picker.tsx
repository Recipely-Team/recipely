import { useCallback, useState } from 'react';
import { StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import { ThemedText } from '@presentation/base/widgets/text/themed-text';
import { useTheme } from '@presentation/base/theme/context/use-theme';
import { lineHeightFor, lineHeights, fontSizes, spacing } from '@presentation/base/theme';
import { useTranslations } from '@presentation/i18n';
import { Numbers } from '@shared-kernel/core';
import type { MediaItem } from '@domain/recipes/media/media-item';
import type { EditorPickTarget } from '@presentation/app/create-recipe/model/photos/editor-pick-target';
import { useMediaPick } from '@presentation/app/create-recipe/hooks/use-media-pick';
import { photoGridLayout } from '@presentation/app/create-recipe/model/photos/photo-grid-layout';
import { PhotoGridTile } from '@presentation/app/create-recipe/items/photos/photo-grid-tile';
import { PhotoGridAddTile } from '@presentation/app/create-recipe/items/photos/photo-grid-add-tile';
import { PhotoDropZone } from '@presentation/app/create-recipe/items/photos/photo-drop-zone';

export interface MediaPickerProps {
  media: readonly MediaItem[];
  /** Called just before the camera or gallery opens; see `useMediaPick`. */
  onBeforePick: () => EditorPickTarget;
  onAdd: (items: MediaItem[]) => void;
  onRemove: (index: number) => void;
  onSetCover: (index: number) => void;
}

/**
 * The editor's photo grid: the cover as a 2×2 tile, the rest flowing into the
 * cells beside and below it, and an Add tile last.
 *
 * @remarks
 * - **Columns follow the grid's measured width** — three on a phone sheet,
 *   up to five in the web dialog — see `photoGridLayout`.
 * - **Nothing renders until the width is known.** Tiles are sized from it, so
 *   a first frame at width zero would draw every tile on top of the next.
 */
export const MediaPicker = ({ media, onBeforePick, onAdd, onRemove, onSetCover }: MediaPickerProps): React.JSX.Element => {
  const t = useTranslations();
  const colors = useTheme().colors;
  const [width, setWidth] = useState(Numbers.zero);
  const [skipped, setSkipped] = useState(Numbers.zero);
  const onSkip = useCallback((count: number) => setSkipped(count), []);
  const addPhotos = useMediaPick(onBeforePick, onAdd, onSkip);

  const onLayout = (event: LayoutChangeEvent): void => setWidth(event.nativeEvent.layout.width);
  const layout = photoGridLayout(width, media.length);
  const addCell = layout.cells[layout.cells.length - Numbers.one];

  return (
    <View style={styles.root}>
      {media.length === Numbers.zero ? (
        <PhotoDropZone onPress={() => void addPhotos()} />
      ) : (
        <View onLayout={onLayout} style={{ height: width > Numbers.zero ? layout.height : Numbers.zero }}>
          {width > Numbers.zero ? (
            <>
              {media.map((item, i) => {
                const cell = i === Numbers.zero ? { x: Numbers.zero, y: Numbers.zero } : layout.cells[i - Numbers.one];
                return (
                  <PhotoGridTile
                    key={`${item.url}:${String(i)}`}
                    url={item.url}
                    focus={item.focus}
                    isCover={i === Numbers.zero}
                    size={i === Numbers.zero ? layout.cover : layout.tile}
                    x={cell?.x ?? Numbers.zero}
                    y={cell?.y ?? Numbers.zero}
                    onRemove={() => onRemove(i)}
                    onSetCover={() => onSetCover(i)}
                  />
                );
              })}
              {addCell !== undefined ? (
                <PhotoGridAddTile size={layout.tile} x={addCell.x} y={addCell.y} onPress={() => void addPhotos()} />
              ) : null}
            </>
          ) : null}
        </View>
      )}
      {skipped > Numbers.zero ? (
        <ThemedText variant="caption" style={[styles.error, { color: colors.danger }]}>
          {t.mediaPicker.rejected}
        </ThemedText>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    gap: spacing.sm,
  },
  error: {
    fontSize: fontSizes.caption,
    lineHeight: lineHeightFor(fontSizes.caption, lineHeights.normal),
  },
});
