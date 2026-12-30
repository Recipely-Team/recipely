import type { Failure } from '@shared-kernel/core';
import { BottomSheet } from '@presentation/base/widgets/sheets/bottom-sheet';
import { CollectionNameForm } from '@presentation/base/widgets/collections/collection-name-form';

export interface CollectionNameSheetProps {
  visible: boolean;
  title: string;
  confirmLabel: string;
  initialName: string;
  onSubmit: (name: string) => Promise<Failure | null>;
  onClose: () => void;
}

/** New collection / Rename: the name form in a bottom sheet (a centred dialog on the web). */
export const CollectionNameSheet = ({ visible, title, confirmLabel, initialName, onSubmit, onClose }: CollectionNameSheetProps): React.JSX.Element => (
  <BottomSheet visible={visible} title={title} onClose={onClose} showCloseButton>
    {visible ? <CollectionNameForm initialName={initialName} confirmLabel={confirmLabel} onSubmit={onSubmit} onCancel={onClose} /> : null}
  </BottomSheet>
);
