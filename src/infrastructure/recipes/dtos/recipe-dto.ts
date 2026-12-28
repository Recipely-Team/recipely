import type { Difficulty } from '@domain/recipes/difficulty';
import type { MediaDto } from '@infrastructure/recipes/media/media-dto';
import type { FocusDto } from '@infrastructure/recipes/media/focus-dto';
import type { ImageCreditDto } from '@infrastructure/recipes/media/image-credit-dto';
import type { IngredientContentDto } from '@infrastructure/recipes/contents/ingredient-content-dto';
import type { NutritionDto } from '@infrastructure/recipes/dtos/nutrition-dto';

// Wire shape returned by the Recipely backend for a single recipe.
// Keep in sync with recipely-backend `application/recipes/dtos/recipe.dto.ts`.
export interface RecipeDto {
  id: string;
  name: string;
  cuisine: string;
  category: string;
  difficulty: Difficulty;
  ingredients: string[];
  instructions: string[];
  prepTimeMinutes: number;
  cookTimeMinutes: number;
  /** Older servers omit it. */
  servings?: number;
  /** Older servers omit it. */
  caloriesPerServing?: number;
  nutrition?: NutritionDto;
  image: string;
  /** The cover's focal point; absent until the backend's focus sweep has found it. */
  imageFocus?: FocusDto;
  /** The cover photo's credit; `null` (or absent, from an older server) when it needs none. */
  imageCredit?: ImageCreditDto | null | undefined;
  /** Where the nutrition figures were looked up: `USDA_FDC`, or `null` when estimated. */
  nutritionSource?: string | null;
  rating: number;
  tags: string[];
  mealType: string[];
  /** Short cooking tips in the viewer's language; absent when the recipe has none. */
  tips?: string[];
  /** One list per instruction: 0-based positions in `ingredients`. Absent when unknown. */
  stepIngredients?: number[][];
  /** What the lines hold; absent when the server could not read them. */
  contents?: IngredientContentDto[];
  ownerId: string;
  /** Older servers omit it. */
  likeCount?: number;
  /** Absent for a guest: the detail route answers without a session. */
  likedByMe?: boolean;
  /** The caller's private note; only on the detail route, and only when they wrote one. */
  myNote?: string;
  /** Older servers omit it. */
  commentCount?: number;
  media?: MediaDto[] | undefined;
  createdAt: string;
  updatedAt: string;
  /** Older servers omit it. */
  viewCount?: number;
  /** Where the text came from: `USER`, `AI`, `IMPORT` or `CURATED`. */
  origin?: string;
  /** The post an import came from. */
  sourceUrl?: string;
  /** The account that posted it, without the '@'. */
  sourceHandle?: string;
  /** Which platform an import came from: `INSTAGRAM`, `TIKTOK`, `FACEBOOK`, `YOUTUBE` or `WEB`. */
  sourcePlatform?: string | null;
  /** Whether a model produced the text — true for a generation AND an import. */
  aiWritten?: boolean;
  /** Absent from a server that predates private saves. */
  isPublished?: boolean;
  moderationStatus: string;
  /** Owner only: what a website import still needs before it can be published. */
  publishBlockers?: string[];
}
