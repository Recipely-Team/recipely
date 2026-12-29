import { hostMessage, parseGameMessage } from '@presentation/app/games/play/model/game-kit-message';

const kit = (type: string, payload?: unknown) => JSON.stringify({ kit: 1, type, payload });

describe('parseGameMessage', () => {
  it.each(['ready', 'exit', 'score.submit'])('reads a %s message sent as JSON text', (type) => {
    expect(parseGameMessage(kit(type))).toEqual({ type });
  });

  it('reads a message that is already an object, as the web bridge delivers it', () => {
    expect(parseGameMessage({ kit: 1, type: 'ready' })).toEqual({ type: 'ready' });
  });

  it('reads a haptic with its pattern, or an empty pattern when it has none', () => {
    expect(parseGameMessage(kit('haptic', { pattern: 'success' }))).toEqual({ type: 'haptic', pattern: 'success' });
    expect(parseGameMessage(kit('haptic'))).toEqual({ type: 'haptic', pattern: '' });
    expect(parseGameMessage(kit('haptic', { pattern: 4 }))).toEqual({ type: 'haptic', pattern: '' });
  });

  it.each([
    ['text that is not JSON', 'not json'],
    ['JSON that is not an object', '42'],
    ['an object from another kit version', JSON.stringify({ kit: 2, type: 'ready' })],
    ['an object with no kit', JSON.stringify({ type: 'ready' })],
    ['a type that is not text', JSON.stringify({ kit: 1, type: 3 })],
    ['a type the host does not know', kit('launch')],
    ['null', null],
    ['a number', 7],
  ])('ignores %s', (_name, raw) => {
    expect(parseGameMessage(raw)).toBeNull();
  });
});

describe('hostMessage', () => {
  it('wraps the type and payload in the kit envelope with a fresh id', () => {
    const parsed = JSON.parse(hostMessage('launch', { level: 3 }));
    expect(parsed).toMatchObject({ kit: 1, type: 'launch', payload: { level: 3 } });
    expect(parsed.id).toMatch(/^h\d+$/);
  });

  it('sends an empty payload object when none is given', () => {
    expect(JSON.parse(hostMessage('pause')).payload).toEqual({});
  });
});
