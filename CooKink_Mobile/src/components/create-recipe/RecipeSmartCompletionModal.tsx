import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  ScrollView,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  Keyboard,
  Alert,
  Image,
  ActivityIndicator,
} from 'react-native';
import { X, Sparkles, Send, Bot, User, Check, AlertCircle, FileText, ListOrdered, Salad, Scissors } from 'lucide-react-native';
import { sendAiAssistMessage, AiChatHistoryItem, AiAssistResponse } from '../../services/aiChat';
import Button from '../ui/Button';
import { useSafeAreaInsets, SafeAreaView } from 'react-native-safe-area-context';
import { useAuth } from '../../context/AuthContext';

export type NormalizeSmartCompletionData = {
  title?: string;
  description?: string;
  servings?: string;
  cookTimeMin?: number;
  ingredientItems?: { rawText: string; type: string }[];
  steps?: { text: string }[];
};

interface Props {
  visible: boolean;
  onClose: () => void;
  draftData: any;
  onApply: (data: NormalizeSmartCompletionData, mode: 'append' | 'replace' | 'smart') => void;
}

const AI_RECIPE_ACTIONS = [
  { id: '1', title: 'Hoàn thiện toàn bộ', prompt: 'Hãy hoàn thiện toàn bộ công thức này gồm mô tả, nguyên liệu, thời gian nấu và các bước thực hiện.', icon: Sparkles, color: 'bg-purple-100 dark:bg-purple-500/20', iconColor: '#A855F7' },
  { id: '2', title: 'Viết mô tả', prompt: 'Hãy viết mô tả ngắn gọn, hấp dẫn cho công thức này.', icon: FileText, color: 'bg-blue-100 dark:bg-blue-500/20', iconColor: '#3B82F6' },
  { id: '3', title: 'Thêm nguyên liệu', prompt: 'Hãy gợi ý bổ sung nguyên liệu phù hợp cho công thức này.', icon: Salad, color: 'bg-green-100 dark:bg-green-500/20', iconColor: '#22C55E' },
  { id: '4', title: 'Viết các bước', prompt: 'Hãy viết các bước nấu rõ ràng, dễ làm cho công thức này.', icon: ListOrdered, color: 'bg-amber-100 dark:bg-amber-500/20', iconColor: '#F59E0B' },
  { id: '5', title: 'Rút gọn', prompt: 'Hãy rút gọn công thức này để dễ nấu hơn nhưng vẫn giữ đúng món.', icon: Scissors, color: 'bg-rose-100 dark:bg-rose-500/20', iconColor: '#F43F5E' },
];

export default function RecipeSmartCompletionModal({ visible, onClose, draftData, onApply }: Props) {
  const insets = useSafeAreaInsets();
  const { token } = useAuth();
  
  type SmartCompletionMessage = AiChatHistoryItem & { type?: string; error?: boolean; data?: NormalizeSmartCompletionData };
  const [messages, setMessages] = useState<SmartCompletionMessage[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [completionResult, setCompletionResult] = useState<NormalizeSmartCompletionData | null>(null);
  const scrollViewRef = useRef<ScrollView>(null);
  const textInputRef = useRef<TextInput>(null);

  useEffect(() => {
    if (visible && messages.length === 0) {
      setInput('');
    }
  }, [visible]);

  const handleSelectQuickAction = (prompt: string) => {
    setInput(prompt);
    // Request focus on the input field after a tiny delay
    setTimeout(() => {
      textInputRef.current?.focus();
    }, 50);
  };

  const normalizeSmartCompletionResult = (response: any): NormalizeSmartCompletionData | null => {
    if (!response || response.type !== 'recipe_smart_completion' || !response.data) return null;

    const data = response.data;
    const fields = data.fieldsToFill || {};
    
    return {
      title: fields.title || (data.titleSuggestions && data.titleSuggestions.length > 0 ? data.titleSuggestions[0] : undefined),
      description: fields.description || undefined,
      servings: fields.servings?.rawText || undefined,
      cookTimeMin: fields.cookTimeMin || undefined,
      ingredientItems: data.ingredientItemsToAdd && data.ingredientItemsToAdd.length > 0 
        ? data.ingredientItemsToAdd.map((i: any) => ({ rawText: i.rawText, type: i.type || 'ingredient' })) 
        : undefined,
      steps: data.stepsToAdd && data.stepsToAdd.length > 0 
        ? data.stepsToAdd.map((s: any) => ({ text: s.text })) 
        : undefined,
    };
  };

  const handleSend = async (text: string) => {
    const prompt = text.trim();
    if (!prompt) return;

    Keyboard.dismiss();
    const newHistory = [...messages, { role: 'user', content: prompt } as AiChatHistoryItem];
    setMessages(newHistory);
    setInput('');
    setIsLoading(true);
    setCompletionResult(null);

    setTimeout(() => {
      scrollViewRef.current?.scrollToEnd({ animated: true });
    }, 100);

    try {
      const response = await sendAiAssistMessage(
        {
          prompt,
          screenContext: {
            screen: 'create_recipe',
            route: '/create',
            hints: { draftData },
          },
          history: messages,
        },
        token
      );

      const assistantMsg: SmartCompletionMessage = { 
        role: 'assistant', 
        content: response.reply || '',
        type: response.type,
      };

      if (response.type === 'recipe_smart_completion') {
        const normalized = normalizeSmartCompletionResult(response);
        if (normalized) {
          assistantMsg.data = normalized;
        }
      }
      setMessages([...newHistory, assistantMsg]);
      
      setTimeout(() => {
        scrollViewRef.current?.scrollToEnd({ animated: true });
      }, 100);
      
    } catch (error) {
      console.warn('AI error:', error);
      setMessages([
        ...newHistory,
        { role: 'assistant', content: 'Có lỗi xảy ra khi kết nối với AI. Vui lòng thử lại.', error: true },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSmartApply = (applyData?: NormalizeSmartCompletionData) => {
    if (!applyData) return;

    const hasExistingIngredients = draftData?.ingredientItems?.length > 1 || (draftData?.ingredientItems?.[0] && draftData.ingredientItems[0].rawText?.trim() !== '');
    const hasExistingSteps = draftData?.steps?.length > 1 || (draftData?.steps?.[0] && draftData.steps[0].text?.trim() !== '');
    const hasExistingTitle = !!draftData?.title?.trim();
    const hasExistingDescription = !!draftData?.description?.trim();
    const hasExistingServings = !!draftData?.servings;
    const hasExistingCookTime = !!draftData?.cookTimeMin;
    
    const hasAiIngredients = applyData.ingredientItems && applyData.ingredientItems.length > 0;
    const hasAiSteps = applyData.steps && applyData.steps.length > 0;
    const hasAiTitle = !!applyData.title;
    const hasAiDescription = !!applyData.description;
    const hasAiServings = !!applyData.servings;
    const hasAiCookTime = !!applyData.cookTimeMin;

    const willModifyIngredients = hasExistingIngredients && hasAiIngredients;
    const willModifySteps = hasExistingSteps && hasAiSteps;
    const willModifyTitle = hasExistingTitle && hasAiTitle;
    const willModifyDescription = hasExistingDescription && hasAiDescription;
    const willModifyServings = hasExistingServings && hasAiServings;
    const willModifyCookTime = hasExistingCookTime && hasAiCookTime;

    const willOverwrite = willModifyIngredients || willModifySteps || willModifyTitle || willModifyDescription || willModifyServings || willModifyCookTime;

    if (willOverwrite) {
      Alert.alert(
        'Dữ liệu bị trùng lặp',
        'Có vẻ như một số nội dung AI vừa tạo đã có sẵn trong công thức của bạn. Bạn muốn xử lý như thế nào?',
        [
          { text: 'Thay thế bằng dữ liệu AI', onPress: () => onApply(applyData, 'replace') },
          { text: 'Giữ hiện tại và nối thêm', onPress: () => onApply(applyData, 'append') },
          { text: 'Huỷ bỏ', style: 'destructive' },
        ]
      );
    } else {
      onApply(applyData, 'smart');
    }
  };

  const renderPreview = (data?: NormalizeSmartCompletionData) => {
    if (!data) return null;
    const { title, description, servings, cookTimeMin, ingredientItems, steps } = data;
    
    const hasData = title || description || servings || cookTimeMin || (ingredientItems && ingredientItems.length > 0) || (steps && steps.length > 0);
    
    if (!hasData) return null;

    return (
      <View className="mt-4 bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden">
        <View className="bg-purple-50 dark:bg-purple-900/20 px-4 py-3 border-b border-purple-100 dark:border-purple-800/30 flex-row items-center">
          <Sparkles size={16} color="#8B5CF6" />
          <Text className="ml-2 font-bold text-purple-700 dark:text-purple-300">Bản xem trước hoàn thiện</Text>
        </View>
        <View className="p-4 gap-y-3">
          {title && (
            <View>
              <Text className="text-xs font-bold text-slate-500 uppercase">Tên món</Text>
              <Text className="text-slate-800 dark:text-slate-200 mt-1">{title}</Text>
            </View>
          )}
          {description && (
            <View>
              <Text className="text-xs font-bold text-slate-500 uppercase">Mô tả</Text>
              <Text className="text-slate-800 dark:text-slate-200 mt-1 leading-5" numberOfLines={2}>{description}</Text>
            </View>
          )}
          {(cookTimeMin || servings) && (
            <View className="flex-row gap-4">
              {cookTimeMin && (
                <View>
                  <Text className="text-xs font-bold text-slate-500 uppercase">Thời gian</Text>
                  <Text className="text-slate-800 dark:text-slate-200 mt-1">{cookTimeMin} phút</Text>
                </View>
              )}
              {servings && (
                <View>
                  <Text className="text-xs font-bold text-slate-500 uppercase">Khẩu phần</Text>
                  <Text className="text-slate-800 dark:text-slate-200 mt-1">{servings}</Text>
                </View>
              )}
            </View>
          )}
          {ingredientItems && ingredientItems.length > 0 && (
            <View>
              <Text className="text-xs font-bold text-slate-500 uppercase mb-1">Nguyên liệu</Text>
              <Text className="text-slate-800 dark:text-slate-200 leading-5" numberOfLines={2}>
                {ingredientItems.map(ing => ing.rawText).join(', ')}
              </Text>
            </View>
          )}
          {steps && steps.length > 0 && (
            <View>
              <Text className="text-xs font-bold text-slate-500 uppercase mb-1">Các bước</Text>
              <Text className="text-slate-800 dark:text-slate-200 leading-5" numberOfLines={2}>
                {steps.map((step, i) => `${i + 1}. ${step.text}`).join(' - ')}
              </Text>
            </View>
          )}

          {/* Action Button */}
        <View className="mt-5 border-t border-slate-100 dark:border-slate-700/50 pt-4">
          <Button
            variant="primary"
            onPress={() => handleSmartApply(data)}
            title="Áp dụng gợi ý này"
            className="w-full"
          />
        </View>
        </View>
      </View>
    );
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <KeyboardAvoidingView 
        style={{ flex: 1 }} 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 64 : 20}
      >
        <SafeAreaView edges={['bottom', 'left', 'right']} style={{ flex: 1 }} className="bg-slate-50 dark:bg-slate-950">
          <View className="flex-1 pt-2">
          {/* Header */}
          <View className="flex-row items-center px-4 py-3 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm z-10">
            <View className="flex-1 flex-row items-center">
              <View className="mr-2">
                <Image
                  source={require('../../../assets/ai/circleChatbot.png')}
                  style={{ width: 36, height: 36 }}
                  resizeMode="contain"
                />
              </View>
              <View>
                <Text className="font-bold text-lg text-slate-900 dark:text-white">CooKink AI</Text>
                <Text className="text-xs text-slate-500 dark:text-slate-400">Hoàn thiện công thức hiện tại</Text>
              </View>
            </View>
            <TouchableOpacity onPress={onClose} className="p-2 bg-slate-100 dark:bg-slate-800 rounded-full">
              <X size={20} color="#64748b" />
            </TouchableOpacity>
          </View>

          <ScrollView 
            ref={scrollViewRef}
            className="flex-1 px-4"
            contentContainerStyle={{ paddingVertical: 16 }}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            {messages.length === 0 ? (
              <View className="flex-1 items-center justify-center py-10 mt-10">
                <View className="w-28 h-28 items-center justify-center mb-6 shadow-sm">
                  <Image
                    source={require('../../../assets/ai/chatbot.png')}
                    style={{ width: '100%', height: '100%' }}
                    resizeMode="contain"
                  />
                </View>
                <Text className="text-xl font-bold text-center text-slate-800 dark:text-white mb-2">
                  Hoàn thiện công thức hiện tại
                </Text>
                <Text className="text-center text-slate-500 dark:text-slate-400 mb-8 px-4">
                  Chọn các tuỳ chọn bên dưới hoặc nhập yêu cầu để tôi giúp bạn hoàn thiện công thức này nhé!
                </Text>
                
                <View className="flex-row flex-wrap justify-center gap-3 w-full">
                  {AI_RECIPE_ACTIONS.map((action) => (
                    <TouchableOpacity
                      key={action.id}
                      activeOpacity={0.7}
                      onPress={() => handleSelectQuickAction(action.prompt)}
                      className="bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700 rounded-2xl p-4 w-[47%] shadow-sm"
                    >
                      <View className={`${action.color} w-10 h-10 rounded-full items-center justify-center mb-3`}>
                        <action.icon size={20} color={action.iconColor} />
                      </View>
                      <Text className="font-semibold text-slate-800 dark:text-white text-[13px]">
                        {action.title}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            ) : (
              <View className="pb-4">
                {messages.map((msg, i) => {
                  const isUser = msg.role === 'user';
                  if (!isUser && !msg.content && !msg.data) return null;
                  return (
                    <View key={i} className={`w-full mb-4 ${isUser ? 'items-end' : 'items-start'}`}>
                      {!isUser && (
                        <View className="flex-row items-center mb-2 ml-1">
                          <Image 
                            source={require('../../../assets/ai/chatbot.png')} 
                            style={{ width: 48, height: 48, marginRight: 6 }} 
                            resizeMode="contain" 
                          />
                          <Text className="text-[15px] font-bold text-slate-700 dark:text-slate-300">CooKink AI</Text>
                        </View>
                      )}
                      {!!msg.content && (
                        <View className={`max-w-[85%] rounded-2xl px-4 py-3 shadow-sm ${isUser ? 'bg-[#8B5CF6] rounded-tr-sm' : 'bg-white dark:bg-slate-800 rounded-tl-sm border border-slate-100 dark:border-slate-700'}`}>
                          <Text 
                            className={`text-[15px] leading-6 ${isUser ? 'text-white' : 'text-slate-800 dark:text-slate-200'}`}
                          >
                            {msg.content}
                          </Text>
                        </View>
                      )}
                      
                      {!isUser && msg.data && renderPreview(msg.data)}
                    </View>
                  );
                })}
                
                {isLoading && (
                  <View className="w-full mb-4 items-start">
                    <View className="flex-row items-center mb-2 ml-1">
                      <Image 
                        source={require('../../../assets/ai/chatbot.png')} 
                        style={{ width: 48, height: 48, marginRight: 6 }} 
                        resizeMode="contain" 
                      />
                      <Text className="text-[15px] font-bold text-slate-700 dark:text-slate-300">CooKink AI</Text>
                    </View>
                    <View className="bg-white dark:bg-slate-800 rounded-2xl rounded-tl-sm px-4 py-3 border border-slate-100 dark:border-slate-700 shadow-sm flex-row items-center justify-center">
                      <ActivityIndicator size="small" color="#8B5CF6" className="mr-2" />
                      <Text className="text-sm text-slate-500 dark:text-slate-400">AI đang trả lời...</Text>
                    </View>
                  </View>
                )}
                
              </View>
            )}
          </ScrollView>

          {/* Input Area */}
          <View className="px-4 py-3 bg-white dark:bg-slate-900 border-t border-slate-100 dark:border-slate-800" style={{ paddingBottom: Math.max(insets.bottom, 12) }}>
            <View className="flex-row items-end bg-slate-50 dark:bg-slate-800 rounded-3xl border border-slate-200 dark:border-slate-700 pr-2 pl-4 py-1">
              <TextInput
                ref={textInputRef}
                value={input}
                onChangeText={setInput}
                placeholder="Nhập yêu cầu hoàn thiện..."
                placeholderTextColor="#94a3b8"
                multiline
                maxLength={500}
                className="flex-1 max-h-[100px] text-base text-slate-800 dark:text-slate-200 py-2.5"
              />
              <TouchableOpacity
                onPress={() => handleSend(input)}
                disabled={!input.trim() || isLoading}
                className={`w-10 h-10 rounded-full items-center justify-center mb-1 ${input.trim() && !isLoading ? 'bg-purple-600' : 'bg-slate-200 dark:bg-slate-700'}`}
              >
                <Send size={18} color={input.trim() && !isLoading ? '#ffffff' : '#94a3b8'} />
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </SafeAreaView>
    </KeyboardAvoidingView>
    </Modal>
  );
}
