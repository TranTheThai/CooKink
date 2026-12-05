export interface MealPlanRecipeAuthor {
  _id: string;
  name: string;
  avatar: string;
}

export interface MealPlanRecipe {
  _id: string;
  title: string;
  coverImage: string;
  description: string;
  cookingTime: number;
  servings: {
    rawText: string;
    amount: number;
    unit: string;
  };
  likeCount: number;
  author: MealPlanRecipeAuthor | null;
}

export interface MealPlanItem {
  _id: string;
  recipe: MealPlanRecipe;
  order: number;
  addedAt: string;
}

export interface MealPlan {
  _id: string;
  scheduledDate: string; // YYYY-MM-DD
  items: MealPlanItem[];
}

export interface MealPlanOverview {
  range: {
    scope: 'week' | 'month';
    startDate: string;
    endDate: string;
  };
  days: MealPlan[];
}

export interface RecipeMealPlanStatus {
  status: 'NONE' | 'SCHEDULED';
  scheduledDate: string | null;
}
