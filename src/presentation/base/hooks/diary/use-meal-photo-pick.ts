import { useCallback } from 'react';
import * as ImagePicker from 'expo-image-picker';
import { Numbers } from '@shared-kernel/core';
import type { MealParseInputType } from '@domain/diary/meal/meal-parse-input';
import { PickSource } from '@presentation/base/utils/pick-source';
import { askPickSource } from '@presentation/base/utils/ask-pick-source';
import { toMealPhotoInput } from '@presentation/base/utils/diary/to-meal-photo-input';
import { toPhotoNote } from '@domain/common/photo-note';
import { RoutePaths } from '@presentation/base/constants';
import { launchPhotoPicker } from '@presentation/base/photo-pick/launch-photo-picker';
import { PhotoPickPurpose } from '@presentation/base/photo-pick/photo-pick-purpose';
import type { PhotoPickNote } from '@presentation/base/photo-pick/photo-pick-note';
import { useTranslations } from '@presentation/i18n';

const PICKER_OPTIONS: ImagePicker.ImagePickerOptions = { mediaTypes: 'images' };

/** The day and meal the photo is logged to; a restart reopens the sheet on them. */
type MealTarget = NonNullable<PhotoPickNote['meal']>;

/** What a pick ended in: a photo to parse, nothing (cancelled), or no permission. */
type MealPhotoPick = { photo: MealParseInputType } | { photo: null; denied: boolean };

/**
 * Camera or library → a shrunk local photo ready for the meal parser. The same
 * picker, permission checks and `shrinkForUpload` as the avatar and recipe
 * photos; no new native module. The camera-or-library question is skipped on web.
 * The caller passes the text typed beside the photo, sent with it to the AI as a note.
 */
export const useMealPhotoPick = (locale: string, meal: MealTarget): ((text: string) => Promise<MealPhotoPick>) =>
  {
  const t = useTranslations();
  return useCallback(async (text: string): Promise<MealPhotoPick> => {
    const source = await askPickSource(t.diary.mealLogPhoto);
    if (source === null) return { photo: null, denied: false };
    const isCamera = source === PickSource.Camera;
    const perm = isCamera ? await ImagePicker.requestCameraPermissionsAsync() : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) return { photo: null, denied: true };
    const result = await launchPhotoPicker(source, PICKER_OPTIONS, {
      purpose: PhotoPickPurpose.MealLog,
      route: RoutePaths.diary,
      subjectId: null,
      text,
      meal,
    });
    const asset = result.canceled ? undefined : result.assets[Numbers.zero];
    if (asset === undefined) return { photo: null, denied: false };
    return { photo: await toMealPhotoInput(asset, locale, toPhotoNote(text)) };
  }, [locale, meal, t]);
};
