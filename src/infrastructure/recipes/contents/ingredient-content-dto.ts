/** One food the server found in an ingredient line. `kinds` may name kinds this app version does not know. */
export interface IngredientContentDto {
  line: number;
  food: string;
  kinds: string[];
}
