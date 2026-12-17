import { ValueConstants } from '@core/constants';
import { isMissingPageError } from '@presentation/base/widgets/feedback/is-missing-page-error';

const LAST_RELOAD_KEY = 'recipely.missing-page-reload';
/** A second failure this soon is not an old tab, so the error is shown instead of reloading for ever. */
const RELOAD_GAP_MS = 60_000;

/**
 * Reloads the tab when a page's file could not be fetched; answers whether it did.
 *
 * @remarks
 * - **Why.** A deploy replaces the page files, so a tab left open asks for one
 *   that is gone. Only a fresh copy of the site knows the new names.
 * - **Once by itself**, and never offline, where it would cost the reader the
 *   screen they still have. Their own "Try again" always reloads: the failed
 *   file is remembered, so drawing the page again cannot work.
 */
export const reloadForMissingPage = (error: unknown, wasAsked: boolean): boolean => {
  if (!isMissingPageError(error)) return false;
  if (!wasAsked) {
    if (!navigator.onLine) return false;
    try {
      const last = Number(sessionStorage.getItem(LAST_RELOAD_KEY) ?? ValueConstants.zero);
      if (Date.now() - last < RELOAD_GAP_MS) return false;
      sessionStorage.setItem(LAST_RELOAD_KEY, String(Date.now()));
    } catch {
      return false;
    }
  }
  window.location.reload();
  return true;
};
