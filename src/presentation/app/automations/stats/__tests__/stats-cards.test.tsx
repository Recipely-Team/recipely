/** The creator-stats cards: the follower sparkline and its caption, the daily chart's scrubbing, and the quiet-range card. */
import { act, type ReactTestInstance } from 'react-test-renderer';
import { Circle, Line } from 'react-native-svg';
import { CharConstants } from '@core/constants';
import { StatsRange } from '@domain/instagram/stats/stats-range';
import type { CreatorStats } from '@domain/instagram/stats/creator-stats';
import { statsOf } from '@application/instagram/__fixtures__/instagram-fixtures';
import { callProp } from '@presentation/base/test-support/node-props';
import { pressByText, renderComponent, resolvePressStyles, textContent } from '@presentation/base/test-support/render-component';
import { DailyChart } from '@presentation/app/automations/stats/body/daily-chart';
import { FollowersCard } from '@presentation/app/automations/stats/body/followers-card';
import { FunnelStrip } from '@presentation/app/automations/stats/body/funnel-strip';
import { PostsSection } from '@presentation/app/automations/stats/body/posts-section';
import { StatsContent } from '@presentation/app/automations/stats/body/stats-content';
import { StatsEmpty } from '@presentation/app/automations/stats/body/stats-empty';
import { DeltaChip } from '@presentation/app/automations/stats/items/delta-chip';
import { PostRow } from '@presentation/app/automations/stats/items/post-row';
import { NoSendsCard } from '@presentation/app/automations/stats/body/no-sends-card';
import { t } from '@presentation/i18n';

const measure = (root: ReactTestInstance, width: number): void => {
  const node = root.findAll((candidate) => typeof candidate.props['onLayout'] === 'function')[0];
  if (node === undefined) throw new Error('nothing measures itself');
  act(() => void callProp(node, 'onLayout', { nativeEvent: { layout: { width } } }));
};

const days = (count: number) =>
  Array.from({ length: count }, (_, index) => ({ day: `2026-10-${String(index + 1).padStart(2, '0')}`, matched: index, sent: index + 2, opened: index, saved: index % 2 }));

describe('FollowersCard', () => {
  const followers = (overrides: Partial<CreatorStats['followers']> = {}, rest: Partial<CreatorStats> = {}) =>
    statsOf({ followers: { ...statsOf().followers, ...overrides }, ...rest });

  it('shows the latest count and a positive change with a plus sign', () => {
    const { root } = renderComponent(<FollowersCard stats={followers()} wide={false} />);

    const texts = textContent(root);
    expect(texts).toContain('1,240');
    expect(texts).toContain('+40');
  });

  it('shows a loss with a minus sign and no plus', () => {
    const { root } = renderComponent(<FollowersCard stats={followers({ change: -15 })} wide={false} />);

    expect(textContent(root)).toContain(`${CharConstants.minus}15`);
  });

  it('shows a flat range as a bare zero', () => {
    const { root } = renderComponent(<FollowersCard stats={followers({ change: 0 })} wide={false} />);

    expect(textContent(root)).toContain('0');
  });

  it('shows an em dash and no change before any follower count is known', () => {
    const { root } = renderComponent(<FollowersCard stats={followers({ current: null, change: null, points: [] })} wide={false} />);

    expect(textContent(root)).toContain('—');
    expect(textContent(root).some((text) => text.startsWith('+') || text.startsWith('-'))).toBe(false);
  });

  it('says tracking began mid-range and omits the "last days" caption', () => {
    const stats = followers({ trackingSince: '2026-09-20' });
    const { root } = renderComponent(<FollowersCard stats={stats} wide={false} />);

    const texts = textContent(root);
    expect(texts.some((text) => text.includes(t().creatorStats.trackingSince.split('{date}')[0] ?? ''))).toBe(true);
    expect(texts.some((text) => text.startsWith('·'))).toBe(false);
  });

  it('names the range in the caption when tracking began before it', () => {
    const { root } = renderComponent(<FollowersCard stats={followers({ trackingSince: '2026-01-01' })} wide={false} />);

    expect(textContent(root)).toContain(`· ${t().creatorStats.lastDays.replace('{n}', '30')}`);
  });

  it('draws nothing until the card has been measured, then the line with its end dot', () => {
    const { root } = renderComponent(<FollowersCard stats={followers({ trackingSince: '2026-01-01' })} wide />);
    expect(root.findAllByType(Circle)).toHaveLength(0);

    measure(root, 300);

    expect(root.findAllByType(Circle)).toHaveLength(1);
    expect(root.findAllByType(Line)).toHaveLength(0);
  });

  it('draws a dashed run and a start dot when tracking began inside the range', () => {
    const { root } = renderComponent(<FollowersCard stats={followers({ trackingSince: '2026-09-20' })} wide={false} />);

    measure(root, 300);

    expect(root.findAllByType(Circle)).toHaveLength(2);
    expect(root.findAllByType(Line)).toHaveLength(1);
  });

  it('draws a flat line through the middle when every snapshot is the same', () => {
    const flat = followers({ points: [{ day: '2026-09-11', followers: 500 }, { day: '2026-10-10', followers: 500 }] });
    const { root } = renderComponent(<FollowersCard stats={flat} wide={false} />);

    measure(root, 300);

    expect(root.findAllByType(Circle).length).toBeGreaterThan(0);
  });

  it('draws no line when there are no snapshots', () => {
    const { root } = renderComponent(<FollowersCard stats={followers({ points: [] })} wide={false} />);

    measure(root, 300);

    expect(root.findAllByType(Circle)).toHaveLength(0);
  });
});

describe('DailyChart', () => {
  const scrubAt = (root: ReactTestInstance, x: number): void => {
    const surface = root.findAll((node) => typeof node.props['onResponderGrant'] === 'function')[0];
    if (surface === undefined) throw new Error('chart cannot be scrubbed');
    act(() => void callProp(surface, 'onResponderGrant', { nativeEvent: { locationX: x } }));
  };

  it('shows nothing but its title and legend until measured', () => {
    const { root } = renderComponent(<DailyChart days={days(7)} wide={false} />);

    expect(textContent(root)).toContain(t().creatorStats.chart);
    expect(root.findAllByType(Line)).toHaveLength(0);
  });

  it('draws the grid once measured', () => {
    const { root } = renderComponent(<DailyChart days={days(7)} wide />);

    measure(root, 320);

    expect(root.findAllByType(Line).length).toBeGreaterThan(0);
  });

  it('shows the numbers of the scrubbed day and hides them on release', () => {
    const { root } = renderComponent(<DailyChart days={days(7)} wide={false} />);
    measure(root, 320);

    scrubAt(root, 300);
    const shown = textContent(root).find((text) => text.includes(t().creatorStats.legendSent) && text.includes('·'));
    expect(shown).toContain(`${t().creatorStats.legendSent} 8`);

    const surface = root.findAll((node) => typeof node.props['onResponderRelease'] === 'function')[0];
    if (surface === undefined) throw new Error('no release');
    act(() => void callProp(surface, 'onResponderRelease'));
    expect(textContent(root).some((text) => text.includes(t().creatorStats.legendOpened) && text.includes('·'))).toBe(false);
  });

  it('follows a pointer hover and stops when it leaves', () => {
    const { root } = renderComponent(<DailyChart days={days(7)} wide={false} />);
    measure(root, 320);
    const surface = root.findAll((node) => typeof node.props['onPointerMove'] === 'function')[0];
    if (surface === undefined) throw new Error('no pointer');

    act(() => void callProp(surface, 'onPointerMove', { nativeEvent: { offsetX: 20 } }));
    expect(textContent(root).some((text) => text.includes(t().creatorStats.legendSent) && text.includes('·'))).toBe(true);

    act(() => void callProp(surface, 'onPointerLeave'));
    expect(textContent(root).some((text) => text.includes(t().creatorStats.legendSent) && text.includes('·'))).toBe(false);
  });

  it('drops the scrub when the system takes the gesture away', () => {
    const { root } = renderComponent(<DailyChart days={days(7)} wide={false} />);
    measure(root, 320);
    scrubAt(root, 100);

    const surface = root.findAll((node) => typeof node.props['onResponderTerminate'] === 'function')[0];
    if (surface === undefined) throw new Error('no terminate');
    act(() => void callProp(surface, 'onResponderTerminate'));

    expect(textContent(root).some((text) => text.includes(t().creatorStats.legendOpened) && text.includes('·'))).toBe(false);
  });

  it('lets the page take the gesture back so vertical scrolling still works', () => {
    const { root } = renderComponent(<DailyChart days={days(7)} wide={false} />);

    const surface = root.findAll((node) => typeof node.props['onResponderTerminationRequest'] === 'function')[0];
    if (surface === undefined) throw new Error('no termination request');

    expect(callProp(surface, 'onResponderTerminationRequest')).toBe(true);
  });

  it('draws no axis labels for a range with no days', () => {
    const { root } = renderComponent(<DailyChart days={[]} wide={false} />);

    measure(root, 320);

    expect(textContent(root).some((text) => text.includes('NaN'))).toBe(false);
  });

  it('draws a single day without dividing by zero', () => {
    const { root } = renderComponent(<DailyChart days={days(1)} wide={false} />);

    measure(root, 320);
    scrubAt(root, 160);

    expect(textContent(root).some((text) => text.includes('NaN'))).toBe(false);
  });
});

describe('NoSendsCard', () => {
  it('names the quiet range and offers the next longer one', () => {
    const onRange = jest.fn();
    const { root } = renderComponent(<NoSendsCard days={StatsRange.Week} nextRange={StatsRange.Month} onRange={onRange} onViewAutomations={jest.fn()} />);

    expect(textContent(root)).toContain(t().creatorStats.noSendsTitle.replace('{n}', '7'));
    pressByText(root, t().creatorStats.showDays.replace('{n}', '30'));
    expect(onRange).toHaveBeenCalledWith(StatsRange.Month);
  });

  it('offers no longer range on the longest, only the automations', () => {
    const onViewAutomations = jest.fn();
    const { root } = renderComponent(<NoSendsCard days={StatsRange.Quarter} nextRange={null} onRange={jest.fn()} onViewAutomations={onViewAutomations} />);

    expect(textContent(root).some((text) => text.includes(t().creatorStats.showDays.split('{n}')[0] ?? 'zzz') && text !== t().creatorStats.noSendsTitle)).toBe(false);
    pressByText(root, t().creatorStats.viewAutomations);
    expect(onViewAutomations).toHaveBeenCalledTimes(1);
  });
});

const postOf = (index: number, overrides: Partial<CreatorStats['posts'][number]> = {}): CreatorStats['posts'][number] => ({
  ruleId: `rule-${index}`,
  mediaId: `m${index}`,
  thumbnailUrl: null,
  keywords: ['tarif'],
  enabled: true,
  matched: 10,
  sent: 8,
  opened: 4,
  saved: 2,
  ...overrides,
});

describe('PostsSection', () => {
  const posts = Array.from({ length: 7 }, (_, index) => postOf(index));

  it('shows five posts first and the rest after "show more", then the button goes away', () => {
    const { root } = renderComponent(<PostsSection posts={posts} wide={false} onOpen={jest.fn()} />);
    const rows = (): number => root.findAll((node) => node.props['accessibilityRole'] === 'button' && node.props['accessibilityLabel'] !== undefined && node.props['accessibilityLabel'] !== t().creatorStats.showMore).length;
    const before = rows();

    pressByText(root, t().creatorStats.showMore);

    expect(rows()).toBeGreaterThan(before);
    expect(textContent(root)).not.toContain(t().creatorStats.showMore);
  });

  it('offers no "show more" when everything fits on the first page', () => {
    const { root } = renderComponent(<PostsSection posts={posts.slice(0, 5)} wide={false} onOpen={jest.fn()} />);

    expect(textContent(root)).not.toContain(t().creatorStats.showMore);
  });

  it('adds a header row of column names when wide, and none on a phone', () => {
    const wide = renderComponent(<PostsSection posts={posts.slice(0, 1)} wide onOpen={jest.fn()} />);
    expect(textContent(wide.root)).toContain(t().creatorStats.colPost.toUpperCase());
    expect(textContent(wide.root)).toContain(t().creatorStats.colRate.toUpperCase());

    const narrow = renderComponent(<PostsSection posts={posts.slice(0, 1)} wide={false} onOpen={jest.fn()} />);
    expect(textContent(narrow.root)).not.toContain(t().creatorStats.colPost.toUpperCase());
  });

  it('opens the rule of the tapped post', () => {
    const onOpen = jest.fn();
    const { root } = renderComponent(<PostsSection posts={[postOf(3)]} wide={false} onOpen={onOpen} />);

    const row = root.findAll((node) => node.props['accessibilityRole'] === 'button' && typeof node.props['onPress'] === 'function')[0];
    if (row === undefined) throw new Error('no post row');
    act(() => void callProp(row, 'onPress'));

    expect(onOpen).toHaveBeenCalledWith('rule-3');
  });
});

describe('FunnelStrip', () => {
  it('shows the four steps with each one’s share of the step before it', () => {
    const { root } = renderComponent(<FunnelStrip stats={statsOf()} inRow wide={false} />);

    const texts = textContent(root);
    expect(texts).toEqual(expect.arrayContaining(['40', '36', '18', '6']));
    expect(texts).toContain(t().creatorStats.rateOfMatched.replace('{x}', '90'));
    expect(texts).toContain(t().creatorStats.rateOfSent.replace('{x}', '50'));
    expect(texts).toContain(t().creatorStats.rateOfOpened.replace('{x}', '33'));
  });

  it('counts only posts that sent something in the first caption', () => {
    const stats = statsOf({ posts: [postOf(1), postOf(2, { sent: 0 })] });
    const { root } = renderComponent(<FunnelStrip stats={stats} inRow={false} wide />);

    expect(textContent(root)).toContain(t().creatorStats.onPosts.replace('{n}', '1'));
  });

  it('names the comparison range under the strip', () => {
    const { root } = renderComponent(<FunnelStrip stats={statsOf()} inRow={false} wide={false} />);

    expect(textContent(root)).toContain(t().creatorStats.vsPrev.replace('{n}', '30'));
  });
});

describe('StatsContent', () => {
  it('stacks the chart over the followers on a narrow panel', () => {
    const { root } = renderComponent(<StatsContent stats={statsOf()} contentWidth={400} onOpenPost={jest.fn()} />);

    expect(textContent(root)).toEqual(expect.arrayContaining([t().creatorStats.chart, t().creatorStats.followers, t().creatorStats.byPost]));
  });

  it('puts the chart beside the followers on a wide panel and shows the table header', () => {
    const { root } = renderComponent(<StatsContent stats={statsOf()} contentWidth={900} onOpenPost={jest.fn()} />);

    expect(textContent(root)).toContain(t().creatorStats.colPost.toUpperCase());
  });
});

describe('StatsEmpty', () => {
  it('explains the page and offers to create the first automation', () => {
    const onCreate = jest.fn();
    const { root } = renderComponent(<StatsEmpty onCreate={onCreate} />);

    expect(textContent(root)).toContain(t().creatorStats.emptyTitle);
    pressByText(root, t().creatorStats.emptyCta);
    expect(onCreate).toHaveBeenCalledTimes(1);
  });
});

describe('DeltaChip', () => {
  const chipLabel = (current: number, previous: number): string | undefined => {
    const { root } = renderComponent(<DeltaChip current={current} previous={previous} days={30} />);
    return root.findAll((node) => node.props['accessible'] === true && typeof node.props['accessibilityLabel'] === 'string')[0]?.props['accessibilityLabel'] as string | undefined;
  };

  it('reads a rise as up with its percentage', () => {
    expect(chipLabel(15, 10)).toBe(`${t().creatorStats.deltaUp.replace('{x}', '50')} · ${t().creatorStats.vsPrev.replace('{n}', '30')}`);
  });

  it('reads a fall as down with its percentage', () => {
    expect(chipLabel(5, 10)).toBe(`${t().creatorStats.deltaDown.replace('{x}', '50')} · ${t().creatorStats.vsPrev.replace('{n}', '30')}`);
  });

  it('reads no change as neutral, without an arrow', () => {
    const { root } = renderComponent(<DeltaChip current={10} previous={10} days={30} />);

    expect(chipLabel(10, 10)).toContain(t().creatorStats.deltaNone);
    expect(textContent(root)).toContain('0%');
  });

  it('shows nothing when the previous period had nothing to compare with', () => {
    const { root } = renderComponent(<DeltaChip current={10} previous={0} days={30} />);

    expect(root.findAll((node) => node.props['accessible'] === true)).toHaveLength(0);
  });
});

describe('PostRow', () => {
  it('shows an em dash instead of an open rate for a post that sent nothing', () => {
    const { root } = renderComponent(<PostRow post={postOf(1, { sent: 0, opened: 0 })} wide={false} onPress={jest.fn()} />);

    const label = root.findAll((node) => node.props['accessibilityRole'] === 'button')[0]?.props['accessibilityLabel'] as string;
    expect(label).toContain(`${t().creatorStats.colRate} ${CharConstants.emDash}`);
  });

  it('shows the open rate of the DMs it sent, in the wide table as well', () => {
    const { root } = renderComponent(<PostRow post={postOf(1, { sent: 8, opened: 4 })} wide onPress={jest.fn()} />);

    expect(textContent(root)).toContain('50%');
  });

  it('dims while pressed', () => {
    const { root } = renderComponent(<PostRow post={postOf(1)} wide={false} onPress={jest.fn()} />);
    const opacityOf = (pressed: boolean): unknown =>
      resolvePressStyles(root, { pressed }).flat(3).find((entry) => typeof entry === 'object' && entry !== null && 'opacity' in entry);

    expect(opacityOf(true)).not.toEqual(opacityOf(false));
  });
});
