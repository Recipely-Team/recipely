/** One claimed platform: what review said, the one action per status, and the account link of an approved claim. */
/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
jest.mock('@expo/vector-icons/Ionicons', () => () => null);
jest.mock('@expo/vector-icons/MaterialCommunityIcons', () => () => null);

import { Linking } from 'react-native';
import { act } from 'react-test-renderer';
import { CreatorClaim } from '@domain/creators/creator-claim';
import { CreatorStatus } from '@domain/creators/creator-status';
import { CreatorTag } from '@domain/creators/creator-tag';
import { CreatorLinkedRow } from '@presentation/app/edit-profile/body/creator/creator-linked-row';
import { callProp } from '@presentation/base/test-support/node-props';
import { pressByText, renderComponent, textContent } from '@presentation/base/test-support/render-component';
import { t } from '@presentation/i18n';

const claimOf = (status: CreatorStatus) => {
  const tag = CreatorTag.create('instagram', 'aysemutfakta');
  if (!tag.ok) throw new Error('fixture tag invalid');
  const claim = CreatorClaim.create(tag.value, status);
  if (!claim.ok) throw new Error('fixture claim invalid');
  return claim.value;
};

const mount = (status: CreatorStatus, isBusy = false) => {
  const fns = { onRemove: jest.fn(), onTryAgain: jest.fn() };
  return { fns, ...renderComponent(<CreatorLinkedRow claim={claimOf(status)} isBusy={isBusy} {...fns} />) };
};

const link = (root: ReturnType<typeof renderComponent>['root']) => root.find((n) => n.props['accessibilityRole'] === 'link' && typeof n.props['onPress'] === 'function');

describe('CreatorLinkedRow', () => {
  afterEach(() => jest.restoreAllMocks());

  it('says review is still going for a pending claim, and offers no account link yet', () => {
    const { root } = mount(CreatorStatus.Pending);

    expect(textContent(root)).toContain(t().creators.account.pendingBody);
    expect(root.findAll((n) => n.props['accessibilityRole'] === 'link')).toHaveLength(0);
  });

  it('says an approved claim is live and links to the account', () => {
    const open = jest.spyOn(Linking, 'openURL').mockResolvedValue(undefined);
    const { root } = mount(CreatorStatus.Approved);

    expect(textContent(root)).toContain(t().creators.account.approvedBody);
    act(() => void callProp(link(root), 'onPress'));

    expect(open).toHaveBeenCalledWith(expect.stringContaining('aysemutfakta'));
  });

  it('survives the account link failing to open', async () => {
    jest.spyOn(Linking, 'openURL').mockRejectedValue(new Error('no browser'));
    const { root } = mount(CreatorStatus.Approved);

    await act(async () => void callProp(link(root), 'onPress'));

    expect(textContent(root)).toContain(t().creators.account.approvedBody);
  });

  it('names the handle in the rejection and offers to try again, unless busy', () => {
    const idle = mount(CreatorStatus.Rejected);
    expect(textContent(idle.root).join(' ')).toContain('aysemutfakta');
    pressByText(idle.root, t().creators.account.resubmit);
    expect(idle.fns.onTryAgain).toHaveBeenCalledTimes(1);

    const busy = mount(CreatorStatus.Rejected, true);
    expect(busy.root.find((n) => n.props['disabled'] === true && textContent(n).includes(t().creators.account.resubmit))).toBeDefined();
  });
});
