import { chefColors as c } from '@presentation/base/theme/colors/palette/chef-colors';
import type { ChefNode } from '@presentation/base/widgets/chef/model/chef-node';
import { circle, ellipse, group, line, path } from '@presentation/base/widgets/chef/art/shapes-geometry';

const W = '@wh';
const WL = c.hatWhiteLine;

const HATS: Readonly<Record<string, () => ChefNode>> = {
  toque: () =>
    group([
      path('M-44 8C-63 2-65-31-42-37C-44-61-14-68 0-53C14-68 44-61 42-37C65-31 63 2 44 8Z', { fill: W, stroke: WL, strokeWidth: 2 }),
      line('M-17 2Q-23-20-13-38M17 2Q23-20 13-38', WL, 2),
      ellipse(-26, -42, 9, 5, { transform: 'rotate(-30 -26 -42)', fill: c.white }),
      path('M-50 4Q0-4 50 4Q52 12 49 19Q0 27-49 19Q-52 12-50 4Z', { fill: W, stroke: WL, strokeWidth: 2 }),
      line('M-48 14Q0 22 48 14', c.orange, 2.6),
    ]),
  beret: () =>
    group([
      path('M-56 10C-62-24-22-38 6-34C42-32 64-12 58 10C38 18-38 18-56 10Z', { fill: c.beret.fill, stroke: c.beret.line, strokeWidth: 2 }),
      line('M-40-14Q-20-28 10-26', c.beret.shine, 3),
      line('M6-36Q8-44 14-44', c.beret.line, 4),
    ]),
  bandana: () =>
    group([
      path('M-54 14C-50-26 50-26 54 14C30 2-30 2-54 14Z', { fill: c.bandana.fill, stroke: c.bandana.line, strokeWidth: 2 }),
      path('M-56 12C-30-2 30-2 56 12L54 24C30 12-30 12-54 24Z', { fill: c.bandana.fill, stroke: c.bandana.line, strokeWidth: 2 }),
      path('M50 12C66 6 80 18 78 36C68 26 60 24 52 24Z', { fill: c.bandana.knot }),
      group([circle(-26, -4, 2.4), circle(0, -10, 2.4), circle(26, -4, 2.4), circle(-12, -16, 2), circle(14, -17, 2)], { fill: c.white }),
    ]),
  cap: () =>
    group([
      path('M-50 12C-58-34 58-34 50 12Z', { fill: W, stroke: WL, strokeWidth: 2 }),
      path('M-16 8Q-18-14-10-28M16 8Q18-14 10-28', { stroke: WL, strokeWidth: 2, fill: 'none' }),
      path('M-51 6Q0-2 51 6L50 18Q0 26-50 18Z', { fill: c.capBand }),
    ]),
  crown: () =>
    group(
      [
        path('M-40 10L-48-30L-22-10L0-40L22-10L48-30L40 10Z', { fill: c.crown.fill, stroke: c.crown.line, strokeWidth: 2, strokeLinejoin: 'round' }),
        path('M-42 2Q0-6 42 2L40 14Q0 22-40 14Z', { fill: c.crown.band, stroke: c.crown.line, strokeWidth: 1.6 }),
        circle(0, -6, 4.5, { fill: c.crown.ruby }),
        circle(-24, -4, 3, { fill: c.crown.sapphire }),
        circle(24, -4, 3, { fill: c.crown.emerald }),
        circle(-30, -20, 2, { fill: c.white, opacity: 0.7 }),
      ],
      { transform: 'rotate(-6)' },
    ),
  party: () =>
    group(
      [
        path('M-32 12L8-76L36 12Q2 20-32 12Z', { fill: c.party.fill, stroke: c.party.line, strokeWidth: 2, strokeLinejoin: 'round' }),
        line('M-20-6L-4-14M-10-32L6-38M0-56L10-58', c.white, 4, 0.85),
        circle(8, -78, 8, { fill: c.party.pom, stroke: c.party.pomLine, strokeWidth: 1.6 }),
      ],
      { transform: 'rotate(8)' },
    ),
};

/** A hat drawn around the crown anchor (0, 0 is where it sits on the head). */
export const hatArt = (id: string): ChefNode | null => HATS[id]?.() ?? null;
