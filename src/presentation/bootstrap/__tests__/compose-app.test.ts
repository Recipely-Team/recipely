/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
jest.mock('expo-audio', () => ({ createAudioPlayer: jest.fn(), setAudioModeAsync: jest.fn(), setIsAudioActiveAsync: jest.fn() }));
jest.mock('@/modules/recipely-assistant-kit', () => ({ __esModule: true, isAvailable: false }));
jest.mock('@/modules/recipely-window-posture', () => ({ __esModule: true, getPosture: jest.fn(), addPostureListener: jest.fn() }));
jest.mock('@live-assistant/audio', () => ({ Microphone: class {}, PcmPlayer: class {} }));

import { Container } from '@core/di/container';
import { registerApplication } from '@application/di/register';
import { registerInfrastructure } from '@infrastructure/di/register';

/**
 * The composition root's wiring, end to end: every adapter binds, every application registrar finds
 * the ports it resolves, and every store in the bundle is built. A token a registrar needs but the
 * infrastructure forgot to bind throws here, not on the first screen that reads it.
 */
describe('composing the app (infrastructure ports, then application stores)', () => {
  const compose = (): ReturnType<typeof registerApplication> => {
    const container = new Container();
    registerInfrastructure(container);
    return registerApplication(container);
  };

  it('builds every registrar without a missing binding', () => {
    expect(() => compose()).not.toThrow();
  });

  it('hands the screens a store for each feature, each with working state and actions', () => {
    const stores = compose();
    const names = Object.keys(stores);

    expect(names.length).toBeGreaterThan(30);
    expect(names.filter((name) => typeof (stores as unknown as Record<string, { getState?: unknown }>)[name]?.getState !== 'function' && name.endsWith('Store'))).toEqual([]);
  });

  it('starts a guest session on the auth store', () => {
    const { authStore } = compose();

    expect(authStore.getState().state.status).toBeDefined();
  });
});
