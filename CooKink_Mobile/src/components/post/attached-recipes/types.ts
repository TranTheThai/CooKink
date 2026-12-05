import { RecipeItem } from '../../../services/recipes';

export interface AttachedRecipesLayoutProps {
  recipes: RecipeItem[];
  postId?: string;
}
