import { CharConstants } from '@core/constants';

/** A typed code as the server reads it: capitals, without spaces or dashes. */
export const inviteCodeCharacters = (typed: string): string => typed.replace(/[\s-]/g, CharConstants.empty).toUpperCase();
