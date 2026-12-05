import { apiRequest } from './api';

export type AiChatHistoryItem = {
  role: 'user' | 'assistant';
  content: string;
};

export type AiAssistPayload = {
  prompt: string;
  screenContext?: {
    screen: string;
    route?: string;
    hints?: Record<string, unknown>;
  };
  history: AiChatHistoryItem[];
};

export type AiRecipeDraft = {
  title: string;
  description?: string;
  cookTimeMin?: number;
  servings?: number;
  ingredientItems?: { rawText: string }[];
  steps?: { text: string }[];
};

export type AIUsage = {
  plan: 'free' | 'premium' | 'admin';
  usedToday: number;
  dailyLimit: number;
  remainingToday: number;
};

export type AiAssistResponse = {
  reply: string;
  type:
    | 'create_recipe'
    | 'suggest_recipe'
    | 'cooking_qa'
    | 'recipe_smart_completion'
    | 'fallback'
    | 'unknown'
    | 'out_of_scope';
  data?: unknown;
  usage?: AIUsage;
};

export const sendAiAssistMessage = async (
  payload: AiAssistPayload,
  token?: string | null
): Promise<AiAssistResponse> => {
  return apiRequest<AiAssistResponse>('/ai/assist', {
    method: 'POST',
    token,
    body: payload,
  });
};
