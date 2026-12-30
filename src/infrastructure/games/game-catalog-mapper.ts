import { Chars, fail, isString, type Mapper, Numbers, ok, UrlSchemes } from '@shared-kernel/core';
import { ValidationFailure } from '@core/failure';
import { DiagnosticMessage } from '@core/failure/diagnostic-message';
import type { GameCatalogItem } from '@domain/games/game-catalog-item';
import { GameOrientation } from '@domain/games/game-orientation';
import type { GameCatalogItemDto } from '@infrastructure/games/dtos/game-catalog-item-dto';

const isText = (v: unknown): v is string => isString(v) && v.length > Numbers.zero;
const isNamed = (v: unknown): v is string => isString(v) && v.trim().length > Numbers.zero;
const isHttps = (v: unknown): v is string => isText(v) && v.startsWith(UrlSchemes.https);

/**
 * A catalogue row → `GameCatalogItem`.
 *
 * @remarks
 * - **Only https origins**: the player opens whatever `url` says, so anything else is refused.
 * - **A name of only spaces is no name**: the card would have no title.
 * - **Unknown orientation** falls back to portrait (the app's own orientation).
 */
export const toGameCatalogItem: Mapper<GameCatalogItemDto, GameCatalogItem> = (dto) => {
  const { id, url, coverUrl, name, blurb, kind, orientation } = dto;
  if (!isText(id) || !isHttps(url) || !isHttps(coverUrl) || !isNamed(name)) return fail(new ValidationFailure(DiagnosticMessage.games.invalidCatalogItem));
  return ok({
    id,
    url,
    coverUrl,
    name,
    blurb: isString(blurb) ? blurb : Chars.empty,
    kind: isString(kind) ? kind : Chars.empty,
    orientation: orientation === GameOrientation.Landscape ? GameOrientation.Landscape : GameOrientation.Portrait,
  });
};
