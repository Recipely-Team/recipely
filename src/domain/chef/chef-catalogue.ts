/**
 * Every wardrobe item, per slot, and whether it is free.
 *
 * @remarks
 * - **One list for the app, the backend and the games.** A look is only ever
 *   made of these ids; the drawing for each lives with the renderer.
 * - **`isFree: false` is premium.** Free users can still see every item; picking
 *   a premium one is what opens the paywall.
 * - **The order is the wardrobe's order** — the grid shows items as listed.
 * - **`none` leaves a slot empty** (no glow, bare head with a curl, no apron);
 *   the top is never empty.
 */
export const chefCatalogue = {
  aura: [
    { id: 'none', isFree: true },
    { id: 'sky', isFree: true },
    { id: 'peach', isFree: true },
    { id: 'mint', isFree: true },
    { id: 'lilac', isFree: false },
    { id: 'butter', isFree: false },
    { id: 'rose', isFree: false },
    { id: 'coral', isFree: false },
    { id: 'cobalt', isFree: false },
  ],
  hat: [
    { id: 'none', isFree: true },
    { id: 'toque', isFree: true },
    { id: 'beret', isFree: false },
    { id: 'bandana', isFree: true },
    { id: 'cap', isFree: false },
    { id: 'crown', isFree: false },
    { id: 'party', isFree: false },
  ],
  top: [
    { id: 'jacket', isFree: true },
    { id: 'stripe', isFree: true },
    { id: 'blazer', isFree: false },
    { id: 'polo', isFree: false },
  ],
  apron: [
    { id: 'none', isFree: true },
    { id: 'bib', isFree: true },
    { id: 'denim', isFree: true },
    { id: 'terracotta', isFree: false },
    { id: 'forest', isFree: false },
    { id: 'plum', isFree: false },
    { id: 'sunny', isFree: false },
  ],
  accessory: [
    { id: 'none', isFree: true },
    { id: 'spoon', isFree: true },
    { id: 'bowtie', isFree: true },
    { id: 'whisk', isFree: false },
    { id: 'glasses', isFree: false },
    { id: 'scarf', isFree: false },
    { id: 'mitt', isFree: false },
  ],
} as const;
