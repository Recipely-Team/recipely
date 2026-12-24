import { container } from '@core/di/container';
import { TOKENS } from '@application/di/tokens';
import type { WindowPostureInterface } from '@domain/display/window-posture-interface';
import { resolveWindowPosture } from '@presentation/bootstrap/resolve-window-posture';

describe('resolveWindowPosture', () => {
  afterEach(() => {
    container.reset();
  });

  it('answers undefined before the composition root registered a source, so the layout sees no fold', () => {
    expect(resolveWindowPosture()).toBeUndefined();
  });

  it('answers the registered source once the app has bootstrapped', () => {
    const source: WindowPostureInterface = { current: () => null, subscribe: () => () => undefined };
    container.register(TOKENS.WindowPosture, () => source);

    expect(resolveWindowPosture()).toBe(source);
  });
});
