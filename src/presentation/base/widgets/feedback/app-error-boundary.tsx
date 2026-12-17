import { Component, type ErrorInfo, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { isMissingPageError } from '@presentation/base/widgets/feedback/is-missing-page-error';
import { reloadForMissingPage } from '@presentation/base/widgets/feedback/reload-for-missing-page';
import { ErrorState } from '@presentation/base/widgets/feedback/error-state';
import { t } from '@presentation/i18n';
import { CharConstants, ValueConstants } from '@core/constants';
import { SeverityType } from '@presentation/base/theme/colors/surfaces/severity-type';

export interface AppErrorBoundaryProps {
  children: ReactNode;
  /** Records the crash. Filled by the composition root — presentation may not reach Firebase (rule 17). */
  onError: (error: unknown, context: string) => void;
}

interface AppErrorBoundaryState {
  hasError: boolean;
  error?: unknown;
}

const CONTEXT = 'AppErrorBoundary';

/**
 * The last thing between a render-time throw and a blank screen.
 *
 * @remarks
 * - **A class, and only because React requires one.** `componentDidCatch` /
 *   `getDerivedStateFromError` have no hook equivalent; this is the one place
 *   in presentation where the framework dictates the shape.
 * - **What it is FOR.** A throw during render unmounts the tree above it. In a
 *   release build that is not a red screen, it is an app that goes white or
 *   closes — and, until now, told us nothing. Everything reaching here is by
 *   definition something nobody predicted, so it is always crash-worthy.
 * - **Recovery is a remount, not a reload.** Clearing the flag re-renders the
 *   children; if the cause was transient (a half-loaded response) the user is
 *   back where they were, and if it was not they get this screen again rather
 *   than a loop of restarts. A web page whose file is gone does reload.
 */
export class AppErrorBoundary extends Component<AppErrorBoundaryProps, AppErrorBoundaryState> {
  override state: AppErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(error: unknown): AppErrorBoundaryState {
    return { hasError: true, error };
  }

  override componentDidCatch(error: Error, info: ErrorInfo): void {
    if (reloadForMissingPage(error, false)) return;
    // The component stack says where.
    this.props.onError(error, `${CONTEXT}${info.componentStack ?? CharConstants.empty}`);
  }

  private readonly handleRetry = (): void => {
    if (reloadForMissingPage(this.state.error, true)) return;
    this.setState({ hasError: false });
  };

  override render(): ReactNode {
    if (!this.state.hasError) return this.props.children;

    const copy = isMissingPageError(this.state.error) ? t().errors.network : t().errors.unknown;
    return (
      <View style={styles.root}>
        <ErrorState
          severity={SeverityType.Danger}
          icon="sad-outline"
          title={copy.title}
          body={copy.body}
          primaryLabel={t().common.retry}
          onPrimary={this.handleRetry}
        />
      </View>
    );
  }
}

const styles = StyleSheet.create({
  root: {
    flex: ValueConstants.one,
  },
});
