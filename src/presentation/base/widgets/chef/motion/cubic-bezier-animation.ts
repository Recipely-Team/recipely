/**
 * The eased progress of a CSS `cubic-bezier(x1, y1, x2, y2)` at `t` (0 → 1).
 *
 * @remarks
 * - **A worklet**: it runs on the UI thread for every animated group, every
 *   frame, so it is a few Newton steps and no allocation.
 */
export const cubicBezier = (x1: number, y1: number, x2: number, y2: number, t: number): number => {
  'worklet';
  const cx = 3 * x1;
  const bx = 3 * (x2 - x1) - cx;
  const ax = 1 - cx - bx;
  const cy = 3 * y1;
  const by = 3 * (y2 - y1) - cy;
  const ay = 1 - cy - by;
  let u = t;
  for (let i = 0; i < 6; i += 1) {
    const x = ((ax * u + bx) * u + cx) * u - t;
    const dx = (3 * ax * u + 2 * bx) * u + cx;
    if (Math.abs(x) < 1e-4 || Math.abs(dx) < 1e-6) break;
    u -= x / dx;
  }
  return ((ay * u + by) * u + cy) * u;
};
