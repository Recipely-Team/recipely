import { ValueConstants } from '@core/constants';
import { ContentKind, type ContentKindType } from '@domain/recipes/contents/content-kind';
import type { IngredientContent } from '@domain/recipes/contents/ingredient-content';
import type { IngredientContentDto } from '@infrastructure/recipes/contents/ingredient-content-dto';

const KINDS: ReadonlySet<string> = new Set(Object.values(ContentKind));
const isKnownKind = (kind: string): kind is ContentKindType => KINDS.has(kind);

/** The server's reading of the lines, less any kind this version cannot name; absent stays absent. */
export const toIngredientContents = (dtos: readonly IngredientContentDto[] | undefined): { contents?: readonly IngredientContent[] } =>
  dtos === undefined
    ? {}
    : {
        contents: dtos
          .map(({ line, food, kinds }) => ({ line, food, kinds: kinds.filter(isKnownKind) }))
          .filter(({ kinds }) => kinds.length > ValueConstants.zero),
      };
