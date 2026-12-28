import { CharConstants, ValueConstants } from '@core/constants';

/** `K7MP4QXR` → `K7MP-4QXR`: two groups are read aloud and typed more easily. The server ignores the dash. */
export const formatInviteCode = (code: string): string => {
  const half = Math.ceil(code.length / ValueConstants.two);
  return [code.slice(ValueConstants.zero, half), code.slice(half)].filter((part) => part.length > ValueConstants.zero).join(CharConstants.dash);
};
