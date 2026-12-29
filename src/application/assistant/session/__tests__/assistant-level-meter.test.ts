import { AssistantLevelMeter } from '@application/assistant/session/assistant-level-meter';

const loud = new Float32Array([0.3, -0.3, 0.3, -0.3]);

describe('AssistantLevelMeter', () => {
  beforeEach(() => jest.useFakeTimers({ now: 1_000_000 }));
  afterEach(() => jest.useRealTimers());

  it('publishes the first audible frame, scaled up for a bar', () => {
    const level = new AssistantLevelMeter().measure(loud);

    expect(level).toBeCloseTo(1, 5);
  });

  it('caps a shout at full scale instead of beyond it', () => {
    expect(new AssistantLevelMeter().measure(new Float32Array([0.9, -0.9]))).toBe(1);
  });

  it('reads an empty frame as silence, which is not worth publishing at the start', () => {
    expect(new AssistantLevelMeter().measure(new Float32Array([]))).toBeNull();
  });

  it('holds back frames that arrive faster than the bar can follow', () => {
    const meter = new AssistantLevelMeter();
    meter.measure(loud);
    jest.advanceTimersByTime(20);

    expect(meter.measure(new Float32Array([0.05, -0.05]))).toBeNull();
  });

  it('holds back a change too small to move the bar, even after the interval', () => {
    const meter = new AssistantLevelMeter();
    meter.measure(new Float32Array([0.1, -0.1]));
    jest.advanceTimersByTime(200);

    expect(meter.measure(new Float32Array([0.101, -0.101]))).toBeNull();
  });

  it('publishes a real change once the interval has passed', () => {
    const meter = new AssistantLevelMeter();
    meter.measure(loud);
    jest.advanceTimersByTime(200);

    expect(meter.measure(new Float32Array([0.05, -0.05]))).toBeCloseTo(0.2, 5);
  });

  it('publishes the next frame at once after a reset, so a hung-up call does not leave the bar high', () => {
    const meter = new AssistantLevelMeter();
    meter.measure(loud);
    meter.reset();

    expect(meter.measure(loud)).not.toBeNull();
  });
});
