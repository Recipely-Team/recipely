import type { TranslationsType } from '@presentation/i18n/translations';
import type { FilePage } from '@presentation/app/import-recipe/model/file/file-page';
import { ImportFileBatch } from '@domain/recipes/import-file/import-file-batch';
import { Numbers } from '@shared-kernel/core';
import { COUNT_TOKEN } from '@presentation/app/import-recipe/model/file/count-token';

/** What the reading screen says it is reading: "your PDF", "your photo", "your 3 photos". */
export const readingSubject = (pages: readonly FilePage[], copy: TranslationsType['fileImport']): string => {
  if (ImportFileBatch.holdsPdf(pages.map((page) => page.file))) return copy.yourPdf;
  if (pages.length === Numbers.one) return copy.yourPhoto;
  return copy.yourPhotos.replace(COUNT_TOKEN, String(pages.length));
};
