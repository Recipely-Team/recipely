/** The step's countdown: start, then pause / resume and stop, then "done". The persistent timer behind it is a fake with a settable state. */
import { CookStepTimer } from '@presentation/app/recipes/[recipeId]/cook/items/cook-step-timer';
import { pressByLabel, pressByText, renderComponent, resolvePressStyles, textContent } from '@presentation/base/test-support/render-component';
import { t } from '@presentation/i18n';

const mockStart = jest.fn();
const mockPause = jest.fn();
const mockResume = jest.fn();
const mockStop = jest.fn();
let mockTimer = { isActive: false, isPaused: false, isDone: false, remainingSeconds: 600 };
jest.mock('@presentation/base/hooks/timers/use-recipe-timer', () => ({
  useRecipeTimer: () => ({ ...mockTimer, start: mockStart, pause: mockPause, resume: mockResume, stop: mockStop }),
}));

const mount = (caption?: string) =>
  renderComponent(<CookStepTimer recipeId="pie" recipeName="Pecan Pie" stepIndex={2} minutes={10} {...(caption === undefined ? {} : { caption })} />).root;

beforeEach(() => {
  jest.clearAllMocks();
  mockTimer = { isActive: false, isPaused: false, isDone: false, remainingSeconds: 600 };
});

describe('CookStepTimer', () => {
  it('offers to start a timer for the minutes the step names, dimmed while pressed', () => {
    const root = mount();

    expect(textContent(root)).toContain(t().cookMode.startTimer.replace('{min}', '10'));
    pressByText(root, t().cookMode.startTimer.replace('{min}', '10'));
    expect(mockStart).toHaveBeenCalledTimes(1);
    expect(JSON.stringify(resolvePressStyles(root, { pressed: true }))).not.toBe(JSON.stringify(resolvePressStyles(root, { pressed: false })));
  });

  it('shows the time left with pause and stop, and a caption when the timer is not the step on screen', () => {
    mockTimer = { isActive: true, isPaused: false, isDone: false, remainingSeconds: 125 };
    const root = mount('Step 2 of 8');

    expect(textContent(root)).toEqual(expect.arrayContaining(['02:05', 'STEP 2 OF 8']));
    pressByLabel(root, t().timer.pause);
    pressByLabel(root, t().timer.stop);
    expect(mockPause).toHaveBeenCalledTimes(1);
    expect(mockStop).toHaveBeenCalledTimes(1);
  });

  it('shows no caption by default', () => {
    mockTimer = { isActive: true, isPaused: false, isDone: false, remainingSeconds: 125 };

    expect(textContent(mount())).not.toContain('STEP 2 OF 8');
  });

  it('resumes a paused timer instead of pausing it', () => {
    mockTimer = { isActive: true, isPaused: true, isDone: false, remainingSeconds: 125 };
    const root = mount();

    pressByLabel(root, t().timer.resume);

    expect(mockResume).toHaveBeenCalledTimes(1);
    expect(mockPause).not.toHaveBeenCalled();
  });

  it('says "done" and leaves only stop once the time is up', () => {
    mockTimer = { isActive: true, isPaused: false, isDone: true, remainingSeconds: 0 };
    const root = mount();

    expect(textContent(root)).toContain(t().timer.done);
    expect(root.findAll((n) => n.props['accessibilityLabel'] === t().timer.pause || n.props['accessibilityLabel'] === t().timer.resume)).toHaveLength(0);
    pressByLabel(root, t().timer.stop);
    expect(mockStop).toHaveBeenCalledTimes(1);
  });
});
