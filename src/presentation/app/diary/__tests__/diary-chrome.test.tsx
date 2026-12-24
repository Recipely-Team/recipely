/** The diary's chrome: the app bar buttons, the web heading and the Plan / Log switch. */
import { Text } from 'react-native';
import { DiaryAppBar } from '@presentation/app/diary/body/diary-app-bar';
import { DiaryWebTitle } from '@presentation/app/diary/body/diary-web-title';
import { DiaryModeSwitch } from '@presentation/app/diary/items/plan/diary-mode-switch';
import { DiaryMode } from '@presentation/app/diary/model/plan/diary-mode';
import { pressByLabel, pressByText, renderComponent, resolvePressStyles, textContent } from '@presentation/base/test-support/render-component';
import { t } from '@presentation/i18n';

jest.mock('@presentation/base/widgets/navigation/shopping-cart-button', () => ({ ShoppingCartButton: () => null }));
jest.mock('@presentation/base/widgets/navigation/notifications-bell-button', () => ({ NotificationsBellButton: (): null => null }));
jest.mock('expo-router', () => ({ useRouter: () => ({ push: jest.fn(), back: jest.fn(), replace: jest.fn(), canGoBack: () => true }), usePathname: () => '/diary' }));

describe('DiaryAppBar', () => {
  const mount = (showCalendar: boolean) => {
    const fns = { onOpenCalendar: jest.fn(), onOpenGoals: jest.fn() };
    return { ...renderComponent(<DiaryAppBar showCalendar={showCalendar} {...fns} />), fns };
  };

  it('opens the calendar and the daily goals from their buttons', () => {
    const { root, fns } = mount(true);

    pressByLabel(root, t().diary.openCalendar);
    pressByLabel(root, t().diary.dailyGoals);

    expect(fns.onOpenCalendar).toHaveBeenCalledTimes(1);
    expect(fns.onOpenGoals).toHaveBeenCalledTimes(1);
  });

  it('drops the calendar button once the page draws the calendar beside the day', () => {
    const { root } = mount(false);

    expect(root.findAll((node) => node.props['accessibilityLabel'] === t().diary.openCalendar)).toHaveLength(0);
    expect(root.findAll((node) => node.props['accessibilityLabel'] === t().diary.dailyGoals).length).toBeGreaterThan(0);
  });
});

describe('DiaryWebTitle', () => {
  it('shows the title, the switch beside it and a "Daily goals" button that opens the goals', () => {
    const onOpenGoals = jest.fn();
    const { root } = renderComponent(<DiaryWebTitle onOpenGoals={onOpenGoals} modeSwitch={<Text>switch</Text>} />);

    expect(textContent(root)).toEqual(expect.arrayContaining([t().diary.title, 'switch']));
    pressByText(root, t().diary.dailyGoals);
    expect(onOpenGoals).toHaveBeenCalledTimes(1);
  });

  it('draws no switch slot when there is none, and dims the goals button while pressed', () => {
    const { root } = renderComponent(<DiaryWebTitle onOpenGoals={jest.fn()} />);

    expect(textContent(root)).not.toContain('switch');
    expect(JSON.stringify(resolvePressStyles(root, { pressed: true }))).not.toBe(JSON.stringify(resolvePressStyles(root, { pressed: false })));
  });
});

describe('DiaryModeSwitch', () => {
  it.each([
    [DiaryMode.Log, t().mealPlan.modePlan, DiaryMode.Plan],
    [DiaryMode.Plan, t().mealPlan.modeLog, DiaryMode.Log],
  ])('moves from %s to the other mode when its tab is pressed', (mode, label, expected) => {
    const onChange = jest.fn();
    const { root } = renderComponent(<DiaryModeSwitch mode={mode} onChange={onChange} wide={false} />);

    pressByText(root, label);

    expect(onChange).toHaveBeenCalledWith(expected);
  });

  it('is named for screen readers, wide or not', () => {
    for (const wide of [true, false]) {
      const { root } = renderComponent(<DiaryModeSwitch mode={DiaryMode.Log} onChange={jest.fn()} wide={wide} />);

      expect(root.findAll((node) => node.props['accessibilityLabel'] === t().mealPlan.modeA11y)).not.toHaveLength(0);
    }
  });
});
