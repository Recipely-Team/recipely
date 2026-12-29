import { CharConstants } from '@core/constants';
import type { ContentKindType } from '@domain/recipes/contents/content-kind';
import type { TranslationsType } from '@presentation/i18n';

/** "milk, gluten", in the catalogue's language. */
export const kindList = (t: TranslationsType, kinds: Iterable<ContentKindType>): string =>
  [...kinds].map((kind) => t.diet.kinds[kind]).join(CharConstants.commaSpace);
