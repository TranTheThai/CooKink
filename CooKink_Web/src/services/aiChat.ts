import api from '../api/client';
import i18n from '../i18n';

export type AIChatScreenKey =
  | 'general'
  | 'search'
  | 'recipe_detail'
  | 'create_recipe'
  | 'saved_recipes'
  | 'create_post'
  | 'post_detail';

export interface AIChatScreenContext {
  screen: AIChatScreenKey;
  route?: string;
  hints?: Record<string, any>;
}

export interface AIChatHistoryItem {
  role: 'user' | 'assistant';
  content: string;
}

export type AIChatReplyType =
  | 'create_recipe'
  | 'suggest_recipe'
  | 'cooking_qa'
  | 'recipe_smart_completion'
  | 'fallback'
  | 'unknown';

export interface AIUsage {
  plan: 'free' | 'premium' | 'admin';
  usedToday: number;
  dailyLimit: number;
  remainingToday: number;
}

export type AIChatReplyPayload = {
  reply: string;
  type: AIChatReplyType;
  data?: unknown;
  usage?: AIUsage;
};

interface AssistAIInput {
  prompt: string;
  screenContext?: AIChatScreenContext | null;
  history?: AIChatHistoryItem[];
  token?: string | null;
}

const buildFallbackReply = (prompt: string, screenContext?: AIChatScreenContext | null) => {
  const screenLabel = screenContext?.screen || 'general';
  return i18n.t('ai.service.fallbackReply', { screenLabel, prompt });
};

export const assistAI = async ({ prompt, screenContext, history = [], token }: AssistAIInput) => {
  try {
    const response = await api.post(
      '/ai/assist',
      {
        prompt,
        screenContext,
        history,
      },
      {
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      },
    );
    const reply = response?.data?.reply;
    const type = response?.data?.type;
    const data = response?.data?.data;
    const usage = response?.data?.usage;
    
    if ((typeof reply === 'string' && reply.trim().length > 0) || (type && type !== 'fallback' && type !== 'unknown')) {
      return { reply: typeof reply === 'string' ? reply.trim() : '', type: type || 'unknown', data, usage } as AIChatReplyPayload;
    }
  } catch (err: any) {
    if (err.response?.status === 401 || err.response?.status === 403) {
      throw err;
    }
    // Fallback handled below to keep UX usable when AI backend is not ready.
  }

  return {
    reply: buildFallbackReply(prompt, screenContext),
    type: 'fallback',
  } as AIChatReplyPayload;
};
