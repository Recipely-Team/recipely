/**
 * The campaign card: shows the title, optional body and optional call to action, every way out
 * (X, dim, Not now, Android back) closes it, and a wide window centres it.
 */
/* eslint-disable import/first -- jest.mock() must be hoisted above imports */
jest.mock('@expo/vector-icons/Ionicons', () => () => null);

import { act } from 'react-test-renderer';
import { BackHandler } from 'react-native';
import { flatStyle } from '@presentation/base/test-support/flat-style';
import type { LaunchCampaign } from '@domain/campaigns/launch-campaign';
import { CampaignDialog } from '@presentation/base/widgets/launch-campaign/campaign-dialog';
import { inLayout } from '@presentation/base/test-support/in-layout';
import { renderComponent, textContent } from '@presentation/base/test-support/render-component';
import { t } from '@presentation/i18n';

const campaign = (overrides: Partial<LaunchCampaign> = {}): LaunchCampaign => ({
  id: 'ramadan',
  variant: 'dialog',
  art: 'crescent',
  colorStart: '#0B1437',
  colorEnd: '#3730A3',
  imageUrl: null,
  title: 'Ramazan Mübarek',
  body: 'İftar için fikirler',
  ctaLabel: 'See recipes',
  ctaLink: '/recipes?tag=ramadan',
  startsAtMs: 0,
  endsAtMs: 1,
  priority: 0,
  ...overrides,
});

const mount = (over: Partial<LaunchCampaign> = {}, isExpanded = false) => {
  const fns = { onClose: jest.fn(), onCta: jest.fn() };
  const element = <CampaignDialog campaign={campaign(over)} {...fns} />;
  return { fns, ...renderComponent(isExpanded ? inLayout(element) : inLayout(element, { isExpanded: false, hasTopNavigation: false })) };
};

const byLabel = (root: ReturnType<typeof renderComponent>['root'], label: string) =>
  root.findAll((n) => n.props['accessibilityLabel'] === label && typeof n.props['onPress'] === 'function');

describe('CampaignDialog', () => {
  afterEach(() => jest.restoreAllMocks());

  it('shows the title, the body and the call to action', () => {
    const { root } = mount();

    expect(textContent(root)).toEqual(expect.arrayContaining(['Ramazan Mübarek', 'İftar için fikirler', 'See recipes', t().launchCampaign.notNow]));
  });

  it('leaves out the body when the campaign has none', () => {
    const { root } = mount({ body: '' });

    expect(textContent(root)).not.toContain('İftar için fikirler');
  });

  it('offers only Not now when the campaign has no call to action', () => {
    const { root } = mount({ ctaLabel: null });

    expect(textContent(root)).not.toContain('See recipes');
    expect(byLabel(root, t().launchCampaign.notNow).length).toBeGreaterThan(0);
  });

  it('runs the call to action', () => {
    const { root, fns } = mount();

    act(() => (root.find((n) => n.props['label'] === 'See recipes' && typeof n.props['onPress'] === 'function').props['onPress'] as () => void)());

    expect(fns.onCta).toHaveBeenCalledTimes(1);
    expect(fns.onClose).not.toHaveBeenCalled();
  });

  it.each([
    ['the dimmed backdrop', () => t().common.close, 0],
    ['the X button', () => t().common.close, 1],
    ['Not now', () => t().launchCampaign.notNow, 0],
  ])('closes through %s', (_name, label, nth) => {
    const { root, fns } = mount();

    act(() => (byLabel(root, label())[nth]?.props['onPress'] as () => void)());

    expect(fns.onClose).toHaveBeenCalledTimes(1);
  });

  it('closes on Android back and stops listening once it is gone', () => {
    const remove = jest.fn();
    let onBack: () => boolean | null | undefined = () => false;
    jest.spyOn(BackHandler, 'addEventListener').mockImplementation((_event, handler) => {
      onBack = () => handler(undefined as never);
      return { remove };
    });
    const { fns, renderer } = mount();

    let handled = false;
    act(() => {
      handled = onBack() === true;
    });
    expect(handled).toBe(true);
    expect(fns.onClose).toHaveBeenCalledTimes(1);
    act(() => renderer.unmount());

    expect(remove).toHaveBeenCalledTimes(1);
  });

  it('draws the campaign image over the gradient when it has one', () => {
    const withImage = mount({ imageUrl: 'https://cdn.example.com/hero.jpg' });
    const without = mount();
    const images = (root: ReturnType<typeof renderComponent>['root']) => root.findAll((n) => n.props['source'] === 'https://cdn.example.com/hero.jpg');

    expect(images(withImage.root).length).toBeGreaterThan(0);
    expect(images(without.root)).toHaveLength(0);
  });

  it('centres the card on an expanded window', () => {
    const modalJustify = (isExpanded: boolean) => {
      const { root } = mount({}, isExpanded);
      return flatStyle(root.find((n) => n.props['accessibilityViewIsModal'] === true).props['style']).justifyContent;
    };

    expect(modalJustify(true)).toBe('center');
    expect(modalJustify(false)).toBe('flex-end');
  });
});
