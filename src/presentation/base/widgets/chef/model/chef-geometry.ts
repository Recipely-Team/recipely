/** A soft head outline: top, widest point and chin at `t`, `m`, `b`, half-width `w`, centred on `cx`. */
const headPath = (cx: number, t: number, m: number, b: number, w: number): string =>
  `M${cx} ${t}C${cx + w * 0.67} ${t} ${cx + w} ${t + (m - t) * 0.43} ${cx + w} ${m}` +
  `C${cx + w} ${m + (b - m) * 0.63} ${cx + w * 0.57} ${b} ${cx} ${b}` +
  `C${cx - w * 0.57} ${b} ${cx - w} ${m + (b - m) * 0.63} ${cx - w} ${m}` +
  `C${cx - w} ${t + (m - t) * 0.43} ${cx - w * 0.67} ${t} ${cx} ${t}Z`;

/** The bean body: top `t`, bottom `b`, half-width `w`; widest at 60 % of its height. */
const bodyPath = (cx: number, t: number, b: number, w: number): string => {
  const m = t + (b - t) * 0.6;
  return (
    `M${cx} ${t}C${cx + w * 0.65} ${t} ${cx + w} ${t + (m - t) * 0.49} ${cx + w} ${m}` +
    `C${cx + w} ${m + (b - m) * 0.69} ${cx + w * 0.59} ${b} ${cx} ${b}` +
    `C${cx - w * 0.59} ${b} ${cx - w} ${m + (b - m) * 0.69} ${cx - w} ${m}` +
    `C${cx - w} ${t + (m - t) * 0.49} ${cx - w * 0.65} ${t} ${cx} ${t}Z`
  );
};

/**
 * Where everything sits on the chef, in the rig's 240-unit space.
 *
 * @remarks
 * - **Fixed anchors are what make the wardrobe work:** every hat is drawn around
 *   the crown point, every apron around the chest, so any item fits any outfit.
 * - From the design board's `chef-rig.jsx` (front view, direction B).
 */
export const chefGeometry = {
  headPath: headPath(120, 55, 116, 172, 70),
  bodyPath: bodyPath(120, 154, 233, 51),
  crown: [120, 58],
  hatPivotY: 14,
  headPivot: [120, 172],
  rootPivot: [120, 234],
  auraCentre: [120, 128],
  auraRadius: 116,
  eyes: [
    [94, 124, 1],
    [146, 124, 1],
  ],
  eyeCentre: [120, 124],
  browRise: 26,
  mouth: [120, 151],
  cheeks: [
    [78, 146],
    [162, 146],
  ],
  neck: [120, 184],
  shoulders: [
    [78, 188],
    [162, 188],
  ],
  handReach: 24,
  viewBox: { bust: '12 -10 216 216', full: '0 -36 240 276' },
  fullAspect: 276 / 240,
  /** Linear gradient end points `[x1, y1, x2, y2]` per direction, as fractions of the shape. */
  gradientDirection: { down: [0, 0, 0, 1], across: [0, 0, 1, 0], diagonal: [0, 0, 1, 1] },
  /** A radial gradient's default centre and radius. */
  gradientMid: 0.5,
} as const;
