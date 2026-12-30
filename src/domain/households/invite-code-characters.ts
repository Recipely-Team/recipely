import { Chars } from '@shared-kernel/core';

/** A typed code as the server reads it: capitals, without spaces or dashes. */
export const inviteCodeCharacters = (typed: string): string => typed.replace(/[\s-]/g, Chars.empty).toUpperCase();
