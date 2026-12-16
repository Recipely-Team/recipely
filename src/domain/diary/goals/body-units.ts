const CM_PER_INCH = 2.54;
const INCHES_PER_FOOT = 12;
const KG_PER_POUND = 0.45359237;

/** Feet, inches and pounds against the centimetres and kilograms `BodyProfile` works in. */
export const BodyUnits = {
  toCm: (feet: number, inches: number): number => (feet * INCHES_PER_FOOT + inches) * CM_PER_INCH,
  toKg: (pounds: number): number => pounds * KG_PER_POUND,
  toPounds: (kg: number): number => kg / KG_PER_POUND,
  /** Whole inches, so 182.8 cm reads 6 ft 0 in and never 5 ft 12 in. */
  toFeetAndInches: (cm: number): { feet: number; inches: number } => {
    const total = Math.round(cm / CM_PER_INCH);
    return { feet: Math.floor(total / INCHES_PER_FOOT), inches: total % INCHES_PER_FOOT };
  },
} as const;
