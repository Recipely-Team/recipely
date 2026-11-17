/**
 * How much of the chef a surface shows.
 *
 * @remarks
 * - **Bust** is the head and shoulders, square — the assistant's launcher, header
 *   and bubbles. **Full** is the whole character, taller than wide — the wardrobe.
 */
export const ChefFrame = {
  Bust: 'bust',
  Full: 'full',
} as const;

export type ChefFrameType = (typeof ChefFrame)[keyof typeof ChefFrame];
