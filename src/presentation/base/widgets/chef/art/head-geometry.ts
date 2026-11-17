import { chefColors as c } from '@presentation/base/theme/colors/palette/chef-colors';
import { chefGeometry as geo } from '@presentation/base/widgets/chef/model/chef-geometry';
import type { ChefNode } from '@presentation/base/widgets/chef/model/chef-node';
import { circle, ellipse, group, line, path } from '@presentation/base/widgets/chef/art/shapes-geometry';

/** The apricot hair tuft under the hat; with no hat a curl shows on top too. */
const tuft = (isHatOn: boolean): ChefNode =>
  group([
    path('M100 72C98 84 104 93 112 90C112 97 121 99 125 92C129 97 137 95 138 87C143 85 143 78 140 72Z', {
      fill: '@hr',
      stroke: c.hairLine,
      strokeWidth: 1.2,
      strokeLinejoin: 'round',
    }),
    line('M107 81Q110 87 114 87M127 84Q130 88 133 87', c.hairShine, 1.6, 0.7),
    isHatOn ? null : path('M117 57C110 42 126 34 132 44C126 41 121 47 124 57Z', { fill: '@hr', stroke: c.hairLine, strokeWidth: 1.2 }),
  ]);

/** The head: skin gradient, chin shade, aura rim light, top-left gloss, tuft and button nose. */
export const headArt = (aura: string, isHatOn: boolean): ChefNode =>
  group([
    path(geo.headPath, { fill: '@sk', stroke: c.skinLine, strokeWidth: 2 }),
    group([ellipse(120, 188, 82, 30, { fill: c.shadowWarm, opacity: 0.16 })], { clipPath: '@hc' }),
    line('M182 133.5A66 54 0 0 1 137 167', aura, 3.4, 0.9),
    line('M58 104A66 54 0 0 1 84 70', c.white, 2.6, 0.6),
    ellipse(90, 80, 24, 13, { transform: 'rotate(-24 90 80)', fill: '@gl' }),
    tuft(isHatOn),
    ellipse(120, 139, 3.4, 2.4, { fill: c.nose }),
    circle(119, 138.2, 0.9, { fill: c.white, opacity: 0.85 }),
  ]);
