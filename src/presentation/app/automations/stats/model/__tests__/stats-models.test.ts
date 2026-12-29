import { StatsMetrics } from '@presentation/app/automations/stats/model/stats-metrics';
import { chartGeometry } from '@presentation/app/automations/stats/model/chart-geometry';
import { formatStatsDay } from '@presentation/app/automations/stats/model/format-stats-day';
import { niceCeiling } from '@presentation/app/automations/stats/model/nice-ceiling';

const day = (date: string, sent: number, opened = 0, saved = 0) => ({ day: date, sent, opened, saved }) as never;

describe('niceCeiling', () => {
  it.each([[0, 1], [1, 1], [0.4, 1], [2, 2], [3, 5], [5, 5], [6, 10], [10, 10], [11, 20], [37, 50], [51, 100], [999, 1000]])('rounds %s up to %s', (max, ceiling) => {
    expect(niceCeiling(max)).toBe(ceiling);
  });
});

describe('formatStatsDay', () => {
  it('writes the day and short month in the reader\'s language, without drifting a day with the time zone', () => {
    expect(formatStatsDay('2026-12-01', 'en')).toBe('Dec 1');
    expect(formatStatsDay('2026-12-01', 'tr')).toBe('1 Ara');
  });
});

describe('chartGeometry', () => {
  const width = StatsMetrics.axisWidth + 100;

  it('scales the axis to a round ceiling over the larger of sent and opened', () => {
    const geometry = chartGeometry([day('2026-12-01', 3, 7), day('2026-12-02', 4, 1)], width, 200);
    expect(geometry.max).toBe(10);
    expect(geometry.grid.map((g) => g.value)).toEqual([0, 5, 10]);
  });

  it('puts the top of the axis above the bottom, with the zero line lowest', () => {
    const geometry = chartGeometry([day('2026-12-01', 3)], width, 200);
    const [zero, , top] = geometry.grid;
    expect((zero?.y ?? 0)).toBeGreaterThan(top?.y ?? 0);
  });

  it('gives each day a bar and a slot, centred in it, capped in width', () => {
    const geometry = chartGeometry([day('2026-12-01', 3), day('2026-12-02', 5)], width, 200);
    expect(geometry.bars).toHaveLength(2);
    expect(geometry.slot).toBe(50);
    expect(geometry.bars[0]?.width).toBeLessThanOrEqual(StatsMetrics.barMaxWidth);
    expect(geometry.centreOf(0)).toBe(geometry.left + 25);
  });

  it('draws the opened and saved lines through every day', () => {
    const geometry = chartGeometry([day('2026-12-01', 3, 2, 1), day('2026-12-02', 5, 4, 2)], width, 200);
    expect(geometry.opened.startsWith('M')).toBe(true);
    expect(geometry.opened.split('L')).toHaveLength(2);
    expect(geometry.saved.split(' ')).toHaveLength(4);
  });

  it('maps an x position back to the day under it, clamped to the first and last day', () => {
    const geometry = chartGeometry([day('2026-12-01', 3), day('2026-12-02', 5)], width, 200);
    expect(geometry.indexAt(geometry.left + 10)).toBe(0);
    expect(geometry.indexAt(geometry.left + 60)).toBe(1);
    expect(geometry.indexAt(-50)).toBe(0);
    expect(geometry.indexAt(10_000)).toBe(1);
  });

  it('draws an empty chart for no days without dividing by zero', () => {
    const geometry = chartGeometry([], width, 200);
    expect(geometry.bars).toEqual([]);
    expect(geometry.max).toBe(1);
    expect(geometry.opened).toBe('');
  });

  it('keeps a bar from going negative when a day has nothing sent', () => {
    const geometry = chartGeometry([day('2026-12-01', 0)], width, 200);
    expect(geometry.bars[0]?.height).toBeGreaterThanOrEqual(0);
  });

  it('has no plot width when the chart is narrower than the axis', () => {
    const geometry = chartGeometry([day('2026-12-01', 1)], 10, 200);
    expect(geometry.slot).toBe(0);
  });
});
