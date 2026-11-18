import { CharConstants } from '@core/constants';
import { isObject, isString } from '@core/guards/type-guards';
import type { GameToHost } from '@presentation/app/games/play/model/game-to-host';

const KIT = 1;

/**
 * Reads a Game Kit v1 envelope `{ kit: 1, id, type, payload }` from a game. Returns null for
 * anything that is not one, so a page cannot drive the host with arbitrary messages.
 */
export const parseGameMessage = (raw: unknown): GameToHost | null => {
  let data: unknown = raw;
  if (isString(raw)) {
    try {
      data = JSON.parse(raw);
    } catch {
      return null;
    }
  }
  if (!isObject(data)) return null;
  const o = data;
  if (o['kit'] !== KIT || !isString(o['type'])) return null;
  const payload = isObject(o['payload']) ? o['payload'] : {};
  switch (o['type']) {
    case 'ready':
    case 'exit':
    case 'score.submit':
      return { type: o['type'] };
    case 'haptic':
      return { type: 'haptic', pattern: isString(payload['pattern']) ? payload['pattern'] : CharConstants.empty };
    default:
      return null;
  }
};

/** A host → game envelope as the string a game parses. */
export const hostMessage = (type: 'launch' | 'pause' | 'resume', payload: unknown = {}): string =>
  JSON.stringify({ kit: KIT, id: `h${Date.now()}`, type, payload });
