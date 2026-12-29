/** One running timer in the bar: its time, pause / resume, stop, and the tap that returns to its recipe. */
import type { TimerEntry } from '@application/timers/timer-entry';
import { RoutePaths } from '@presentation/base/constants';
import { pressByLabel, renderComponent, textContent } from '@presentation/base/test-support/render-component';
import { TimerChip } from '@presentation/base/widgets/timers/timer-chip';
import { t } from '@presentation/i18n';

const mockPush = jest.fn();
const mockPause = jest.fn();
const mockResume = jest.fn();
const mockStop = jest.fn();
let mockTimer = { remainingSeconds: 125, isPaused: false, isDone: false };

jest.mock('expo-router', () => ({ useRouter: () => ({ push: mockPush }) }));
jest.mock('@presentation/base/hooks/timers/use-recipe-timer', () => ({
  useRecipeTimer: () => ({ ...mockTimer, pause: mockPause, resume: mockResume, stop: mockStop }),
}));

const entry: TimerEntry = {
  id: 'pie:cook',
  recipeId: 'pie',
  recipeName: 'Pecan Pie',
  durationSeconds: 600,
  endTimeMs: 0,
  isPaused: false,
  remainingMsOnPause: 0,
  completionNotifIds: [],
};

beforeEach(() => {
  jest.clearAllMocks();
  mockTimer = { remainingSeconds: 125, isPaused: false, isDone: false };
});

describe('TimerChip', () => {
  it('shows the recipe and the time left, and opens the recipe when tapped', () => {
    const { root } = renderComponent(<TimerChip entry={entry} />);

    expect(textContent(root)).toEqual(expect.arrayContaining(['Pecan Pie', '02:05']));
    pressByLabel(root, 'Pecan Pie — 02:05');
    expect(mockPush).toHaveBeenCalledWith(RoutePaths.recipeDetail('pie'));
  });

  it('pauses a running timer and stops it', () => {
    const { root } = renderComponent(<TimerChip entry={entry} />);

    pressByLabel(root, t().timer.pause);
    pressByLabel(root, t().timer.stop);

    expect(mockPause).toHaveBeenCalledTimes(1);
    expect(mockResume).not.toHaveBeenCalled();
    expect(mockStop).toHaveBeenCalledTimes(1);
  });

  it('marks a paused timer in its label and resumes it instead of pausing', () => {
    mockTimer = { remainingSeconds: 125, isPaused: true, isDone: false };
    const { root } = renderComponent(<TimerChip entry={entry} />);

    expect(textContent(root).join('|')).toContain('⏸');
    pressByLabel(root, t().timer.resume);

    expect(mockResume).toHaveBeenCalledTimes(1);
    expect(mockPause).not.toHaveBeenCalled();
  });

  it('says "done" and offers only stop once the time is up', () => {
    mockTimer = { remainingSeconds: 0, isPaused: false, isDone: true };
    const { root } = renderComponent(<TimerChip entry={entry} />);

    expect(textContent(root)).toContain(`✓ ${t().timer.done}`);
    const labelled = (label: string) => root.findAll((node) => node.props['accessibilityLabel'] === label);
    expect(labelled(t().timer.pause)).toHaveLength(0);
    expect(labelled(t().timer.resume)).toHaveLength(0);
    expect(labelled(t().timer.stop).length).toBeGreaterThan(0);
  });
});
