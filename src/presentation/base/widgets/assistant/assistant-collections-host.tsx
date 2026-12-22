import { ConfirmSheet } from '@presentation/base/widgets/sheets/confirm-sheet';
import { useAssistantCollectionActions } from '@presentation/base/hooks/assistant/actions/collections/use-assistant-collection-actions';
import { useTranslations } from '@presentation/i18n';

/**
 * The assistant's collection actions, mounted once at the root beside the pill.
 *
 * @remarks
 * - **A component, not a hook in the pill**, because "delete my desserts collection" must
 *   raise a sheet the user can see and answer, from whatever screen they said it on.
 * - **Nothing renders until a delete is pending**; the sheet's buttons and a spoken
 *   yes / no settle the same pending collection.
 */
export const AssistantCollectionsHost = (): React.JSX.Element => {
  const t = useTranslations();
  const { pendingDelete, confirmDelete, cancelDelete } = useAssistantCollectionActions();
  return (
    <ConfirmSheet
      visible={pendingDelete !== null}
      title={t.assistant.deleteCollectionTitle}
      message={t.assistant.deleteCollectionMessage}
      confirmLabel={t.assistant.deleteCollectionConfirm}
      destructive
      onConfirm={confirmDelete}
      onClose={cancelDelete}
    />
  );
};
