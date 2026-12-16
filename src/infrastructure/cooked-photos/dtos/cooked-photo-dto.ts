export interface CookedPhotoDto {
  id: string;
  url: string;
  recipeId: string;
  cookId: string;
  cookDisplayName: string;
  cookPhotoUrl: string | null;
  createdAt: string;
}
