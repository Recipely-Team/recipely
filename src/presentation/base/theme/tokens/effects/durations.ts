/**
 * Animation lengths, in milliseconds.
 *
 * @remarks
 * Named here rather than typed at the call site for the same reason spacing is:
 * a fade that reads well is a design decision, and one written as `200` in four
 * components drifts to four different fades. These are the perceptual bands —
 * `imageFade` hides an image decode without reading as a delay; longer starts
 * to feel like the app is slow, shorter shows the swap.
 */
export const durations = {
  /** How long the brand splash stays before it fades (`SplashOverlay`). */
  brandSplash: 1400,
  /** The brand splash's fade-out. */
  brandSplashFade: 400,
  /** A launch campaign splash's countdown, once the brand splash has gone. */
  campaignCountdown: 3000,
  /** The campaign splash's elements rising in. */
  campaignRise: 500,
  /** The campaign dialog sliding up. */
  campaignSheetRise: 260,
  /** The campaign overlay and dim fading in. */
  campaignFade: 300,
  /**
   * Pointer-hover lift on a card. Short enough that the card is already up by
   * the time the eye arrives, long enough not to read as a jump.
   */
  hover: 160,
  /** How long an in-app notification banner stays (doubled under a screen reader). */
  bannerVisible: 5000,
  /** The banner sliding in; a long ease-out so it settles softly. */
  bannerEnter: 460,
  /** The banner's opacity rising while it slides in. */
  bannerEnterFade: 280,
  /** The banner leaving, and the stack closing the gap. */
  bannerExit: 200,
  /** A small floating control fading in (the filter FAB). */
  controlReveal: 150,
  /** Cross-fade when a cached or freshly decoded image appears. */
  imageFade: 180,
  /** Collapse / reveal of the scrolling header band. */
  headerCollapse: 220,
  /** A bottom sheet's slide-out; navigate only after it, or the sheet is torn mid-flight. */
  sheetDismiss: 300,
  /**
   * One breath of a waiting pulse. Long enough to read as "alive, not stuck"
   * without pulling the eye back every second of a two-minute wait.
   */
  pulse: 1100,
  /** One sweep of a skeleton shimmer across a placeholder row. */
  shimmer: 1200,
} as const;
