import { act } from 'react-test-renderer';
import { isLabelDisabled, pressByLabel, pressByText, renderComponent, resolvePressStyles, textContent } from '@presentation/base/test-support/render-component';
import { flatStyle } from '@presentation/base/test-support/flat-style';
import { ReportSheet } from '@presentation/app/recipes/[recipeId]/sheets/report/report-sheet';
import { t } from '@presentation/i18n';

type Reason = 'spam' | 'unsafe';
const OPTIONS = [
  { reason: 'spam' as const, label: 'It is spam' },
  { reason: 'unsafe' as const, label: 'It is unsafe' },
];

const sheet = (over: Partial<React.ComponentProps<typeof ReportSheet<Reason>>> = {}) => {
  const onSend = jest.fn();
  const onBlock = jest.fn();
  const onClose = jest.fn();
  const view = renderComponent(
    <ReportSheet<Reason> visible title="Report photo" options={OPTIONS} personName="Ayşe" isBusy={false} error={undefined} onSend={onSend} onBlock={onBlock} onClose={onClose} {...over} />,
  );
  return { ...view, onSend, onBlock, onClose };
};

const radios = (root: ReturnType<typeof renderComponent>['root']) => root.findAll((n) => n.props['accessibilityRole'] === 'radio' && typeof n.props['onPress'] === 'function', { deep: false });
const checked = (node: ReturnType<typeof radios>[number]): boolean => (node.props['accessibilityState'] as { checked: boolean }).checked;

describe('ReportSheet', () => {
  it('keeps Send off until a reason is picked, then sends exactly that reason', () => {
    const { root, onSend } = sheet();
    expect(isLabelDisabled(root, t().cookedPhotos.sendReport)).toBe(true);

    act(() => (radios(root)[1]?.props['onPress'] as () => void)());

    expect(isLabelDisabled(root, t().cookedPhotos.sendReport)).toBe(false);
    expect(radios(root).map(checked)).toEqual([false, true]);
    pressByLabel(root, t().cookedPhotos.sendReport);
    expect(onSend).toHaveBeenCalledWith('unsafe');
  });

  it('lets the reporter change their mind before sending', () => {
    const { root, onSend } = sheet();

    act(() => (radios(root)[0]?.props['onPress'] as () => void)());
    act(() => (radios(root)[1]?.props['onPress'] as () => void)());
    pressByLabel(root, t().cookedPhotos.sendReport);

    expect(radios(root).map(checked)).toEqual([false, true]);
    expect(onSend).toHaveBeenCalledTimes(1);
    expect(onSend).toHaveBeenCalledWith('unsafe');
  });

  it('shows why a report failed', () => {
    const { root } = sheet({ error: 'Could not send the report' });

    expect(textContent(root)).toContain('Could not send the report');
  });

  it('shows no error banner when nothing failed', () => {
    const { root } = sheet();

    expect(textContent(root)).not.toContain('Could not send the report');
  });

  it('locks the reasons while a report is being sent', () => {
    const { root } = sheet({ isBusy: true });

    expect(radios(root)).toHaveLength(2);
    expect(radios(root).every((radio) => radio.props['disabled'] === true)).toBe(true);
  });

  it('dims the block row while it is pressed', () => {
    const { root } = sheet();
    const opacities = (pressed: boolean) => resolvePressStyles(root, { pressed }).map((style) => flatStyle(style)).filter((style) => style.borderTopColor !== undefined).map((style) => style.opacity);

    expect(opacities(false)[0]).toBe(1);
    expect(opacities(true)[0]).toBeLessThan(1);
  });

  it('asks before blocking, names the person, and goes back to the reasons on cancel', () => {
    const { root, onBlock } = sheet();

    pressByText(root, t().blocks.block.replace('{name}', 'Ayşe'));
    expect(textContent(root)).toContain(t().blocks.question.replace('{name}', 'Ayşe'));
    expect(radios(root)).toHaveLength(0);
    expect(onBlock).not.toHaveBeenCalled();

    pressByLabel(root, t().common.cancel);
    expect(radios(root)).toHaveLength(2);
  });

  it('blocks only once the question is confirmed', () => {
    const { root, onBlock } = sheet();

    pressByText(root, t().blocks.block.replace('{name}', 'Ayşe'));
    pressByLabel(root, t().blocks.confirm);

    expect(onBlock).toHaveBeenCalledTimes(1);
  });
});
