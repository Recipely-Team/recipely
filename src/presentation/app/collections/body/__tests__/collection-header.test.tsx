import { collectionOf } from '@domain/collections/__fixtures__/collection-of';
import { renderComponent, pressByLabel, textContent } from '@presentation/base/test-support/render-component';
import { inLayout } from '@presentation/base/test-support/in-layout';
import { CollectionHeader } from '@presentation/app/collections/body/collection-header';
import { t } from '@presentation/i18n';

describe('CollectionHeader', () => {
  it('shows Back and More above the name on a phone, and each does its own thing', () => {
    const onBack = jest.fn();
    const onMore = jest.fn();
    const { root } = renderComponent(<CollectionHeader collection={collectionOf({ name: 'Weeknight', recipeCount: 2 })} onBack={onBack} onMore={onMore} />);

    pressByLabel(root, t().collections.back);
    expect(onBack).toHaveBeenCalledTimes(1);
    expect(onMore).not.toHaveBeenCalled();
    pressByLabel(root, t().collections.more);
    expect(onMore).toHaveBeenCalledTimes(1);
    expect(textContent(root)).toContain('Weeknight');
  });

  it('has no Back under the top header, with More beside the name', () => {
    const onMore = jest.fn();
    const { root } = renderComponent(inLayout(<CollectionHeader collection={collectionOf({ name: 'Weeknight' })} onBack={jest.fn()} onMore={onMore} />));

    expect(() => pressByLabel(root, t().collections.back)).toThrow();
    pressByLabel(root, t().collections.more);
    expect(onMore).toHaveBeenCalledTimes(1);
  });

  it('offers Back but no More while the collection has not loaded', () => {
    const { root } = renderComponent(<CollectionHeader collection={null} onBack={jest.fn()} onMore={jest.fn()} />);

    expect(() => pressByLabel(root, t().collections.more)).toThrow();
    expect(() => pressByLabel(root, t().collections.back)).not.toThrow();
  });

  it('keeps the loading header free of More on the top header layout as well', () => {
    const { root } = renderComponent(inLayout(<CollectionHeader collection={null} onBack={jest.fn()} onMore={jest.fn()} />));

    expect(() => pressByLabel(root, t().collections.more)).toThrow();
  });
});
