import type { PhotoPickNote } from '@presentation/base/photo-pick/photo-pick-note';

/** How to reopen the recipe being edited, and the photos no draft holds yet. */
export type EditorPickTarget = Pick<PhotoPickNote, 'route' | 'subjectId' | 'keptUris'>;
