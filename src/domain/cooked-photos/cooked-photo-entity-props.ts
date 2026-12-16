export interface CookedPhotoEntityProps {
  id: string;
  url: string;
  recipeId: string;
  cookId: string;
  cookDisplayName: string;
  cookPhotoUrl: string | null;
  createdAt: Date;
}
