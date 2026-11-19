import { ChefMotionPace } from '@presentation/base/widgets/chef/model/chef-motion-pace';
import { chefTicker } from '@presentation/base/widgets/chef/render/chef-ticker';

/**
 * Web side of "the assistant makes the app too slow": every animated group of
 * every chef ran its own requestAnimationFrame loop at the screen rate.
 */
describe('chefTicker', () => {
  let frames: ((time: number) => void)[];
  beforeEach(() => {
    frames = [];
    jest.spyOn(globalThis, 'requestAnimationFrame').mockImplementation((cb) => frames.push(cb));
    jest.spyOn(globalThis, 'cancelAnimationFrame').mockImplementation(() => undefined);
  });
  afterEach(() => jest.restoreAllMocks());

  const runFrame = (time: number): void => {
    const pending = frames;
    frames = [];
    pending.forEach((cb) => cb(time));
  };

  it('runs one loop for every listener and stops with the last one', () => {
    const offA = chefTicker.subscribe(() => undefined);
    const offB = chefTicker.subscribe(() => undefined);
    expect(requestAnimationFrame).toHaveBeenCalledTimes(1);
    offA();
    expect(cancelAnimationFrame).not.toHaveBeenCalled();
    offB();
    expect(cancelAnimationFrame).toHaveBeenCalledTimes(1);
  });

  it('notifies listeners at the chef pace, not every screen frame', () => {
    const listener = jest.fn();
    const off = chefTicker.subscribe(listener);
    const screenFrameMs = 1000 / 60;
    for (let i = 0; i <= 60; i += 1) runFrame(10_000 + i * screenFrameMs);
    off();
    expect(listener.mock.calls.length).toBeLessThanOrEqual(Math.ceil(1000 / ChefMotionPace.frameMs) + 1);
    expect(listener.mock.calls.length).toBeGreaterThan(20);
  });
});
