export interface VariantSemantics {
  danger: string;
  /** Hex alpha of the destructive tint over `surface`; dark needs less so `danger` on it stays AA. */
  dangerLightAlpha: string;
  success: string;
  warning: string;
  starFilled: string;
  overlay: string;
  shadow: string;
  onOverlay: string;
  onSuccess: string;
  onDanger: string;
  likeActive: string;
  overlayLight: string;
  scrim: string;
  gradientSurface: string;
  gradientBorder: string;
}
