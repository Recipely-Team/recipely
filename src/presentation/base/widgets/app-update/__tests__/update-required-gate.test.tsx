/** The full-screen gate for a build that must update: which words it uses for each reason, and what "try again" does. */
import { act } from 'react-test-renderer';
import { createStore } from 'zustand/vanilla';
import type { AppVersionStore } from '@application/app-version/app-version-store-contract';
import type { VersionVerdict } from '@domain/app-version/version-verdict';
import { UpdateRequiredGate } from '@presentation/base/widgets/app-update/update-required-gate';
import { inLayout } from '@presentation/base/test-support/in-layout';
import { pressByLabel, renderComponent, textContent } from '@presentation/base/test-support/render-component';
import { t } from '@presentation/i18n';

const verdictOf = (overrides: Partial<VersionVerdict> = {}): VersionVerdict => ({
  status: 'updateRequired',
  reason: 'unsupported',
  latestVersion: '9.9.0',
  minimumVersion: '9.0.0',
  storeUrl: null,
  ...overrides,
});

const mount = (verdict: VersionVerdict, check: () => Promise<void> = async () => undefined) => {
  const store = createStore<AppVersionStore>(() => ({ state: { status: 'upToDate' }, check, dismissUpdate: async () => undefined }));
  return renderComponent(<UpdateRequiredGate verdict={verdict} />, { appVersionStore: store });
};

const tryAgainNodes = (root: ReturnType<typeof mount>['root']) =>
  root.findAll((node) => node.props['accessibilityLabel'] === t().appVersion.required.tryAgain && typeof node.props['onPress'] === 'function');

describe('UpdateRequiredGate', () => {
  it('names the minimum version for an unsupported build and the latest for a pulled release', () => {
    const unsupported = mount(verdictOf());
    const blocked = mount(verdictOf({ reason: 'blocked' }));

    expect(textContent(unsupported.root)).toContain(t().appVersion.required.body);
    expect(textContent(unsupported.root).join('|')).toContain('9.0.0');
    expect(textContent(blocked.root)).toContain(t().appVersion.required.blockedBody);
    expect(textContent(blocked.root).join('|')).toContain('9.9.0');
  });

  it('falls back to the latest version when no minimum is known, and hides the versions line when neither is', () => {
    expect(textContent(mount(verdictOf({ minimumVersion: null })).root).join('|')).toContain('9.9.0');
    expect(textContent(mount(verdictOf({ minimumVersion: null, latestVersion: null })).root).join('|')).not.toContain('9.');
  });

  it('shows "busy" and ignores presses while it asks the backend again, then settles', async () => {
    let finish: () => void = () => undefined;
    const check = jest.fn(() => new Promise<void>((resolve) => { finish = resolve; }));
    const { root } = mount(verdictOf(), check);

    act(() => pressByLabel(root, t().appVersion.required.tryAgain));
    expect(check).toHaveBeenCalledTimes(1);
    expect(tryAgainNodes(root)[0]?.props['accessibilityState']).toEqual({ busy: true, disabled: true });

    await act(async () => finish());
    expect(tryAgainNodes(root)[0]?.props['accessibilityState']).toEqual({ busy: false, disabled: false });
  });

  it('says the same on a wide window, with the roomier tablet layout', () => {
    const store = createStore<AppVersionStore>(() => ({ state: { status: 'upToDate' }, check: async () => undefined, dismissUpdate: async () => undefined }));
    const { root } = renderComponent(inLayout(<UpdateRequiredGate verdict={verdictOf()} />), { appVersionStore: store });

    expect(textContent(root)).toContain(t().appVersion.required.title);
  });
});
