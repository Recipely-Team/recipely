import type { ReactNode } from 'react';
import { DetailSkeleton } from '@presentation/app/recipes/[recipeId]/items/detail-skeleton';
import type Ionicons from '@expo/vector-icons/Ionicons';
import { FailureCodes } from '@shared-kernel/core';
import { UnknownFailure } from '@core/failure';
import { ErrorState } from '@presentation/base/widgets/feedback/error-state';
import {
  failureContent,
  failureIcon,
  failureSeverity,
} from '@presentation/base/errors/failure-lookups';
import { useTranslations } from '@presentation/i18n';
import type { Failure } from '@presentation/base/types';
import { StateViewStatus } from '@presentation/app/recipes/[recipeId]/model/state-view-status';
import { SeverityType } from '@presentation/base/theme/colors/surfaces/severity-type';

export interface StateViewProps {
  status: StateViewStatus;
  failure?: Failure | undefined;
  onRetry?: (() => void) | undefined;
  retryLabel?: string;
  /**
   * Optional way out on the error state (e.g. "Browse recipes"). For a NotFound
   * failure it replaces "Try again" as the primary action.
   */
  onSecondary?: () => void;
  secondaryLabel?: string;
  /** Small optional diagnostic code shown under the error actions. */
  code?: string;
  /** Empty-state copy + icon (the empty branch is always `neutral` severity). */
  emptyTitle?: string;
  emptyMessage?: string;
  emptyIcon?: keyof typeof Ionicons.glyphMap;
  children?: ReactNode;
}

const FALLBACK_EMPTY_ICON: keyof typeof Ionicons.glyphMap = 'file-tray-outline';

/**
 * Renders loading / error / empty / content branches from a discriminated
 * `status`. Error and empty states use the shared `ErrorState` design — fully
 * localized, severity-aware, and always offering a way out. The user-facing
 * copy is derived from the failure's class, never its raw message.
 *
 * @remarks
 * - **A NotFound offers no "Try again".** An old shared link or a notification
 *   about a deleted recipe can never load, so retrying was a dead end; when a
 *   secondary action is given it is promoted to the only (primary) action.
 */
export const StateView = ({
  status,
  failure,
  onRetry,
  retryLabel,
  onSecondary,
  secondaryLabel,
  code,
  emptyTitle,
  emptyMessage,
  emptyIcon,
  children,
}: StateViewProps): React.JSX.Element => {
  const t = useTranslations();
  switch (status) {
    case StateViewStatus.Loading:
      return (
        <DetailSkeleton />
      );
    case StateViewStatus.Error: {
      const f = failure ?? new UnknownFailure();
      const content = failureContent(t, f);
      // A recipe that is gone stays gone: retrying cannot succeed, so the way out becomes the primary action.
      if (f.code === FailureCodes.notFound && onSecondary !== undefined && secondaryLabel !== undefined) {
        return (
          <ErrorState
            severity={failureSeverity(f)}
            icon={failureIcon(f)}
            title={content.title}
            body={content.body}
            primaryLabel={secondaryLabel}
            onPrimary={onSecondary}
            code={code}
          />
        );
      }
      return (
        <ErrorState
          severity={failureSeverity(f)}
          icon={failureIcon(f)}
          title={content.title}
          body={content.body}
          primaryLabel={onRetry !== undefined ? (retryLabel ?? t.errors.retry) : undefined}
          onPrimary={onRetry}
          secondaryLabel={secondaryLabel}
          onSecondary={onSecondary}
          code={code}
        />
      );
    }
    case StateViewStatus.Empty:
      return (
        <ErrorState
          severity={SeverityType.Neutral}
          icon={emptyIcon ?? FALLBACK_EMPTY_ICON}
          title={emptyTitle ?? t.common.empty}
          body={emptyMessage}
          primaryLabel={onRetry !== undefined ? (retryLabel ?? t.common.retry) : undefined}
          onPrimary={onRetry}
        />
      );
    case StateViewStatus.Content:
      return <>{children}</>;
  }
};

