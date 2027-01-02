import type { MealParseInputType } from '@domain/diary/meal/meal-parse-input';
import { MealParseInputKind } from '@domain/diary/meal/meal-parse-input-kind';
import { MEDIA_UPLOAD_MAX_EDGE } from '@infrastructure/constants/media-upload';
import type { PickedPhoto } from '@presentation/base/photo-pick/picked-photo';
import { shrinkForUpload } from '@presentation/base/utils/shrink-for-upload';
import { uploadFileMeta } from '@presentation/base/utils/upload-file-meta';

const MEAL_FILE_PREFIX = 'meal';

/** A picked photo of a meal, shrunk and named for the parser that reads the food in it. */
export const toMealPhotoInput = async (photo: PickedPhoto, locale: string, note: string | null): Promise<MealParseInputType> => {
  const uri = await shrinkForUpload({ uri: photo.uri, width: photo.width, height: photo.height }, MEDIA_UPLOAD_MAX_EDGE);
  return { kind: MealParseInputKind.Photo, uri, ...uploadFileMeta(uri, MEAL_FILE_PREFIX, String(Date.now())), locale, note };
};
