import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { type Href, usePathname, useRouter } from 'expo-router';
import { StoreStatus } from '@application/store/store-status';
import type { RecipeEntity } from '@domain/recipes/recipe-entity';
import { RoutePaths } from '@presentation/base/constants';
import { useGuestGate } from '@presentation/base/hooks/auth/use-guest-gate';
import { useSignedInUserId } from '@presentation/base/hooks/auth/use-signed-in-user-id';
import { SignInPromptSheet } from '@presentation/base/widgets/sheets/sign-in-prompt-sheet';
import { SectionHeader } from '@presentation/base/widgets/text/section-header';
import { ThemedText } from '@presentation/base/widgets/text/themed-text';
import { useTheme } from '@presentation/base/theme/context/use-theme';
import { fontSizes, fontWeights, letterSpacings, spacing } from '@presentation/base/theme';
import { CookedPhotosGrid } from '@presentation/app/recipes/[recipeId]/body/cooked-photos/cooked-photos-grid';
import { CookedPhotosStrip } from '@presentation/app/recipes/[recipeId]/body/cooked-photos/cooked-photos-strip';
import { useAssistantCookedPhoto } from '@presentation/app/recipes/[recipeId]/hooks/cooked-photos/use-assistant-cooked-photo';
import { useCookedPhotoDraft } from '@presentation/app/recipes/[recipeId]/hooks/cooked-photos/use-cooked-photo-draft';
import { useCookedPhotos } from '@presentation/app/recipes/[recipeId]/hooks/cooked-photos/use-cooked-photos';
import { CookedPhotosEmptyCard } from '@presentation/app/recipes/[recipeId]/items/cooked-photos/cooked-photos-empty-card';
import { CookedPhotosRetry } from '@presentation/app/recipes/[recipeId]/items/cooked-photos/cooked-photos-retry';
import { CookedPhotosSkeleton } from '@presentation/app/recipes/[recipeId]/items/cooked-photos/cooked-photos-skeleton';
import { AddCookedPhotoSheet } from '@presentation/app/recipes/[recipeId]/sheets/cooked-photos/add-cooked-photo-sheet';
import { CookedPhotoViewer } from '@presentation/app/recipes/[recipeId]/sheets/cooked-photos/cooked-photo-viewer';
import { useTranslations } from '@presentation/i18n';
import { ValueConstants } from '@core/constants';

export interface CookedPhotosSectionProps {
  recipe: RecipeEntity;
  isRecipeOwner: boolean;
  /** The wide page's grid and heading; the phone's strip and section rule otherwise. */
  isGrid: boolean;
}

const nothing = (): void => undefined;

/**
 * "Made by cooks": photos of the dish from people who cooked it, above the
 * comments (design spec → I cooked this).
 *
 * @remarks
 * - **Draws nothing** while the flag is off or when nobody else can open the
 *   recipe, so a private recipe never asks for a photo.
 * - **Guests look, members add**: Add and Report open the sign-in prompt.
 */
export const CookedPhotosSection = ({ recipe, isRecipeOwner, isGrid }: CookedPhotosSectionProps): React.JSX.Element | null => {
  const t = useTranslations();
  const colors = useTheme().colors;
  const router = useRouter();
  const pathname = usePathname();
  const userId = useSignedInUserId();
  const { isVisible, list, reload, loadMore } = useCookedPhotos(recipe, userId);
  const gate = useGuestGate(userId);
  const draft = useCookedPhotoDraft(recipe.id, nothing);
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const pick = (): void => void draft.pick();
  useAssistantCookedPhoto(isVisible, userId !== null, recipe.name, pick);

  if (!isVisible) return null;

  const isLoaded = list.status === StoreStatus.Loaded;
  const photos = isLoaded ? list.items : [];
  const total = isLoaded ? list.total : ValueConstants.zero;
  const onAdd = (): void => gate.requestGate(pick, t.cookedPhotos.signInToAdd);
  const shared = { photos, userId, onAdd, onOpen: setOpenIndex, onLoadMore: loadMore };

  const content = (): React.JSX.Element => {
    if (list.status === StoreStatus.Error) return <CookedPhotosRetry onRetry={reload} />;
    if (list.status !== StoreStatus.Loaded) return <CookedPhotosSkeleton />;
    if (photos.length === ValueConstants.zero) return <CookedPhotosEmptyCard onAdd={onAdd} />;
    return isGrid ? <CookedPhotosGrid {...shared} hasMore={list.hasMore} isLoadingMore={list.isLoadingMore} /> : <CookedPhotosStrip {...shared} />;
  };

  return (
    <View style={isGrid ? styles.grid : null}>
      {isGrid ? (
        <ThemedText style={[styles.heading, { color: colors.text }]}>
          {total > ValueConstants.zero ? `${t.cookedPhotos.title} · ${String(total)}` : t.cookedPhotos.title}
        </ThemedText>
      ) : (
        <SectionHeader title={t.cookedPhotos.title} count={total > ValueConstants.zero ? total : undefined} />
      )}
      {content()}

      <AddCookedPhotoSheet model={draft} />
      {openIndex === null ? null : (
        <CookedPhotoViewer
          recipeId={recipe.id}
          photos={photos}
          total={total}
          initialIndex={openIndex}
          userId={userId}
          isRecipeOwner={isRecipeOwner}
          onLoadMore={loadMore}
          onSignInToReport={() => {
            setOpenIndex(null);
            gate.requestGate(nothing, t.cookedPhotos.signInToReport);
          }}
          onClose={() => setOpenIndex(null)}
        />
      )}
      <SignInPromptSheet
        visible={gate.promptVisible}
        message={gate.promptMessage}
        onClose={gate.closePrompt}
        onSignIn={() => {
          gate.closePrompt();
          // Cast: the dynamic redirect param cannot be checked against the typed-routes union.
          router.push(RoutePaths.loginWithRedirect(pathname) as Href);
        }}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  grid: {
    gap: spacing.md,
  },
  heading: {
    fontSize: fontSizes.subheading,
    fontWeight: fontWeights.bold,
    letterSpacing: letterSpacings.tight,
  },
});
