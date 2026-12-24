import { act } from 'react-test-renderer';
import { renderComponent } from '@presentation/base/test-support/render-component';
import { SkeletonLoader } from '@presentation/base/widgets/loading/skeleton-loader';

const countNodes = (rendered: ReturnType<typeof renderComponent>): number => rendered.root.findAll(() => true).length;

describe('SkeletonLoader on native', () => {
  it('keeps its shimmer band when the block reports a layout, so a re-measure on rotation does not blank it', () => {
    const rendered = renderComponent(<SkeletonLoader width="100%" height={20} />);
    const block = rendered.root.findAll((n) => typeof n.props['onLayout'] === 'function')[0];
    const before = countNodes(rendered);

    act(() => (block?.props['onLayout'] as (e: object) => void)({ nativeEvent: { layout: { width: 600, height: 20 } } }));

    expect(countNodes(rendered)).toBe(before);
  });
});
