import { AiRecipeDraft } from '../services/aiChat';

export const mapAiDraftToIngredientItems = (draft: AiRecipeDraft) => {
  if (!draft.ingredientItems || !Array.isArray(draft.ingredientItems)) return [];
  
  return draft.ingredientItems.map((item, index) => ({
    id: `ai_ing_${Date.now()}_${index}`,
    rawText: item.rawText,
    type: 'ingredient' as const,
    order: index + 1,
  }));
};

export const mapAiDraftToSteps = (draft: AiRecipeDraft) => {
  if (!draft.steps || !Array.isArray(draft.steps)) return [];
  
  return draft.steps.map((step, index) => ({
    id: `ai_step_${Date.now()}_${index}`,
    text: step.text,
    stepImages: [],
    order: index + 1,
  }));
};
