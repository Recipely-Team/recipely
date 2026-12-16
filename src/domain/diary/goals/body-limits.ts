/**
 * The people the goals calculation works for. The formula was measured on
 * adults, so nobody under 18 gets a number from it.
 */
export const BodyLimits = {
  ageYears: { min: 18, max: 100 },
  heightCm: { min: 120, max: 230 },
  weightKg: { min: 35, max: 300 },
} as const;
