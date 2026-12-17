import { BottomSheet } from '@presentation/base/widgets/sheets/bottom-sheet';
import { PrimaryButton } from '@presentation/base/widgets/buttons/primary-button';
import { diarySizes } from '@presentation/base/theme';
import { GoalsFields } from '@presentation/app/diary/body/goals/goals-fields';
import { WorkOutForm } from '@presentation/app/diary/body/goals/work-out-form';
import { WorkOutFooter } from '@presentation/app/diary/items/goals/work-out-footer';
import { useGoalsForm } from '@presentation/app/diary/hooks/use-goals-form';
import { useGoalsWorkOut } from '@presentation/app/diary/hooks/use-goals-work-out';
import { useTranslations } from '@presentation/i18n';

export interface GoalsSheetProps {
  visible: boolean;
  onClose: () => void;
}

/**
 * Daily goals (design spec → Food Diary §7). Saving recomputes the whole diary
 * at once — the store re-derives every cached day and month.
 *
 * @remarks
 * - **"Work out my goals" replaces the content of this same sheet**, because
 *   iOS will not open a second modal while the first is closing. It only fills
 *   the fields; nothing changes until Save.
 */
export const GoalsSheet = ({ visible, onClose }: GoalsSheetProps): React.JSX.Element => {
  const strings = useTranslations().diary;
  const form = useGoalsForm(visible, onClose);
  const workOut = useGoalsWorkOut(visible, form.waterGlasses, form.fill);
  const resetToDefaults = (): void => {
    workOut.forget();
    form.resetToDefaults();
  };

  return (
    <BottomSheet
      visible={visible}
      title={workOut.isAsking ? strings.workOut.title : strings.dailyGoals}
      onClose={onClose}
      rightAction={workOut.isAsking ? undefined : { label: strings.goalsDefaults, onPress: resetToDefaults }}
      dialogMaxWidth={diarySizes.goalsDialogMaxWidth}
      contentKey={workOut.isAsking ? 'questions' : 'goals'}
      footer={
        workOut.isAsking ? (
          <WorkOutFooter onBack={workOut.goBack} onFinish={workOut.finish} />
        ) : (
          <PrimaryButton label={strings.saveGoals} onPress={form.save} loading={form.isSaving} disabled={form.candidate === null} />
        )
      }
    >
      {workOut.isAsking ? <WorkOutForm workOut={workOut} /> : <GoalsFields form={form} workOut={workOut} />}
    </BottomSheet>
  );
};
