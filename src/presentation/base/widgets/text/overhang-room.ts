import type { ReactNode } from 'react';

/** Only Android needs room for overhanging letters (`overhang-room.android.ts`). */
export const withOverhangRoom = (children: ReactNode): ReactNode => children;
