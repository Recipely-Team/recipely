/**
 * Recovery from the last-resort screen: "Try again" re-renders the children (a transient failure
 * puts the user back where they were, a persistent one shows the screen again), and on the web a
 * missing page file reloads the tab instead of reporting a crash.
 */
/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
jest.mock('@expo/vector-icons/Ionicons', () => () => null);
jest.mock('@presentation/base/widgets/feedback/reload-for-missing-page', () => ({ reloadForMissingPage: jest.fn(() => false) }));

import { Text } from 'react-native';
import { reloadForMissingPage } from '@presentation/base/widgets/feedback/reload-for-missing-page';
import { AppErrorBoundary } from '@presentation/base/widgets/feedback/app-error-boundary';
import { pressByText, renderComponent, textContent } from '@presentation/base/test-support/render-component';
import { t } from '@presentation/i18n';

const reload = jest.mocked(reloadForMissingPage);

const MISSING_PAGE = 'Loading module /_expo/static/js/web/index-old.js failed.';

/** Throws while `shouldThrow.value` is set, so a test can let the second attempt succeed. */
const flaky = (shouldThrow: { value: boolean }, message = 'half-loaded response') => {
  const Child = (): React.JSX.Element => {
    if (shouldThrow.value) throw new Error(message);
    return <Text>recovered</Text>;
  };
  return Child;
};

describe('AppErrorBoundary recovery', () => {
  beforeEach(() => {
    jest.spyOn(console, 'error').mockImplementation(() => undefined);
    reload.mockReset();
    reload.mockReturnValue(false);
  });
  afterEach(() => jest.restoreAllMocks());

  it('puts the children back when Try again finds the cause gone', () => {
    const shouldThrow = { value: true };
    const Child = flaky(shouldThrow);
    const { root } = renderComponent(
      <AppErrorBoundary onError={jest.fn()}>
        <Child />
      </AppErrorBoundary>,
    );
    expect(textContent(root)).toContain(t().errors.unknown.title);

    shouldThrow.value = false;
    pressByText(root, t().common.retry);

    expect(textContent(root)).toContain('recovered');
  });

  it('shows the error screen again, without looping, when the cause is still there', () => {
    const onError = jest.fn();
    const Child = flaky({ value: true });
    const { root } = renderComponent(
      <AppErrorBoundary onError={onError}>
        <Child />
      </AppErrorBoundary>,
    );

    pressByText(root, t().common.retry);

    expect(textContent(root)).toContain(t().errors.unknown.title);
    expect(onError).toHaveBeenCalledTimes(2);
  });

  it('reloads for a missing page file instead of reporting it as a crash', () => {
    reload.mockReturnValue(true);
    const onError = jest.fn();
    const Child = flaky({ value: true }, MISSING_PAGE);

    renderComponent(
      <AppErrorBoundary onError={onError}>
        <Child />
      </AppErrorBoundary>,
    );

    expect(reload).toHaveBeenCalledWith(expect.objectContaining({ message: MISSING_PAGE }), false);
    expect(onError).not.toHaveBeenCalled();
  });

  it('reloads when the reader asks to try again and the page file is missing, keeping the error on screen', () => {
    const Child = flaky({ value: true }, MISSING_PAGE);
    const { root } = renderComponent(
      <AppErrorBoundary onError={jest.fn()}>
        <Child />
      </AppErrorBoundary>,
    );
    reload.mockReturnValue(true);

    pressByText(root, t().common.retry);

    expect(reload).toHaveBeenLastCalledWith(expect.objectContaining({ message: MISSING_PAGE }), true);
    expect(textContent(root)).toContain(t().errors.network.title);
  });
});
