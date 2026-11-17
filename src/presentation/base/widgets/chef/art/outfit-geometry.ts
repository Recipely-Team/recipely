import { chefColors as c } from '@presentation/base/theme/colors/palette/chef-colors';
import { chefGeometry as geo } from '@presentation/base/widgets/chef/model/chef-geometry';
import type { ChefNode } from '@presentation/base/widgets/chef/model/chef-node';
import { circle, ellipse, group, line, path, rect } from '@presentation/base/widgets/chef/art/shapes-geometry';

const STRIPE_ROWS = [164, 178, 192, 206, 220];

/** The details each top draws on the body, clipped to it. */
const topDetail = (id: string, detail: string): (ChefNode | null)[] => {
  if (id === 'stripe') return [group(STRIPE_ROWS.map((y) => rect(40, y, 170, 6, 3)), { fill: detail })];
  if (id === 'jacket') {
    return [
      path('M131 168Q128 200 131 236', { stroke: detail, strokeWidth: 1.6, fill: 'none' }),
      group([circle(106, 190, 2.6), circle(106, 205, 2.6), circle(141, 190, 2.6), circle(141, 205, 2.6)], { fill: detail }),
    ];
  }
  if (id === 'blazer') {
    return [path('M100 164L120 200L140 164Z', { fill: detail }), path('M120 200V236', { stroke: detail, strokeWidth: 1.6 }), circle(124, 212, 2.4, { fill: c.gold })];
  }
  if (id === 'polo') {
    return [
      path('M104 166L120 178L136 166L134 176L120 184L106 176Z', { fill: detail }),
      path('M120 178V198', { stroke: detail, strokeWidth: 1.6 }),
      circle(120, 190, 1.8, { fill: c.white }),
    ];
  }
  return [];
};

/** The top (chef jacket, stripes, blazer, polo) over the bean body, with soft shading. */
export const topArt = (id: string): ChefNode | null => {
  const colours = (c.top as Readonly<Record<string, { fill: string; detail: string; line: string }>>)[id];
  if (colours === undefined) return null;
  return group([
    path(geo.bodyPath, { fill: colours.fill }),
    group([...topDetail(id, colours.detail), rect(0, 140, 240, 100, 0, { fill: '@ts' }), ellipse(120, 168, 46, 11, { fill: c.shadowBrown, opacity: 0.1 })], {
      clipPath: '@bc',
    }),
    path(geo.bodyPath, { fill: 'none', stroke: colours.line, strokeWidth: 2 }),
    line('M165 205A47 36 0 0 1 137 229', c.white, 2.6, 0.45),
  ]);
};

/** The apron with its straps, waist band, pocket and a little bow at the side. */
export const apronArt = (id: string): ChefNode | null => {
  const colours = (c.apron as Readonly<Record<string, { fill: string; trim: string }>>)[id];
  if (colours === undefined) return null;
  const { fill, trim } = colours;
  return group([
    line('M104 182L98 166M136 182L142 166', fill, 4),
    group(
      [
        path('M102 181Q120 178 138 181L140 195Q152 197 155 205L153 228Q120 240 87 228L85 205Q88 197 100 195Z', { fill, stroke: c.apronSeam, strokeWidth: 1.5 }),
        path('M84 197Q120 191 156 197', { stroke: trim, strokeWidth: 3.6, fill: 'none' }),
        rect(109, 207, 22, 13, 4, { fill: 'none', stroke: trim, strokeWidth: 2, opacity: 0.85 }),
        id === 'bib' ? null : rect(109, 207, 22, 13, 4, { fill: trim, opacity: 0.4 }),
      ],
      { clipPath: '@bc' },
    ),
    line('M154 198Q164 196 166 204M154 198Q162 204 160 210', trim, 2.6),
  ]);
};
