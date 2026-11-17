import { chefColors as c } from '@presentation/base/theme/colors/palette/chef-colors';
import type { ChefNode } from '@presentation/base/widgets/chef/model/chef-node';
import { circle, ellipse, group, line, path } from '@presentation/base/widgets/chef/art/shapes-geometry';

const Z_PATH = 'M-5-5H5L-5 5H5';
const Q_PATH = 'M-7-8C-7-17 7-17 7-8C7-2 0-1 0 5';
const STAR = 'M0-11Q1.6-1.6 11 0Q1.6 1.6 0 11Q-1.6 1.6-11 0Q-1.6-1.6 0-11Z';
const HEART = 'M0 7C-11-1-13-8-8-12C-4.5-14.5-1.2-13 0-10C1.2-13 4.5-14.5 8-12C13-8 11-1 0 7Z';
const DOTS = [[168, 50, 3.6], [181, 38, 4.6], [196, 25, 5.8]] as const;
const ZZZ = [[168, 56, 1], [182, 38, 1.25], [198, 20, 1.5]] as const;
const SPARKS = [[34, 70, 1], [206, 58, 0.8], [24, 160, 0.7], [214, 146, 1], [120, 2, 0.6]] as const;
const STEAM_X = [104, 120, 136];
const ROUND = { fill: 'none', strokeLinejoin: 'round', strokeLinecap: 'round' } as const;

const HEAD_FX: Readonly<Record<string, () => ChefNode>> = {
  dots: () => group(DOTS.map(([x, y, r], i) => group([circle(x, y, r, { fill: c.orange, stroke: c.white, strokeWidth: 1.6 })], { motion: `dot${i}` }))),
  zzz: () =>
    group(
      ZZZ.map(([x, y, s], i) =>
        group(
          [group([path(Z_PATH, { ...ROUND, stroke: c.white, strokeWidth: 6 }), path(Z_PATH, { ...ROUND, stroke: c.zzz, strokeWidth: 3 })], { motion: `z${i}` })],
          { transform: `translate(${x} ${y}) scale(${s})` },
        ),
      ),
    ),
  bang: () => group([line('M180 52L190 40M188 64L202 58M170 44L173 31M60 52L50 40M52 64L38 58M70 44L67 31', c.orange, 4)], { motion: 'bang' }),
  q: () =>
    group(
      [
        group(
          [
            line(Q_PATH, c.white, 9),
            line(Q_PATH, c.orange, 4.6),
            circle(0, 13, 4.4, { fill: c.white }),
            circle(0, 13, 2.8, { fill: c.orange }),
          ],
          { motion: 'q' },
        ),
      ],
      { transform: 'translate(194 40)' },
    ),
  sweat: () =>
    group(
      [
        group(
          [
            path('M0-10C4-4 7.5 0 7.5 4A7.5 7.5 0 0 1-7.5 4C-7.5 0-4-4 0-10Z', { fill: c.sweatFill, stroke: c.sweatLine, strokeWidth: 1.6 }),
            ellipse(-2.4, 3, 1.8, 2.8, { fill: c.white, opacity: 0.8 }),
          ],
          { motion: 'sweat' },
        ),
      ],
      { transform: 'translate(180 92)' },
    ),
};

/** Effects that ride on the head (thought dots, Zzz, surprise lines, question mark, sweat). */
export const headEffectArt = (fx?: string): ChefNode | null => (fx === undefined ? null : (HEAD_FX[fx]?.() ?? null));

/** Effects around the whole chef: sparkles when happy, a heart on success. */
export const worldEffectArt = (fx?: string): ChefNode | null => {
  if (fx === 'sparkle') {
    return group(
      SPARKS.map(([x, y, s], i) =>
        group([group([path(STAR, { fill: c.sparkFill, stroke: c.sparkLine, strokeWidth: 1.2 })], { motion: `spark${i}` })], {
          transform: `translate(${x} ${y}) scale(${s})`,
        }),
      ),
    );
  }
  if (fx === 'heart') {
    return group(
      [
        group(
          [
            path(HEART, { fill: c.heartFill, stroke: c.heartLine, strokeWidth: 1.2 }),
            ellipse(-5, -7.5, 2, 1.3, { fill: c.white, opacity: 0.8, transform: 'rotate(-30 -5 -7.5)' }),
          ],
          { motion: 'heart' },
        ),
      ],
      { transform: 'translate(196 92) scale(1.5)' },
    );
  }
  return null;
};

/** The soup inside the pot, drawn behind the stirring arm. */
export const potBackArt = (): ChefNode =>
  group([ellipse(120, 208, 37, 8, { fill: c.potDark }), ellipse(120, 209.5, 32, 5.6, { fill: c.potSoup }), ellipse(112, 208.5, 8, 2, { fill: c.potSoupShine, opacity: 0.8 })]);

/** The pot's front with rising steam, drawn over the arm. */
export const potFrontArt = (): ChefNode =>
  group([
    group(STEAM_X.map((x, i) => group([line(`M${x} 200Q${x - 4} 194 ${x} 188Q${x + 4} 182 ${x} 176`, c.white, 3.4, 0.85)], { motion: `steam${i}` }))),
    ellipse(78, 214, 7, 4.5, { fill: c.potRim }),
    ellipse(162, 214, 7, 4.5, { fill: c.potRim }),
    path('M83 208Q83 232 96 237L144 237Q157 232 157 208A37 8 0 0 1 83 208Z', { fill: '@pt', stroke: c.potRim, strokeWidth: 1.6 }),
    path('M83 208A37 8 0 0 0 157 208', { stroke: c.potShine, strokeWidth: 2.6, fill: 'none' }),
    line('M96 216Q97 228 103 232', c.white, 3, 0.5),
  ]);
