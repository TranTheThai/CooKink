import React, { createContext, useContext, useState, ReactNode } from 'react';
import { AiAssistResponse, AiRecipeDraft, AIUsage } from '../services/aiChat';

export type ChatMessage = {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  type?: AiAssistResponse['type'];
  data?: any;
  error?: boolean;
};

interface AiChatContextType {
  messages: ChatMessage[];
  addMessage: (msg: ChatMessage) => void;
  setMessages: React.Dispatch<React.SetStateAction<ChatMessage[]>>;
  clearMessages: () => void;
  
  draftRecipe: AiRecipeDraft | null;
  setDraftRecipe: (recipe: AiRecipeDraft | null) => void;
  clearDraft: () => void;
  
  usage: AIUsage | null;
  setUsage: (usage: AIUsage | null) => void;
}

const AiChatContext = createContext<AiChatContextType | undefined>(undefined);

export const AiChatProvider = ({ children }: { children: ReactNode }) => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draftRecipe, setDraftRecipe] = useState<AiRecipeDraft | null>(null);
  const [usage, setUsage] = useState<AIUsage | null>(null);

  const addMessage = (msg: ChatMessage) => {
    setMessages((prev) => [...prev, msg]);
  };

  const clearMessages = () => {
    setMessages([]);
  };

  const clearDraft = () => {
    setDraftRecipe(null);
  };

  return (
    <AiChatContext.Provider
      value={{
        messages,
        addMessage,
        setMessages,
        clearMessages,
        draftRecipe,
        setDraftRecipe,
        clearDraft,
        usage,
        setUsage,
      }}
    >
      {children}
    </AiChatContext.Provider>
  );
};

export const useAiChat = () => {
  const context = useContext(AiChatContext);
  if (!context) {
    throw new Error('useAiChat must be used within an AiChatProvider');
  }
  return context;
};
