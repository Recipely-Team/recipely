import { CharConstants } from '@core/constants';
import { chefColors as c } from '@presentation/base/theme/colors/palette/chef-colors';
import { chefGeometry as geo } from '@presentation/base/widgets/chef/model/chef-geometry';
import type { ChefNode } from '@presentation/base/widgets/chef/model/chef-node';
import { circle, ellipse, group, path } from '@presentation/base/widgets/chef/art/shapes-geometry';

const BROWS: Readonly<Record<string, readonly (readonly [string, number])[]>> = {
  up: [['M-8 1Q0 -4 8 1', -1], ['M-8 1Q0 -4 8 1', -1]],
  high: [['M-8 1Q0 -5 8 1', -6], ['M-8 1Q0 -5 8 1', -6]],
  think: [['M-8 0Q0 -1.5 8 0', 2], ['M-8 2Q0 -6 8 -1', -4]],
  confused: [['M-8 2Q0 -6 8 0', -4], ['M-8 -1L8 3', 2]],
  sad: [['M-8 2Q0 1 8 -4', 0], ['M-8 -4Q0 1 8 2', 0]],
};
const GAZE: Readonly<Record<string, readonly [number, number]>> = { look: [4, -5], look2: [-5, 0], down: [0, 4] };
const INK_LINE = { fill: 'none', stroke: c.ink, strokeWidth: 3, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;

/** One glossy eye: iris gradient, warm rim, two highlights (a tear line when sad). */
const eye = (isBig: boolean, isSad: boolean): ChefNode[] => {
  const rx = isBig ? 12.5 : isSad ? 10.8 : 11.5;
  const ry = isBig ? 16 : isSad ? 13.5 : 14.5;
  const shine = isBig || isSad ? [5.4, 5.8] : [4.6, 5];
  return [
    ellipse(0, 0, rx, ry, { fill: '@ey' }),
    ellipse(0, ry * 0.5, rx * 0.6, ry * 0.26, { fill: c.eyeRim, opacity: 0.5 }),
    ellipse(rx * 0.3, -ry * 0.38, shine[0] ?? 0, shine[1] ?? 0, { fill: c.white }),
    circle(-rx * 0.36, ry * 0.36, isSad ? 2.6 : 2.1, { fill: c.white, opacity: 0.92 }),
    ...(isSad
      ? [path(`M${-rx * 0.7} ${ry * 0.62}Q0 ${ry * 0.95} ${rx * 0.7} ${ry * 0.62}`, { stroke: c.white, strokeWidth: 1.6, fill: 'none', opacity: 0.55, strokeLinecap: 'round' })]
      : []),
  ];
};

const oneEye = (kind: string, x: number, y: number, s: number, i: number): ChefNode => {
  const k = kind === 'wink' ? (i === 0 ? 'happy' : 'open') : kind;
  const transform = `translate(${x} ${y}) scale(${s} 1)`;
  if (k === 'happy') return path('M-11 3Q0 -10 11 3', { transform, fill: 'none', stroke: c.ink, strokeWidth: 4.4, strokeLinecap: 'round' });
  if (k === 'closed') {
    return group(
      [path('M-10.5 -2Q0 8 10.5 -2'), path(i ? 'M10.5 -2L13 -5' : 'M-10.5 -2L-13 -5', { strokeWidth: 2.6 })],
      { transform, fill: 'none', stroke: c.ink, strokeWidth: 4, strokeLinecap: 'round' },
    );
  }
  return group(eye(k === 'wide', k === 'sad'), { transform });
};

/** Both eyes in one expression, with brows when the mood raises or knits them. */
export const eyesArt = (kind: string, brows?: string): ChefNode => {
  const [gx, gy] = GAZE[kind] ?? [0, 0];
  const set = brows === undefined ? undefined : BROWS[brows];
  const doesBlink = kind !== 'happy' && kind !== 'closed';
  return group([
    set === undefined
      ? null
      : group(
          geo.eyes.map(([x, y, s], i) => path(set[i]?.[0] ?? CharConstants.empty, { transform: `translate(${x} ${y - geo.browRise + (set[i]?.[1] ?? 0)}) scale(${s} 1)` })),
          { fill: 'none', stroke: c.ink, strokeWidth: 3.2, strokeLinecap: 'round', opacity: 0.8 },
        ),
    group([group(geo.eyes.map(([x, y, s], i) => oneEye(kind, x, y, s, i)), doesBlink ? { motion: 'blink' } : {})], {
      transform: `translate(${gx} ${gy})`,
    }),
  ]);
};

const MOUTHS: Readonly<Record<string, () => ChefNode[]>> = {
  closed: () => [path('M-6.5 -1.5Q0 4.5 6.5 -1.5', INK_LINE)],
  small: () => [path('M-5.5 -2Q0 -3 5.5 -2Q5 6 0 6Q-5 6 -5.5 -2Z', { fill: c.mouth }), ellipse(0, 4, 3, 1.6, { fill: c.tongue })],
  wide: () => [ellipse(0, 3, 8, 8.5, { fill: c.mouth }), ellipse(0, 7.5, 5, 3, { fill: c.tongue })],
  smile: () => [
    path('M-11 -3Q0 -1 11 -3Q9.5 11 0 11Q-9.5 11 -11 -3Z', { fill: c.mouth }),
    path('M-5.5 8Q0 4 5.5 8Q3 11 0 11Q-3 11 -5.5 8Z', { fill: c.tongue }),
  ],
  o: () => [ellipse(0, 2, 4.6, 5.6, { fill: c.mouth }), ellipse(0, 4.6, 2.6, 1.6, { fill: c.tongue })],
  frown: () => [path('M-6.5 3Q0 -2.5 6.5 3', INK_LINE)],
  wavy: () => [path('M-8 1Q-4 -2.5 0 1Q4 4.5 8 1', INK_LINE)],
  hmm: () => [path('M-3 1.5Q2 -1 7 .5', INK_LINE)],
  tongue: () => [ellipse(4.2, 3.4, 2.8, 2.8, { fill: c.tongue }), path('M-6.5 -1.5Q0 4.5 6.5 -1.5', INK_LINE)],
  talk: () => [group([ellipse(0, 3, 7.5, 7.5, { fill: c.mouth }), ellipse(0, 7, 4.5, 2.6, { fill: c.tongue })], { motion: 'talk' })],
};

/** The mouth for one expression; `talk` is the one the speaking loop opens and closes. */
export const mouthArt = (kind: string): ChefNode => {
  const draw = MOUTHS[kind] ?? MOUTHS['closed'];
  return group(draw === undefined ? [] : draw(), { transform: `translate(${geo.mouth[0]} ${geo.mouth[1]})` });
};

/** Rosy cheeks with three freckles each; `opacity` is how flushed the mood is. */
export const cheeksArt = (opacity: number): ChefNode =>
  group(
    geo.cheeks.map(([x, y]) =>
      group([
        ellipse(x, y, 13, 13 * 0.65, { fill: '@ck' }),
        group([circle(x - 4, y - 1.5, 1.1), circle(x + 1, y + 1.5, 1.1), circle(x + 5, y - 1.5, 1.1)], { fill: c.cheekFreckle, opacity: 0.55 }),
      ]),
    ),
    { opacity },
  );
