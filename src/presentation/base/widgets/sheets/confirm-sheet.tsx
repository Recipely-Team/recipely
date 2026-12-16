import { BottomSheet } from '@presentation/base/widgets/sheets/bottom-sheet';
import { ConfirmBody } from '@presentation/base/widgets/sheets/confirm-body';

export interface ConfirmSheetProps {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  /** The dismiss action's label; "Cancel" when omitted. A question that is not a confirmation says "Not now". */
  cancelLabel?: string;
  onConfirm: () => void;
  onClose: () => void;
  /** Renders the confirm action in the danger palette (delete / sign out). */
  destructive?: boolean;
  /** Disables the actions and swaps the confirm label for a loading string while a request is in flight. */
  loading?: boolean;
  /** Inline error surfaced inside the still-open sheet after a failed confirm. */
  error?: string | undefined;
}

/**
 * Cross-platform confirmation dialog built on {@link BottomSheet} (a themed
 * modal), so it works on web where `Alert.alert` is a no-op. Presents a
 * cancellable prompt with a Cancel action and a primary/destructive Confirm
 * action, keeping the sheet open on failure to show an inline error.
 */
export const ConfirmSheet = ({
  visible,
  title,
  onClose,
  ...rest
}: ConfirmSheetProps): React.JSX.Element => (
  <BottomSheet visible={visible} title={title} onClose={onClose}>
    <ConfirmBody {...rest} onCancel={onClose} />
  </BottomSheet>
);
