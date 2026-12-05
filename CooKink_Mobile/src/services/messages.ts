import { apiRequest, ApiError } from './api';

export interface UserPreview {
  _id: string;
  name?: string;
  displayName?: string;
  avatar?: string;
  avatarUrl?: string;
}

export interface MessagePreview {
  _id: string;
  text: string;
  createdAt: string;
  senderId?: string | UserPreview;
}

export interface Conversation {
  _id: string;
  type: 'direct' | 'group';
  participants: UserPreview[];
  lastMessage?: MessagePreview;
  unreadCount: number;
  updatedAt: string;
}

export interface Message {
  _id: string;
  id?: string;
  conversationId: string;
  senderId: string;
  sender?: UserPreview;
  text: string;
  readBy?: any; // ToReadByPayload from backend
  createdAt: string;
  updatedAt: string;
}

export interface PaginatedMessages {
  messages: Message[];
  pagination?: {
    limit: number;
    before: string | null;
    hasMore: boolean;
  };
}

// Defensive unwrap wrapper
const unwrap = (response: any, arrayKey: string) => {
  if (Array.isArray(response)) return response;
  if (response?.data && Array.isArray(response.data)) return response.data;
  if (response?.success && response[arrayKey] && Array.isArray(response[arrayKey])) return response[arrayKey];
  return [];
};

export const listConversations = async (token: string): Promise<Conversation[]> => {
  try {
    const data = await apiRequest<any>('/conversations', {
      headers: { Authorization: `Bearer ${token}` }
    });
    return unwrap(data, 'conversations');
  } catch (error) {
    console.error('Error fetching conversations:', error);
    return [];
  }
};

export const createOrGetDirectConversation = async (token: string, userId: string): Promise<Conversation | null> => {
  try {
    const data = await apiRequest<any>(`/conversations/direct/${userId}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` }
    });
    const conv = unwrap(data, 'conversation') || data?.data || data;
    return conv?._id ? conv as Conversation : null;
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }
    console.error('Error creating/getting direct conversation:', error);
    return null;
  }
};

export const getConversationMessages = async (token: string, conversationId: string, limit = 50, before?: string | null): Promise<PaginatedMessages | null> => {
  try {
    let url = `/conversations/${conversationId}/messages?limit=${limit}`;
    if (before) url += `&before=${encodeURIComponent(before)}`;
    
    const data = await apiRequest<any>(url, {
      headers: { Authorization: `Bearer ${token}` }
    });
    
    const messages = unwrap(data, 'messages');
    
    return {
      messages,
      pagination: data?.pagination || data?.data?.pagination || {
        limit,
        before: null,
        hasMore: false
      }
    };
  } catch (error) {
    console.error('Error fetching conversation messages:', error);
    return null;
  }
};

export const markConversationRead = async (token: string, conversationId: string): Promise<Conversation | null> => {
  try {
    const data = await apiRequest<any>(`/conversations/${conversationId}/read`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${token}` }
    });
    return data?.conversation || data?.data?.conversation || data?.data || null;
  } catch (error) {
    console.error('Error marking conversation read:', error);
    return null;
  }
};
