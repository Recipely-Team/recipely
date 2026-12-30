import { Chars, Numbers } from '@shared-kernel/core';

/** `K7MP4QXR` → `K7MP-4QXR`: two groups are read aloud and typed more easily. The server ignores the dash. */
export const formatInviteCode = (code: string): string => {
  const half = Math.ceil(code.length / Numbers.two);
  return [code.slice(Numbers.zero, half), code.slice(half)].filter((part) => part.length > Numbers.zero).join(Chars.dash);
};
