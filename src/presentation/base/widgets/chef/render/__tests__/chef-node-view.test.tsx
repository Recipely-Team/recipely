import { Circle, Ellipse, Rect } from 'react-native-svg';
import { renderComponent } from '@presentation/base/test-support/render-component';
import { ChefNodeView } from '@presentation/base/widgets/chef/render/chef-node-view';
import type { ChefNode } from '@presentation/base/widgets/chef/model/chef-node';

const still = (node: ChefNode) => renderComponent(<ChefNodeView node={node} context={{ prefix: 'c1-', clock: null, voice: null, tracks: null, rest: {} }} />);

describe('ChefNodeView', () => {
  it('centres an ellipse on the origin when the drawing gives no centre', () => {
    const { root } = still({ kind: 'ellipse', rx: 4, ry: 2 });

    expect(root.findByType(Ellipse).props).toMatchObject({ cx: 0, cy: 0, rx: 4, ry: 2 });
  });

  it('centres a circle on the origin when the drawing gives no centre', () => {
    const { root } = still({ kind: 'circle', r: 5 });

    expect(root.findByType(Circle).props).toMatchObject({ cx: 0, cy: 0, r: 5 });
  });

  it('draws a rectangle with square corners unless the drawing rounds them', () => {
    const square = still({ kind: 'rect', x: 1, y: 2, width: 3, height: 4 });
    const rounded = still({ kind: 'rect', x: 1, y: 2, width: 3, height: 4, rx: 1.5 });

    expect(square.root.findByType(Rect).props['rx']).toBe(0);
    expect(rounded.root.findByType(Rect).props['rx']).toBe(1.5);
  });

  it('keeps an explicit centre', () => {
    const { root } = still({ kind: 'circle', cx: 7, cy: 8, r: 1 });

    expect(root.findByType(Circle).props).toMatchObject({ cx: 7, cy: 8 });
  });

  it('points a gradient paint at this chef\'s own ids, so two chefs never share one', () => {
    const { root } = still({ kind: 'circle', r: 1, fill: '@sk', stroke: '#fff' });

    expect(root.findByType(Circle).props).toMatchObject({ fill: 'url(#c1-sk)', stroke: '#fff' });
  });
});
