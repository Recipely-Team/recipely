/**
 * **Preference slots** — the named, device-local settings the application persists.
 *
 * @remarks
 * - **Why slots:** application names WHAT it stores; the storage adapter alone owns the
 *   versioned key each slot lives under, so no layer above infrastructure sees a key.
 */
export const PreferenceSlot = {
  Timers: 'timers',
  Language: 'language',
  OnboardingSeen: 'onboardingSeen',
  RemindersChoice: 'remindersChoice',
  FirstOpenAt: 'firstOpenAt',
  /** Until when "Not now" keeps the optional update prompt away (epoch ms). */
  UpdateSnoozedUntil: 'updateSnoozedUntil',
  /** This device's guest id in the games (random UUID), so a guest's progress follows the device. */
  GameGuestId: 'gameGuestId',
  /** How each person using this device eats and what they avoid (JSON by user id). */
  Diets: 'diets',
  PhotoPickNote: 'photoPickNote',
} as const;

export type PreferenceSlotType = (typeof PreferenceSlot)[keyof typeof PreferenceSlot];
