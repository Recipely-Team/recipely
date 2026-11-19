import { hostMessage, parseGameMessage } from '@presentation/app/games/play/model/game-kit-message';

describe('Game Kit v1 messages', () => {
  it('reads the envelopes the host acts on', () => {
    expect(parseGameMessage(JSON.stringify({ kit: 1, id: 'g1', type: 'ready', payload: {} }))).toEqual({ type: 'ready' });
    expect(parseGameMessage({ kit: 1, id: 'g2', type: 'exit' })).toEqual({ type: 'exit' });
    expect(parseGameMessage({ kit: 1, id: 'g3', type: 'haptic', payload: { pattern: 'success' } })).toEqual({ type: 'haptic', pattern: 'success' });
  });

  it('ignores anything that is not a Game Kit v1 envelope', () => {
    expect(parseGameMessage('not json')).toBeNull();
    expect(parseGameMessage({ type: 'exit' })).toBeNull();
    expect(parseGameMessage({ kit: 2, type: 'exit' })).toBeNull();
    expect(parseGameMessage({ kit: 1, type: 'navigate', payload: { url: 'https://example.com' } })).toBeNull();
    expect(parseGameMessage(null)).toBeNull();
  });

  it('builds host envelopes a game can parse', () => {
    const m = JSON.parse(hostMessage('launch', { locale: 'en' })) as Record<string, unknown>;
    expect(m['kit']).toBe(1);
    expect(m['type']).toBe('launch');
    expect(m['payload']).toEqual({ locale: 'en' });
  });
});
