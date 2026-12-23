/**
 * Cubic-bezier control points for animations that need a curve of their own.
 *
 * @remarks
 * - `bannerEnter`: the in-app notification banner's slide-in (the old push banner's curve) — a fast
 *   start and a long, soft landing.
 */
export const easings = {
  bannerEnter: [0.16, 1, 0.3, 1],
} as const;
