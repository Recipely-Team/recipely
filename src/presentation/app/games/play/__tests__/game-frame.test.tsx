/**
 * The game frame confines a game to its own origin and speaks only Game Kit envelopes: a page
 * outside the origin cannot navigate the player away, and a stray message cannot drive the host.
 */
/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
const mockInjected: string[] = [];
jest.mock('react-native-webview', () => {
  const { forwardRef, useImperativeHandle } = jest.requireActual<typeof import('react')>('react');
  const FakeWebView = forwardRef((_props: object, ref: unknown) => {
    useImperativeHandle(ref as never, () => ({ injectJavaScript: (js: string) => mockInjected.push(js) }));
    return null;
  });
  return { WebView: FakeWebView };
});

import { AppState } from 'react-native';
import { act } from 'react-test-renderer';
import { WebView } from 'react-native-webview';
import { renderComponent } from '@presentation/base/test-support/render-component';
import { callProp } from '@presentation/base/test-support/node-props';
import { GameFrame } from '@presentation/app/games/play/body/game-frame';

const envelope = (type: string): string => JSON.stringify({ kit: 1, id: 'g1', type, payload: {} });
const messageEvent = (data: string): { nativeEvent: { data: string } } => ({ nativeEvent: { data } });

const mount = (): { root: ReturnType<typeof renderComponent>['root']; onMessage: jest.Mock; onLoadError: jest.Mock } => {
  const onMessage = jest.fn();
  const onLoadError = jest.fn();
  const { root } = renderComponent(
    <GameFrame url="https://diner.example.net/#t=abc" launch={{ gameId: 'tiny-diner' }} reloadKey={0} onMessage={onMessage} onLoadError={onLoadError} />,
  );
  return { root, onMessage, onLoadError };
};

describe('GameFrame (native)', () => {
  beforeEach(() => mockInjected.splice(0));
  afterEach(() => jest.restoreAllMocks());

  it('loads only the game origin and refuses navigation anywhere else', () => {
    const web = mount().root.findByType(WebView);

    expect(web.props['originWhitelist']).toEqual(['https://diner.example.net']);
    expect(callProp(web, 'onShouldStartLoadWithRequest', { url: 'https://diner.example.net/play' })).toBe(true);
    expect(callProp(web, 'onShouldStartLoadWithRequest', { url: 'https://evil.example.org/' })).toBe(false);
    expect(web.props['setSupportMultipleWindows']).toBe(false);
  });

  it('forwards a Game Kit message and drops anything that is not one', () => {
    const { root, onMessage } = mount();
    const web = root.findByType(WebView);

    act(() => callProp(web, 'onMessage', messageEvent(envelope('exit'))));
    act(() => callProp(web, 'onMessage', messageEvent('not json')));
    act(() => callProp(web, 'onMessage', messageEvent(envelope('open-camera'))));

    expect(onMessage).toHaveBeenCalledTimes(1);
    expect(onMessage).toHaveBeenCalledWith({ type: 'exit' });
  });

  it('reports a load error and an HTTP error through the same callback', () => {
    const { root, onLoadError } = mount();
    const web = root.findByType(WebView);

    callProp(web, 'onError');
    callProp(web, 'onHttpError');

    expect(onLoadError).toHaveBeenCalledTimes(2);
  });

  it('answers ready with the launch envelope, stamped with a session id', () => {
    const { root, onMessage } = mount();

    act(() => callProp(root.findByType(WebView), 'onMessage', messageEvent(envelope('ready'))));

    expect(onMessage).toHaveBeenCalledWith({ type: 'ready' });
    expect(mockInjected).toHaveLength(1);
    expect(mockInjected[0]).toMatch(/^window\.postMessage\(/);
    expect(mockInjected[0]).toContain('sessionId');
    expect(mockInjected[0]).toContain('tiny-diner');
  });

  it('does not answer a message that is not ready with a launch', () => {
    const { root } = mount();

    act(() => callProp(root.findByType(WebView), 'onMessage', messageEvent(envelope('exit'))));

    expect(mockInjected).toHaveLength(0);
  });

  it('pauses the game when the app leaves the foreground, not when it returns, and stops listening on unmount', () => {
    const remove = jest.fn();
    const listen = jest.spyOn(AppState, 'addEventListener').mockReturnValue({ remove });
    const { renderer } = (() => {
      const r = renderComponent(
        <GameFrame url="https://diner.example.net/" launch={{}} reloadKey={0} onMessage={jest.fn()} onLoadError={jest.fn()} />,
      );
      return r;
    })();
    const change = (state: string): void => listen.mock.calls.forEach(([, fn]) => (fn as (s: string) => void)(state));

    act(() => change('background'));
    expect(mockInjected).toHaveLength(1);
    expect(mockInjected[0]).toContain('pause');
    act(() => change('active'));
    expect(mockInjected).toHaveLength(1);

    act(() => renderer.unmount());
    expect(remove).toHaveBeenCalled();
  });
});
