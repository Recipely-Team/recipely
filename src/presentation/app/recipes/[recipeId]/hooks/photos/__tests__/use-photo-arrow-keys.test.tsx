/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
const mockIsWeb = jest.fn();
jest.mock('@infrastructure/constants/platform', () => ({ isWeb: () => mockIsWeb() }));

import { renderHookIn } from '@presentation/base/test-support/render-hook';
import { usePhotoArrowKeys } from '@presentation/app/recipes/[recipeId]/hooks/photos/use-photo-arrow-keys';

type KeyListener = (event: { key: string; preventDefault: () => void }) => void;

const installDocument = () => {
  const listeners = new Set<KeyListener>();
  (globalThis as { document?: unknown }).document = {
    addEventListener: (_type: string, listener: KeyListener) => listeners.add(listener),
    removeEventListener: (_type: string, listener: KeyListener) => listeners.delete(listener),
  };
  const press = (key: string): boolean => {
    const event = { key, isPrevented: false, preventDefault() { this.isPrevented = true; } };
    listeners.forEach((listener) => listener(event));
    return event.isPrevented;
  };
  return { listeners, press };
};

const mounted: { unmount: () => void }[] = [];
const mount = (isEnabled: boolean, onStep: (delta: number) => void) => {
  const hook = renderHookIn(() => usePhotoArrowKeys(isEnabled, onStep));
  mounted.push(hook);
  return hook;
};

describe('usePhotoArrowKeys', () => {
  afterEach(() => {
    mounted.splice(0).forEach((hook) => hook.unmount());
    Reflect.deleteProperty(globalThis, 'document');
    mockIsWeb.mockReset();
  });

  it('steps back on the left arrow and forward on the right, keeping the page from scrolling', () => {
    mockIsWeb.mockReturnValue(true);
    const { press } = installDocument();
    const onStep = jest.fn();
    mount(true, onStep);

    expect(press('ArrowLeft')).toBe(true);
    expect(press('ArrowRight')).toBe(true);

    expect(onStep.mock.calls).toEqual([[-1], [1]]);
  });

  it('leaves every other key to the page', () => {
    mockIsWeb.mockReturnValue(true);
    const { press } = installDocument();
    const onStep = jest.fn();
    mount(true, onStep);

    expect(press('ArrowDown')).toBe(false);
    expect(onStep).not.toHaveBeenCalled();
  });

  it.each([
    ['the gallery is closed', true, false],
    ['the app is native', false, true],
  ])('listens to nothing when %s', (_name, isWeb, isEnabled) => {
    mockIsWeb.mockReturnValue(isWeb);
    const { listeners } = installDocument();
    mount(isEnabled, jest.fn());

    expect(listeners.size).toBe(0);
  });

  it('stops listening once the gallery goes away', () => {
    mockIsWeb.mockReturnValue(true);
    const { listeners } = installDocument();
    const hook = mount(true, jest.fn());
    expect(listeners.size).toBe(1);

    hook.unmount();

    expect(listeners.size).toBe(0);
  });
});
