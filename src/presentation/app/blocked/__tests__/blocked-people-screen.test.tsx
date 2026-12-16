/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
jest.mock('expo-router', () => ({
  useRouter: () => ({ push: jest.fn(), back: jest.fn(), replace: jest.fn(), canGoBack: () => true }),
  usePathname: () => '/blocked',
  useFocusEffect: (callback: () => void) => {
    jest.requireActual<typeof import('react')>('react').useEffect(callback, [callback]);
  },
}));
const mockErrorToast = jest.fn();
jest.mock('@presentation/base/feedback/show-toast', () => ({ showSuccessToast: jest.fn(), showErrorToast: (failure: unknown) => mockErrorToast(failure) }));

import { act, type ReactTestInstance } from 'react-test-renderer';
import { NetworkFailure } from '@core/failure';
import { fail } from '@core/result/result-helpers';
import { blocksStoreOf } from '@application/__fixtures__/blocks-store-of';
import { fakeBlockRepository } from '@application/__fixtures__/fake-block-repository';
import { blockedPersonOf } from '@domain/blocks/__fixtures__/blocked-person-of';
import { BlockedPeopleScreen } from '@presentation/app/blocked';
import { renderComponent, textContent } from '@presentation/base/test-support/render-component';
import { withName } from '@presentation/base/utils/with-name';
import { t } from '@presentation/i18n';

const press = async (root: ReactTestInstance, label: string): Promise<void> => {
  const button = root.findAll((node) => node.props['accessibilityLabel'] === label && typeof node.props['onPress'] === 'function').at(-1);
  if (button === undefined) throw new Error(`no "${label}" button`);
  await act(async () => (button.props['onPress'] as () => void)());
};

const render = async (repo = fakeBlockRepository([blockedPersonOf(), blockedPersonOf({ id: 'u-2', displayName: 'Ada' })])) => {
  const { root } = renderComponent(<BlockedPeopleScreen />, { blocksStore: blocksStoreOf(repo) });
  await act(async () => undefined);
  return { root, repo };
};

describe('BlockedPeopleScreen', () => {
  it('unblocks the person pressed, and only them', async () => {
    const { root, repo } = await render();
    await press(root, withName(t().blocks.unblockName, 'Ada'));
    expect(repo.unblock).toHaveBeenCalledWith('u-2');
    expect(textContent(root)).toContain('Marco R.');
    expect(textContent(root)).not.toContain('Ada');
  });

  it('keeps the person listed when unblocking fails', async () => {
    const { root, repo } = await render();
    const offline = new NetworkFailure('offline');
    repo.unblock.mockResolvedValueOnce(fail(offline));
    await press(root, withName(t().blocks.unblockName, 'Ada'));
    expect(mockErrorToast).toHaveBeenCalledWith(offline);
    expect(textContent(root)).toContain('Ada');
  });

  it('says so when nobody is blocked', async () => {
    const { root } = await render(fakeBlockRepository());
    expect(textContent(root)).toContain(t().blocks.empty);
  });

  it('offers a retry when the list did not load', async () => {
    const repo = fakeBlockRepository();
    repo.list.mockResolvedValueOnce(fail(new NetworkFailure('offline')));
    const { root } = await render(repo);
    expect(textContent(root)).toContain(t().errors.retry);
  });
});
