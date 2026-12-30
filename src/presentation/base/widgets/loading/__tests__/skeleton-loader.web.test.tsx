/** The web skeleton block: a plain box with the CSS shimmer, sized as asked. */
import { renderComponent } from '@presentation/base/test-support/render-component';
import { SkeletonLoader } from '@presentation/base/widgets/loading/skeleton-loader.web';
import { radii } from '@presentation/base/theme';

const blockOf = (root: ReturnType<typeof renderComponent>['root']): Record<string, unknown> => {
  const node = root.find((n) => (n as unknown as { type: unknown }).type === 'div');
  return node.props['style'] as Record<string, unknown>;
};

describe('SkeletonLoader on the web', () => {
  it('takes the size it is given and sweeps a gradient', () => {
    const { root } = renderComponent(<SkeletonLoader width="100%" height={24} />);

    expect(blockOf(root)).toMatchObject({ width: '100%', height: 24, borderRadius: radii.md });
    expect(String(blockOf(root)['backgroundImage'])).toContain('linear-gradient');
  });

  it('lets a caller round it differently and add its own style', () => {
    const { root } = renderComponent(<SkeletonLoader width={40} height={40} borderRadius={20} style={{ marginTop: 4 }} />);

    expect(blockOf(root)).toMatchObject({ borderRadius: 20, marginTop: 4 });
  });
});
