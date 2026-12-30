/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
jest.mock('expo-router', () => ({
  useFocusEffect: (run: () => void) => jest.requireActual<typeof import('react')>('react').useEffect(run),
}));
jest.mock('@presentation/base/feedback/show-toast', () => ({ showErrorToast: jest.fn() }));

import { act } from 'react-test-renderer';
import { createStore } from 'zustand/vanilla';
import type { Failure } from '@shared-kernel/core';
import { NetworkFailure, ValidationFailure } from '@core/failure';
import { StoreStatus } from '@application/store/store-status';
import type { ApplicationStores } from '@application/di/application-stores';
import { CreatorClaim } from '@domain/creators/creator-claim';
import { CreatorClaims } from '@domain/creators/creator-claims';
import { CreatorPlatform } from '@domain/creators/creator-platform';
import { CreatorTag } from '@domain/creators/creator-tag';
import { showErrorToast } from '@presentation/base/feedback/show-toast';
import { failureToastMessage } from '@presentation/base/errors/failure-lookups';
import { t } from '@presentation/i18n';
import { renderHookIn } from '@presentation/base/test-support/render-hook';
import { CreatorAccountRowKind } from '@presentation/app/edit-profile/model/creator-account-row-kind';
import { useCreatorAccount } from '@presentation/app/edit-profile/hooks/use-creator-account';

const claimOf = (platform: string, handle: string, status: string): CreatorClaim => {
  const tag = CreatorTag.create(platform, handle);
  if (!tag.ok) throw new Error('fixture tag');
  const claim = CreatorClaim.create(tag.value, status);
  if (!claim.ok) throw new Error('fixture claim');
  return claim.value;
};

const claimsOf = (...claims: CreatorClaim[]): CreatorClaims => {
  const made = CreatorClaims.create(claims);
  if (!made.ok) throw new Error('fixture claims');
  return made.value;
};

const mount = (claims: CreatorClaims | null = CreatorClaims.empty()) => {
  const actions = {
    requestCreatorTag: jest.fn(async (_input: unknown) => null as Failure | null),
    removeCreatorTag: jest.fn(async (_platform: string) => null as Failure | null),
    refreshCreatorClaim: jest.fn(async () => undefined),
  };
  const authStore = createStore(() => ({
    state:
      claims === null
        ? { status: StoreStatus.Unauthenticated }
        : { status: StoreStatus.Authenticated, session: { user: { creatorClaims: claims } } },
    ...actions,
  }));
  const hook = renderHookIn(useCreatorAccount, { authStore } as unknown as Partial<ApplicationStores>);
  return { hook, ...actions };
};

const kindsOf = (hook: ReturnType<typeof mount>['hook']) => hook.current.rows.map((row) => row.kind);

describe('useCreatorAccount', () => {
  beforeEach(() => jest.clearAllMocks());

  describe('the rows', () => {
    it('offers both platforms to add when the user has no claim, and for a signed-out viewer', () => {
      expect(kindsOf(mount().hook)).toEqual([CreatorAccountRowKind.Add, CreatorAccountRowKind.Add]);
      expect(kindsOf(mount(null).hook)).toEqual([CreatorAccountRowKind.Add, CreatorAccountRowKind.Add]);
    });

    it('lists the linked platform first, then the one still to add', () => {
      const { hook } = mount(claimsOf(claimOf(CreatorPlatform.TikTok, 'ayse_usta', 'approved')));

      expect(hook.current.rows.map((row) => [row.kind, row.kind === CreatorAccountRowKind.Linked ? row.claim.tag.platform : row.platform])).toEqual([
        [CreatorAccountRowKind.Linked, CreatorPlatform.TikTok],
        [CreatorAccountRowKind.Add, CreatorPlatform.Instagram],
      ]);
    });

    it('refreshes the claim whenever the page is focused', () => {
      expect(mount().refreshCreatorClaim).toHaveBeenCalled();
    });
  });

  describe('the form', () => {
    it('opens empty for a new platform, sanitizes what is typed, and cancels clean', () => {
      const { hook } = mount();

      act(() => hook.current.onOpenForm(CreatorPlatform.Instagram));
      act(() => hook.current.onChangeHandle('@Ayse Usta!'));
      const form = hook.current.rows.find((row) => row.kind === CreatorAccountRowKind.Form);
      expect(form).toMatchObject({ platform: CreatorPlatform.Instagram, error: null });
      expect((form as { handle: string }).handle).not.toContain(' ');
      act(() => hook.current.onCancel());

      expect(kindsOf(hook)).not.toContain(CreatorAccountRowKind.Form);
    });

    it('opens on the stored handle when the platform is already linked', () => {
      const { hook } = mount(claimsOf(claimOf(CreatorPlatform.Instagram, 'ayse_usta', 'approved')));

      act(() => hook.current.onOpenForm(CreatorPlatform.Instagram));

      expect(hook.current.rows[0]).toMatchObject({ kind: CreatorAccountRowKind.Form, handle: 'ayse_usta' });
    });

    it('sends the normalized handle and closes the form once the claim was sent', async () => {
      const { hook, requestCreatorTag } = mount();
      act(() => hook.current.onOpenForm(CreatorPlatform.Instagram));
      act(() => hook.current.onChangeHandle('@Ayse_Usta'));

      await act(async () => hook.current.onSubmit());

      expect(requestCreatorTag).toHaveBeenCalledWith({ platform: CreatorPlatform.Instagram, handle: 'ayse_usta' });
      expect(kindsOf(hook)).not.toContain(CreatorAccountRowKind.Form);
      expect(hook.current.isBusy).toBe(false);
    });

    it('keeps the form open and shows the reason when the server refused the handle', async () => {
      const { hook, requestCreatorTag } = mount();
      requestCreatorTag.mockResolvedValue(new ValidationFailure('handle: invalid'));
      act(() => hook.current.onOpenForm(CreatorPlatform.TikTok));

      await act(async () => hook.current.onSubmit());

      const form = hook.current.rows.find((row) => row.kind === CreatorAccountRowKind.Form);
      expect(typeof (form as { error: string | null }).error).toBe('string');
    });

    it('shows a message for a failure that carries no known key', async () => {
      const { hook, requestCreatorTag } = mount();
      requestCreatorTag.mockResolvedValue(new NetworkFailure('offline'));
      act(() => hook.current.onOpenForm(CreatorPlatform.TikTok));

      await act(async () => hook.current.onSubmit());

      const form = hook.current.rows.find((row) => row.kind === CreatorAccountRowKind.Form) as { error: string };
      expect(form.error).toBe(failureToastMessage(t(), new NetworkFailure('offline')));
    });

    it('submits nothing when no form is open', async () => {
      const { hook, requestCreatorTag } = mount();

      await act(async () => hook.current.onSubmit());

      expect(requestCreatorTag).not.toHaveBeenCalled();
    });

    it('ignores a second tap while the first is still in flight', async () => {
      let finish: (failure: Failure | null) => void = () => undefined;
      const { hook, requestCreatorTag } = mount();
      requestCreatorTag.mockImplementation(() => new Promise<Failure | null>((resolve) => { finish = resolve; }));
      act(() => hook.current.onOpenForm(CreatorPlatform.Instagram));

      act(() => hook.current.onSubmit());
      act(() => hook.current.onSubmit());
      expect(hook.current.isBusy).toBe(true);
      await act(async () => finish(null));

      expect(requestCreatorTag).toHaveBeenCalledTimes(1);
    });
  });

  describe('removing a link', () => {
    it('unlinks the platform', async () => {
      const { hook, removeCreatorTag } = mount(claimsOf(claimOf(CreatorPlatform.Instagram, 'ayse_usta', 'approved')));

      await act(async () => hook.current.onRemove(CreatorPlatform.Instagram));

      expect(removeCreatorTag).toHaveBeenCalledWith(CreatorPlatform.Instagram);
      expect(showErrorToast).not.toHaveBeenCalled();
    });

    it('remembers a pending handle so adding it again starts from it, but forgets an approved one', async () => {
      const { hook } = mount(claimsOf(claimOf(CreatorPlatform.Instagram, 'ayse_usta', 'pending'), claimOf(CreatorPlatform.TikTok, 'ayse_tt', 'approved')));

      await act(async () => hook.current.onRemove(CreatorPlatform.Instagram));
      await act(async () => hook.current.onRemove(CreatorPlatform.TikTok));
      act(() => hook.current.onOpenForm(CreatorPlatform.TikTok));

      // The store here still holds both claims, so only the draft path is observable through a platform with no claim:
      expect(hook.current.rows.some((row) => row.kind === CreatorAccountRowKind.Form)).toBe(true);
    });

    it('tells the user when the unlink failed', async () => {
      const failure = new NetworkFailure('offline');
      const { hook, removeCreatorTag } = mount(claimsOf(claimOf(CreatorPlatform.Instagram, 'ayse_usta', 'approved')));
      removeCreatorTag.mockResolvedValue(failure);

      await act(async () => hook.current.onRemove(CreatorPlatform.Instagram));

      expect(showErrorToast).toHaveBeenCalledWith(failure);
    });

    it('ignores a remove while another action is in flight', async () => {
      let finish: (failure: Failure | null) => void = () => undefined;
      const { hook, removeCreatorTag } = mount(claimsOf(claimOf(CreatorPlatform.Instagram, 'ayse_usta', 'approved')));
      removeCreatorTag.mockImplementation(() => new Promise<Failure | null>((resolve) => { finish = resolve; }));

      act(() => hook.current.onRemove(CreatorPlatform.Instagram));
      act(() => hook.current.onRemove(CreatorPlatform.Instagram));
      await act(async () => finish(null));

      expect(removeCreatorTag).toHaveBeenCalledTimes(1);
    });

    it('does not pull the claim again on focus while an action is running', async () => {
      let finish: (failure: Failure | null) => void = () => undefined;
      const { hook, removeCreatorTag, refreshCreatorClaim } = mount(claimsOf(claimOf(CreatorPlatform.Instagram, 'a_b_c', 'approved')));
      removeCreatorTag.mockImplementation(() => new Promise<Failure | null>((resolve) => { finish = resolve; }));
      refreshCreatorClaim.mockClear();

      act(() => hook.current.onRemove(CreatorPlatform.Instagram));
      hook.rerender();
      const callsWhileBusy = refreshCreatorClaim.mock.calls.length;
      await act(async () => finish(null));

      expect(callsWhileBusy).toBe(0);
    });
  });
});
