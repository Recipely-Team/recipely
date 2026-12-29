/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
jest.mock('expo-audio', () => ({ createAudioPlayer: jest.fn(), setAudioModeAsync: jest.fn(), setIsAudioActiveAsync: jest.fn() }));
jest.mock('@/modules/recipely-assistant-kit', () => ({ __esModule: true, isAvailable: false }));
jest.mock('@/modules/recipely-window-posture', () => ({ __esModule: true, getPosture: jest.fn(), addPostureListener: jest.fn() }));
jest.mock('@live-assistant/audio', () => ({ Microphone: class {}, PcmPlayer: class {} }));

import { Container } from '@core/di/container';
import { TOKENS } from '@application/di/tokens';
import { registerInfrastructure } from '@infrastructure/di/register';

/** Every token the composition root bound, with its built adapter. */
const buildAll = (container: Container): { name: string; instance: unknown }[] =>
  Object.entries(TOKENS)
    .filter(([, token]) => container.has(token))
    .map(([name, token]) => ({ name, instance: container.resolve<unknown>(token) }));

describe('registerInfrastructure', () => {
  it('binds an adapter to every port the application resolves, and each adapter can be built', () => {
    const container = new Container();

    registerInfrastructure(container);

    const built = buildAll(container);
    expect(built.length).toBeGreaterThan(30);
    expect(built.filter(({ instance }) => instance === undefined || instance === null).map(({ name }) => name)).toEqual([]);
  });

  it('binds the same ports whether or not the app passes its session and gate callbacks', () => {
    const bare = new Container();
    const wired = new Container();

    registerInfrastructure(bare);
    registerInfrastructure(wired, { onUnauthorized: jest.fn(), onUpgradeRequired: jest.fn(), onAiLimitReached: jest.fn() });

    expect(buildAll(wired).map(({ name }) => name)).toEqual(buildAll(bare).map(({ name }) => name));
  });

  it('hands out one instance per port: resolving twice is the same object', () => {
    const container = new Container();
    registerInfrastructure(container);

    expect(container.resolve<unknown>(TOKENS.AuthRepository)).toBe(container.resolve<unknown>(TOKENS.AuthRepository));
  });
});
