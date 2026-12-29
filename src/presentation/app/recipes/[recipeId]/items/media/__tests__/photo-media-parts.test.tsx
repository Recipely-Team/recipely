/** The photo hero's small parts: step arrows, the empty hero and the credit line. */
import { Linking } from 'react-native';
import { act } from 'react-test-renderer';
import { PhotoArrows } from '@presentation/app/recipes/[recipeId]/items/media/photo-arrows';
import { PhotoCreditLine } from '@presentation/app/recipes/[recipeId]/items/media/photo-credit-line';
import { PhotoEmptyHero } from '@presentation/app/recipes/[recipeId]/items/media/photo-empty-hero';
import { PhotoViewerVariant } from '@presentation/app/recipes/[recipeId]/model/photos/photo-viewer-variant';
import { imageCreditOf } from '@application/__fixtures__/image-credit-of';
import { callProp } from '@presentation/base/test-support/node-props';
import { pressByLabel, renderComponent, resolvePressStyles, textContent } from '@presentation/base/test-support/render-component';
import { t } from '@presentation/i18n';

const labelled = (root: ReturnType<typeof renderComponent>['root'], label: string) =>
  root.findAll((node) => node.props['accessibilityLabel'] === label && typeof node.props['onPress'] === 'function');

describe('PhotoArrows', () => {
  it('offers only "next" on the first photo', () => {
    const { root } = renderComponent(<PhotoArrows current={0} total={3} revealed onStep={jest.fn()} />);

    expect(labelled(root, t().recipes.previousPhoto)).toHaveLength(0);
    expect(labelled(root, t().recipes.nextPhoto).length).toBeGreaterThan(0);
  });

  it('offers only "previous" on the last photo', () => {
    const { root } = renderComponent(<PhotoArrows current={2} total={3} revealed onStep={jest.fn()} />);

    expect(labelled(root, t().recipes.nextPhoto)).toHaveLength(0);
    expect(labelled(root, t().recipes.previousPhoto).length).toBeGreaterThan(0);
  });

  it('steps one photo each way from the middle', () => {
    const onStep = jest.fn();
    const { root } = renderComponent(<PhotoArrows current={1} total={3} revealed onStep={onStep} />);

    pressByLabel(root, t().recipes.previousPhoto);
    pressByLabel(root, t().recipes.nextPhoto);

    expect(onStep).toHaveBeenNthCalledWith(1, -1);
    expect(onStep).toHaveBeenNthCalledWith(2, 1);
  });

  it('lets touches through while hidden, and catches them once revealed', () => {
    const pointerOf = (revealed: boolean): unknown =>
      renderComponent(<PhotoArrows current={1} total={3} revealed={revealed} onStep={jest.fn()} />).root.findAll((node) => node.props['pointerEvents'] !== undefined)[0]?.props['pointerEvents'];

    expect(pointerOf(false)).toBe('none');
    expect(pointerOf(true)).toBe('auto');
  });
});

describe('PhotoEmptyHero', () => {
  it('says there is no photo yet, and offers nothing to a visitor', () => {
    const { root } = renderComponent(<PhotoEmptyHero variant={PhotoViewerVariant.Bleed} disabled={false} overlap={0} />);

    expect(textContent(root)).toContain(t().recipes.noPhoto);
    expect(labelled(root, t().photoViewer.addFirst)).toHaveLength(0);
  });

  it('uses the short wording in the framed variant', () => {
    const { root } = renderComponent(<PhotoEmptyHero variant={PhotoViewerVariant.Framed} disabled={false} overlap={0} />);

    expect(textContent(root)).toContain(t().photoViewer.noPhotoShort);
  });

  it('offers the owner the first photo, which is not pressable while busy', () => {
    const onAddFirst = jest.fn();
    const idle = renderComponent(<PhotoEmptyHero variant={PhotoViewerVariant.Bleed} onAddFirst={onAddFirst} disabled={false} overlap={40} />);
    pressByLabel(idle.root, t().photoViewer.addFirst);
    expect(onAddFirst).toHaveBeenCalledTimes(1);

    const busy = renderComponent(<PhotoEmptyHero variant={PhotoViewerVariant.Framed} onAddFirst={onAddFirst} disabled overlap={0} />);
    expect(busy.root.findAll((node) => node.props['accessibilityLabel'] === t().photoViewer.addFirst && node.props['disabled'] === true).length).toBeGreaterThan(0);
  });
});

describe('PhotoCreditLine', () => {
  const credit = imageCreditOf('Jane Doe', 'CC-BY-4.0', 'https://commons.wikimedia.org/wiki/File:Menemen.jpg');

  it('swallows a failed attempt to open the source page', async () => {
    const openURL = jest.spyOn(Linking, 'openURL').mockRejectedValue(new Error('no browser'));
    const { root } = renderComponent(<PhotoCreditLine credit={credit} />);

    await act(async () => void callProp(root.findAll((node) => node.props['accessibilityRole'] === 'link')[0] as never, 'onPress'));

    expect(openURL).toHaveBeenCalledWith(credit.url);
    openURL.mockRestore();
  });

  it('dims while pressed, framed or not', () => {
    const plain = renderComponent(<PhotoCreditLine credit={credit} />);
    const framed = renderComponent(<PhotoCreditLine credit={credit} framed />);

    for (const { root } of [plain, framed]) {
      expect(JSON.stringify(resolvePressStyles(root, { pressed: true }))).not.toBe(JSON.stringify(resolvePressStyles(root, { pressed: false })));
    }
  });
});
