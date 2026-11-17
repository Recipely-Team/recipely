import { chefColors as c } from '@presentation/base/theme/colors/palette/chef-colors';
import { chefGeometry as geo } from '@presentation/base/widgets/chef/model/chef-geometry';
import type { ChefNode } from '@presentation/base/widgets/chef/model/chef-node';
import { circle, ellipse, group, line, path, rect } from '@presentation/base/widgets/chef/art/shapes-geometry';

const ITEMS: Readonly<Record<string, () => ChefNode>> = {
  spoon: () =>
    group([line('M-3 9L8-34', c.woodStops[1], 5), ellipse(10.5, -43, 7.5, 11, { transform: 'rotate(14 10.5 -43)', fill: '@wd', stroke: c.woodLine, strokeWidth: 1.6 })]),
  whisk: () =>
    group(
      [
        line('M0 9V-16', c.woodStops[1], 5.5),
        group([ellipse(0, -34, 8.5, 18), ellipse(0, -34, 3.6, 18)], { fill: 'none', stroke: c.steel, strokeWidth: 2 }),
        rect(-3.5, -19, 7, 6, 2, { fill: c.steelDark }),
      ],
      { transform: 'rotate(26)' },
    ),
  stir: () => group([line('M8-12L-25 15', c.woodStops[1], 5), ellipse(-29, 18, 7, 5, { fill: c.woodDark })]),
};

const mitt = (): ChefNode =>
  group([
    rect(-11, 7, 22, 7, 3, { fill: c.mitt.cuff }),
    ellipse(0, -1, 11, 12, { fill: c.mitt.fill, stroke: c.mitt.line, strokeWidth: 1.6 }),
    ellipse(-10, -5, 5, 7, { transform: 'rotate(-25 -10 -5)', fill: c.mitt.fill, stroke: c.mitt.line, strokeWidth: 1.6 }),
    path('M-4-3Q1 1 6-3', { stroke: c.mitt.line, strokeWidth: 1.6, fill: 'none' }),
  ]);

/** A hand-held item, drawn upright with its origin at the hand. */
export const handItemArt = (id: string): ChefNode | null => ITEMS[id]?.() ?? null;

interface ArmOptions {
  readonly side: 'L' | 'R';
  readonly angle: number;
  readonly sleeve: string;
  readonly sleeveLine: string;
  readonly item: ChefNode | null;
  readonly isMitt: boolean;
  readonly isThumbUp: boolean;
}

/**
 * One arm hanging from its shoulder: a sleeve, then a hand that stays upright
 * whatever the arm's angle, holding an item, a mitt, or giving a thumbs up.
 */
export const armArt = ({ side, angle, sleeve, sleeveLine, item, isMitt, isThumbUp }: ArmOptions): ChefNode => {
  const [sx, sy] = geo.shoulders[side === 'L' ? 0 : 1];
  const hand = isMitt
    ? [mitt()]
    : [circle(0, 0, 8.6, { fill: '@sk', stroke: c.skinLine, strokeWidth: 1.6 }), circle(-2.6, -2.8, 2.4, { fill: c.white, opacity: 0.6 })];
  return group(
    [
      group(
        [
          rect(-8.5, -7, 17, 27, 8.5, { fill: sleeve, stroke: sleeveLine, strokeWidth: 1.6 }),
          group(
            [item, ...hand, isThumbUp ? rect(-3.4, -17, 6.8, 12, 3.4, { fill: '@sk', stroke: c.skinLine, strokeWidth: 1.4 }) : null],
            { transform: `translate(0 ${geo.handReach}) rotate(${-angle})` },
          ),
        ],
        { motion: `arm${side}` },
      ),
    ],
    { transform: `translate(${sx} ${sy})` },
  );
};
