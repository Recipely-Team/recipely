/**
 * The web frame accepts messages only from the game's own origin and sends the launch envelope back
 * to that origin alone.
 */
import { act } from 'react-test-renderer';
import { renderComponent } from '@presentation/base/test-support/render-component';
import { callProp } from '@presentation/base/test-support/node-props';
import { GameFrame } from '@presentation/app/games/play/body/game-frame.web';

const ORIGIN = 'https://diner.example.net';
const envelope = (type: string): string => JSON.stringify({ kit: 1, id: 'g1', type, payload: {} });

type Listener = (e: { origin: string; data: unknown }) => void;

describe('GameFrame (web)', () => {
  let listeners: Listener[];
  let mountedRenderer: ReturnType<typeof renderComponent>['renderer'] | null = null;
  const originalWindow = globalThis.window;

  beforeEach(() => {
    listeners = [];
    Object.assign(globalThis, {
      window: {
        addEventListener: (_: string, fn: Listener) => listeners.push(fn),
        removeEventListener: (_: string, fn: Listener) => {
          listeners = listeners.filter((l) => l !== fn);
        },
      },
    });
  });
  afterEach(() => {
    // Unmount while the fake window still answers removeEventListener.
    if (mountedRenderer !== null) act(() => mountedRenderer?.unmount());
    mountedRenderer = null;
    Object.assign(globalThis, { window: originalWindow });
  });

  const mount = (): { onMessage: jest.Mock; onLoadError: jest.Mock; root: ReturnType<typeof renderComponent>['root']; renderer: ReturnType<typeof renderComponent>['renderer'] } => {
    const onMessage = jest.fn();
    const onLoadError = jest.fn();
    const { root, renderer } = renderComponent(<GameFrame url={`${ORIGIN}/#g=1`} launch={{ gameId: 'tiny-diner' }} reloadKey={0} onMessage={onMessage} onLoadError={onLoadError} />);
    mountedRenderer = renderer;
    return { onMessage, onLoadError, root, renderer };
  };

  it('forwards a Game Kit message from the game origin', () => {
    const { onMessage } = mount();

    act(() => listeners.forEach((l) => l({ origin: ORIGIN, data: envelope('exit') })));

    expect(onMessage).toHaveBeenCalledWith({ type: 'exit' });
  });

  it('ignores messages from another origin and non-envelope payloads', () => {
    const { onMessage } = mount();

    act(() => listeners.forEach((l) => l({ origin: 'https://evil.example.org', data: envelope('exit') })));
    act(() => listeners.forEach((l) => l({ origin: ORIGIN, data: 'hello' })));

    expect(onMessage).not.toHaveBeenCalled();
  });

  it('answers ready without a reachable frame window by still telling the host', () => {
    const { onMessage } = mount();

    act(() => listeners.forEach((l) => l({ origin: ORIGIN, data: envelope('ready') })));

    expect(onMessage).toHaveBeenCalledWith({ type: 'ready' });
  });

  it('stops listening once the frame unmounts', () => {
    const { renderer } = mount();
    expect(listeners).toHaveLength(1);

    act(() => renderer.unmount());

    expect(listeners).toHaveLength(0);
  });

  it('titles the frame with the origin and reports an error', () => {
    const { root, onLoadError } = mount();
    const frame = root.findByType('iframe' as never);

    callProp(frame, 'onError');

    expect(frame.props['title']).toBe(ORIGIN);
    expect(onLoadError).toHaveBeenCalledTimes(1);
  });
});
