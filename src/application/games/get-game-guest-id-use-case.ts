import type { Result } from '@core/result/result';
import { ok } from '@core/result/result-helpers';
import type { Failure } from '@core/failure';
import { PreferenceSlot } from '@domain/storage/preference-slot';
import type { PreferenceStoreInterface } from '@domain/storage/preference-store-interface';

/**
 * This device's guest id in the games, created once. Guests play under it; when they sign in, the
 * game moves the guest's progress to their account. Separate from the device id Recipely keeps, so
 * the games cannot correlate it with anything else.
 */
export class GetGameGuestIdUseCase {
  constructor(
    private readonly prefs: PreferenceStoreInterface,
    private readonly newId: () => string,
  ) {}

  async execute(): Promise<Result<string, Failure>> {
    const saved = await this.prefs.get(PreferenceSlot.GameGuestId);
    if (saved.ok && saved.value !== null) return ok(saved.value);
    const id = this.newId();
    await this.prefs.set(PreferenceSlot.GameGuestId, id);
    return ok(id);
  }
}
