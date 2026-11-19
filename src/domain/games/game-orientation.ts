/** How the phone is held while a game runs (from the games catalogue). */
export const GameOrientation = {
  Portrait: 'portrait',
  Landscape: 'landscape',
} as const;

export type GameOrientationType = (typeof GameOrientation)[keyof typeof GameOrientation];
