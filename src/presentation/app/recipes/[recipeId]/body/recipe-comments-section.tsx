import { memo } from 'react';
import { StyleSheet, View } from 'react-native';
import { CommentListSkeleton } from '@presentation/app/recipes/[recipeId]/items/comment-list-skeleton';
import { Pressable } from '@presentation/base/widgets/buttons/pressable';
import { AutoGrowTextInput } from '@presentation/base/widgets/inputs/auto-grow-text-input';
import { COMMENT_MAX_LENGTH } from '@presentation/app/recipes/[recipeId]/model/comments/comment-limits';
import { DirectionalIcon } from '@presentation/base/widgets/direction/directional-icon';
import { ThemedText } from '@presentation/base/widgets/text/themed-text';
import { SectionHeader } from '@presentation/base/widgets/text/section-header';
import { CommentCard } from '@presentation/app/recipes/[recipeId]/items/comment-card';
import { useTheme } from '@presentation/base/theme/context/use-theme';
import { useTranslations } from '@presentation/i18n';
import { spacing, radii, iconSizes, controlSizes, borderWidths, opacities } from '@presentation/base/theme';
import type { UseCommentHighlightResult } from '@presentation/app/recipes/[recipeId]/model/comments/use-comment-highlight-result';
import type { RecipeCommentsState } from '@application/comments/list/recipe-comments-state';
import type { CommentEntity } from '@domain/comments/comment-entity';
import { ValueConstants } from '@core/constants';
import { useCommentDraft } from '@presentation/app/recipes/[recipeId]/hooks/comments/use-comment-draft';

export interface RecipeCommentsSectionProps {
  commentState: RecipeCommentsState | undefined;
  userId: string | null;
  submitError: string | null;
  onFocusCommentInput: () => void;
  onAddComment: (text: string, onPosted: () => void) => void;
  onLoadMoreComments: () => void;
  onToggleCommentLike: (commentId: string) => void;
  onDeleteComment: (commentId: string) => void;
  onReportComment: (comment: CommentEntity) => void;
  commentHighlight: UseCommentHighlightResult;
}

/**
 * Comments block for the mobile detail screen: header, list (with loading/empty
 * states), load-more, and the comment composer with its inline submit error.
 * The composer's text is its own (`useCommentDraft`): typing re-renders this
 * block, not the detail screen.
 */
const RecipeCommentsSectionComponent = ({
  commentState,
  userId,
  submitError,
  onFocusCommentInput,
  onAddComment,
  onLoadMoreComments,
  onToggleCommentLike,
  onDeleteComment,
  onReportComment,
  commentHighlight,
}: RecipeCommentsSectionProps): React.JSX.Element => {
  const t = useTranslations();
  const colors = useTheme().colors;
  const composer = useCommentDraft(onAddComment);

  return (
    <>
      {/* A zero stays hidden, as it was before the count moved out of the
          title: "Yorumlar 0" beside the empty-state copy says it twice. */}
      <SectionHeader
        title={t.comments.title}
        count={commentState?.total === ValueConstants.zero ? undefined : commentState?.total}
      />

      {commentState?.isLoading ? (
        <CommentListSkeleton />
      ) : !commentState || commentState.items.length === ValueConstants.zero ? (
        <ThemedText variant="caption" muted style={styles.commentsEmpty}>
          {t.comments.empty}
        </ThemedText>
      ) : (
        <View style={styles.commentsList}>
          {commentState.items.map(({ comment, likedByMe }) => (
            <CommentCard
              key={comment.id}
              body={comment.body}
              authorDisplayName={comment.authorDisplayName}
              authorPhotoUrl={comment.authorPhotoUrl}
              createdAt={comment.createdAt}
              isOwn={comment.isAuthoredBy(userId)}
              likeCount={comment.likeCount}
              likedByMe={likedByMe}
              canLike
              onToggleLike={() => onToggleCommentLike(comment.id)}
              onDelete={() => onDeleteComment(comment.id)}
              onReport={() => onReportComment(comment)}
              highlighted={comment.id === commentHighlight.highlightedCommentId}
              nodeRef={
                comment.id === commentHighlight.targetCommentId
                  ? commentHighlight.registerTargetNode
                  : undefined
              }
            />
          ))}
        </View>
      )}

      {commentState !== undefined && commentState.items.length < commentState.total ? (
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ busy: commentState.isLoadingMore }}
          onPress={onLoadMoreComments}
          style={({ pressed }) => [
            styles.loadMoreBtn,
            { borderColor: colors.border, opacity: pressed ? opacities.pressedStrong : opacities.full },
          ]}
        >
          <ThemedText variant="caption" muted>
            {commentState.isLoadingMore ? t.common.loading : t.comments.loadMore}
          </ThemedText>
        </Pressable>
      ) : null}

      <View style={styles.commentInputRow}>
        <AutoGrowTextInput
          value={composer.draft}
          onChangeText={composer.onChangeDraft}
          placeholder={t.comments.placeholder}
          placeholderTextColor={colors.textMuted}
          style={[
            styles.commentInput,
            { backgroundColor: colors.surface, color: colors.text, borderColor: colors.border },
          ]}
          minHeight={controlSizes.searchBar}
          maxLength={COMMENT_MAX_LENGTH}
          onFocus={onFocusCommentInput}
        />
        <Pressable
          onPress={composer.onSubmit}
          disabled={commentState?.isSubmitting === true || composer.isEmpty}
          accessibilityRole="button"
          accessibilityLabel={t.comments.send}
          style={({ pressed }) => [
            styles.commentSendBtn,
            {
              backgroundColor: colors.primary,
              opacity:
                pressed || commentState?.isSubmitting === true || composer.isEmpty
                  ? opacities.disabledFaint
                  : opacities.full,
            },
          ]}
        >
          <DirectionalIcon name="send" size={iconSizes.md} color={colors.onOverlay} />
        </Pressable>
      </View>

      {submitError !== null ? (
        <ThemedText variant="caption" style={[styles.submitError, { color: colors.danger }]}>
          {submitError}
        </ThemedText>
      ) : null}
    </>
  );
};

/** Memoised: the recipe page re-renders on a like, a save or a step tick, and this section's props do not change with them. */
export const RecipeCommentsSection = memo(RecipeCommentsSectionComponent);

const styles = StyleSheet.create({
  commentsEmpty: {
    marginTop: spacing.sm,
  },
  commentsList: {
    gap: spacing.sm,
  },
  loadMoreBtn: {
    alignSelf: 'center',
    marginTop: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radii.round,
    borderWidth: borderWidths.hairline,
  },
  commentInputRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  commentInput: {
    flex: ValueConstants.one,
    borderRadius: radii.lg,
    borderWidth: borderWidths.hairline,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  commentSendBtn: {
    width: controlSizes.searchBar,
    height: controlSizes.searchBar,
    borderRadius: radii.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitError: {
    marginTop: spacing.xs,
  },
});
