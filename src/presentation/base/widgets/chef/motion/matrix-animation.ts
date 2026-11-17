/**
 * The SVG matrix `[a, b, c, d, e, f]` for translate → rotate → scale about `origin`.
 *
 * @remarks
 * - **Worklet**; react-native-svg animates a group's `matrix` prop natively.
 */
export const toMatrix = (
  origin: readonly [number, number],
  rotate: number,
  tx: number,
  ty: number,
  sx: number,
  sy: number,
): [number, number, number, number, number, number] => {
  'worklet';
  const rad = (rotate * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const a = cos * sx;
  const b = sin * sx;
  const c = -sin * sy;
  const d = cos * sy;
  const [ox, oy] = origin;
  return [a, b, c, d, ox + tx - (a * ox + c * oy), oy + ty - (b * ox + d * oy)];
};
