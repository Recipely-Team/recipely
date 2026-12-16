import { BottomSheet } from '@presentation/base/widgets/sheets/bottom-sheet';
import { CookedPhotoDraftForm } from '@presentation/app/recipes/[recipeId]/items/cooked-photos/cooked-photo-draft-form';
import type { CookedPhotoDraftModel } from '@presentation/app/recipes/[recipeId]/model/cooked-photos/cooked-photo-draft-model';
import { useTranslations } from '@presentation/i18n';

export interface AddCookedPhotoSheetProps {
  model: CookedPhotoDraftModel;
}

/** "Your dish": the picked photo before it is shared. Open while there is a draft. */
export const AddCookedPhotoSheet = ({ model }: AddCookedPhotoSheetProps): React.JSX.Element => {
  const t = useTranslations();
  return (
    <BottomSheet visible={model.draft !== null} title={t.cookedPhotos.sheetTitle} onClose={model.discard}>
      {model.draft === null ? null : (
        <CookedPhotoDraftForm draft={model.draft} onChooseAnother={() => void model.pick()} onShare={() => void model.share()} />
      )}
    </BottomSheet>
  );
};
