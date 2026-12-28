/** What this session last did to a note, and when. `text` is `null` once it was deleted. */
export interface RecipeNoteEdit {
  readonly text: string | null;
  /** Epoch ms; a recipe fetched later than this has the newer note. */
  readonly at: number;
}
