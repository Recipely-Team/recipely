import type { Failure } from '@core/failure';
import type { Result } from '@core/result/result';
import type { CollectionChoice } from '@domain/collections/collection-choice';
import type { CollectionEntity } from '@domain/collections/collection-entity';
import type { PagedList } from '@application/store/paging/paged-list';
import type { FiledByName } from '@application/collections/filing/filed-by-name';

export interface SaveToStore {
  /** The recipe the sheet is for; `null` when closed. */
  recipeId: string | null;
  isOpen: boolean;
  choices: PagedList<CollectionChoice>;
  /** Collection ids whose tick is on its way. */
  pending: ReadonlySet<string>;
  /** Opens the sheet for a recipe. */
  open: (recipeId: string) => Promise<void>;
  /**
   * Right after a save: opens the sheet when the viewer has a collection to choose (or the
   * read failed — the sheet shows Retry); resolves `false` only when there is none, so the
   * caller offers to make one instead.
   */
  offer: (recipeId: string) => Promise<boolean>;
  loadMore: () => Promise<void>;
  toggle: (collectionId: string) => Promise<Failure | null>;
  /** Makes a collection and files the sheet's recipe in it. */
  createAndFile: (rawName: string) => Promise<Result<CollectionEntity, Failure>>;
  /**
   * Files a recipe in the collection called `rawName` (ignoring case), making it when none is,
   * without opening the sheet. A recipe already in it stays there — never toggled out.
   */
  fileByName: (recipeId: string, rawName: string) => Promise<Result<FiledByName, Failure>>;
  close: () => void;
  clear: () => void;
}
