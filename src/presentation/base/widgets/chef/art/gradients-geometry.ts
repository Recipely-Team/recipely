import { chefColors as c } from '@presentation/base/theme/colors/palette/chef-colors';
import { chefGeometry } from '@presentation/base/widgets/chef/model/chef-geometry';
import type { ChefGradient } from '@presentation/base/widgets/chef/model/chef-gradient';

/** The gradients and clips one chef uses; only the aura glow depends on the look. */
export const chefGradients = (aura: string): readonly ChefGradient[] => [
  { kind: 'radial', key: 'au', stops: [[0, aura, 0.6], [0.55, aura, 0.24], [1, aura, 0]] },
  { kind: 'radial', key: 'sk', cx: 0.42, cy: 0.34, r: 0.78, stops: c.skinStops.map((s, i) => [[0, 0.5, 0.85, 1][i] ?? 1, s] as const) },
  { kind: 'radial', key: 'gl', stops: [[0, c.white, 0.9], [1, c.white, 0]] },
  { kind: 'linear', key: 'ey', stops: c.eyeStops.map((s, i) => [[0, 0.6, 1][i] ?? 1, s] as const) },
  { kind: 'radial', key: 'ck', stops: [[0, c.cheek, 0.95], [1, c.cheek, 0]] },
  { kind: 'linear', key: 'hr', stops: [[0, c.hairTop], [1, c.hairBottom]] },
  { kind: 'linear', key: 'ts', stops: [[0.45, c.shadowBrown, 0], [1, c.shadowBrown, 0.16]] },
  { kind: 'radial', key: 'wh', cx: 0.35, cy: 0.3, r: 0.85, stops: c.hatWhiteStops.map((s, i) => [[0, 0.65, 1][i] ?? 1, s] as const) },
  { kind: 'linear', key: 'sh', stops: [[0, c.shoeStops[0]], [1, c.shoeStops[1]]] },
  { kind: 'linear', key: 'pt', direction: 'across', stops: [[0, c.potStops[0]], [0.35, c.potStops[1]], [1, c.potStops[2]]] },
  { kind: 'linear', key: 'wd', direction: 'diagonal', stops: [[0, c.woodStops[0]], [1, c.woodStops[1]]] },
  { kind: 'clip', key: 'bc', d: chefGeometry.bodyPath },
  { kind: 'clip', key: 'hc', d: chefGeometry.headPath },
];
