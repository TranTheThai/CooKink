import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Keyboard,
  ScrollView,
  Image,
} from 'react-native';
import { useRouter, Stack } from 'expo-router';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import GradientHeader from '../src/components/layout/GradientHeader';
import { Send, ArrowLeft, Sparkles, ChefHat, Salad, Lightbulb } from 'lucide-react-native';
import { useTheme } from '../src/context/ThemeContext';
import { useAuth } from '../src/context/AuthContext';
import { sendAiAssistMessage, AiAssistPayload, AiChatHistoryItem, AiAssistResponse } from '../src/services/aiChat';
import AIAssistantPremiumCard from '../src/components/premium/AIAssistantPremiumCard';

import { useAiChat, ChatMessage } from '../src/context/AiChatContext';

const QUICK_ACTIONS = [
  { id: '1', title: 'Gợi ý món ăn', prompt: 'Hôm nay nên ăn gì?', icon: ChefHat, color: 'bg-purple-100 dark:bg-purple-500/20', iconColor: '#A855F7', subPrompts: ['Hôm nay ăn gì?', 'Gợi ý mâm cơm gia đình 3 món', 'Các món ăn sáng nhanh gọn'] },
  { id: '2', title: 'Từ nguyên liệu', prompt: 'Tôi có trứng, cà chua và thịt băm. Gợi ý món phù hợp và cách nấu.', icon: Salad, color: 'bg-green-100 dark:bg-green-500/20', iconColor: '#22C55E', subPrompts: ['Tôi có trứng và cà chua. Nấu món gì?', 'Gợi ý các món từ thịt heo', 'Nấu canh gì với sườn non?'] },
  { id: '3', title: 'Mẹo nấu ăn', prompt: 'Làm sao để luộc gà không bị nứt da và chín đều?', icon: Lightbulb, color: 'bg-amber-100 dark:bg-amber-500/20', iconColor: '#F59E0B', subPrompts: ['Cách luộc gà không bị nứt da', 'Mẹo khử mùi tanh của cá', 'Cách bảo quản rau củ tươi lâu'] },
  { id: '4', title: 'Tạo công thức', prompt: 'Tạo cho tôi một công thức món ăn gia đình đơn giản, dưới 30 phút.', icon: Sparkles, color: 'bg-blue-100 dark:bg-blue-500/20', iconColor: '#3B82F6', subPrompts: ['Hướng dẫn làm bánh flan', 'Công thức nấu phở bò', 'Cách làm sườn xào chua ngọt'] },
];

export default function AIScreen() {
  const router = useRouter();
  const { isDark } = useTheme();
  const { token, user } = useAuth();
  const insets = useSafeAreaInsets();
  const flatListRef = useRef<FlatList>(null);

  const { messages, setMessages, setDraftRecipe, usage, setUsage } = useAiChat();
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [expandedActionId, setExpandedActionId] = useState<string | null>(null);
  const textInputRef = useRef<TextInput>(null);

  // Auto scroll to bottom
  useEffect(() => {
    if (messages.length > 0) {
      setTimeout(() => {
        flatListRef.current?.scrollToEnd({ animated: true });
      }, 100);
    }
  }, [messages]);

  const handleSend = async (text: string = input) => {
    const trimmed = text.trim();
    if (!trimmed || isSending) return;

    setInput('');
    Keyboard.dismiss();

    const userMessageId = Date.now().toString();
    const newMessages: ChatMessage[] = [
      ...messages,
      { id: userMessageId, role: 'user', content: trimmed },
    ];
    setMessages(newMessages);
    setIsSending(true);

    try {
      const history: AiChatHistoryItem[] = newMessages
        .map((m) => ({ role: m.role, content: m.content }));

      const payload: AiAssistPayload = {
        prompt: trimmed,
        screenContext: { screen: 'general' },
        history: history.slice(0, -1), // Exclude the current prompt from history
      };

      const res = await sendAiAssistMessage(payload, token);

      if (res.usage) {
        setUsage(res.usage);
      }

      setMessages((prev) => [
        ...prev,
        {
          id: Date.now().toString(),
          role: 'assistant',
          content: res.reply,
          type: res.type,
          data: res.data,
        },
      ]);
    } catch (error: any) {
      console.error('AI Error:', error);
      const errorMessage = error?.data?.message || 'Xin lỗi, đã xảy ra lỗi trong quá trình kết nối với máy chủ AI. Vui lòng thử lại sau.';
      const usageData = error?.data?.usage;
      
      setMessages((prev) => [
        ...prev,
        {
          id: Date.now().toString(),
          role: 'assistant',
          content: errorMessage,
          error: true,
        },
      ]);
      if (usageData) {
        setUsage(usageData);
      }
    } finally {
      setIsSending(false);
    }
  };

  const handleQuickAction = (actionId: string) => {
    setExpandedActionId(prev => prev === actionId ? null : actionId);
  };

  const handleSelectSubPrompt = (text: string) => {
    setInput(text);
    setTimeout(() => {
      textInputRef.current?.focus();
    }, 50);
  };

  const renderIntro = () => {
    return (
      <View className="flex-1 items-center justify-start p-6 pt-10">
        <View className="w-28 h-28 items-center justify-center mb-6 shadow-sm">
          <Image
            source={require('../assets/ai/chatbot.png')}
            style={{ width: '100%', height: '100%' }}
            resizeMode="contain"
          />
        </View>
        <Text className="text-2xl font-bold text-center text-slate-800 dark:text-white mb-2">
          Bạn muốn nấu gì hôm nay?
        </Text>
        <Text className="text-center text-slate-500 dark:text-slate-400 mb-8">
          Hỏi mẹo nấu ăn, gợi ý món từ nguyên liệu, hoặc tạo công thức mới bằng AI.
        </Text>

        <View className="flex-col w-full gap-3">
          <View className="flex-row flex-wrap justify-center gap-3 w-full">
            {QUICK_ACTIONS.map((action) => (
              <TouchableOpacity
                key={action.id}
                activeOpacity={0.7}
                onPress={() => handleQuickAction(action.id)}
                className={`bg-white dark:bg-slate-800 border ${expandedActionId === action.id ? 'border-purple-400 dark:border-purple-500' : 'border-slate-100 dark:border-slate-700'} rounded-2xl p-4 w-[47%] shadow-sm`}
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

          {expandedActionId && (
            <View className="bg-purple-50 dark:bg-slate-800/50 rounded-2xl p-4 mt-2 border border-purple-100 dark:border-slate-700 w-full shadow-sm">
              <Text className="text-sm font-bold text-slate-700 dark:text-slate-300 mb-3">Chọn câu hỏi nhanh:</Text>
              <View className="gap-2">
                {QUICK_ACTIONS.find(a => a.id === expandedActionId)?.subPrompts.map((sub, idx) => (
                  <TouchableOpacity
                    key={idx}
                    onPress={() => handleSelectSubPrompt(sub)}
                    className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-600 rounded-xl px-4 py-3 active:bg-purple-100 dark:active:bg-slate-700"
                  >
                    <Text className="text-slate-800 dark:text-slate-200">{sub}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          )}
        </View>
        <View className="mt-8 mb-4 w-full">
          <AIAssistantPremiumCard user={user} />
        </View>
      </View>
    );
  };

  const renderRecipeDraft = (data: any) => {
    if (!data || !data.recipe) return null;
    const recipe = data.recipe;
    return (
      <View className="mt-3 bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700 rounded-2xl overflow-hidden shadow-sm">
        <View className="bg-purple-50 dark:bg-purple-900/30 px-4 py-3 border-b border-purple-100 dark:border-purple-800/50 flex-row items-center">
          <Sparkles size={16} color="#8B5CF6" />
          <Text className="ml-2 font-bold text-purple-700 dark:text-purple-300">Bản nháp công thức</Text>
        </View>
        <View className="p-4">
          <Text className="text-lg font-bold text-slate-800 dark:text-white mb-2" numberOfLines={2}>{recipe.title}</Text>
          <View className="flex-row items-center gap-4 mb-3">
            <Text className="text-sm text-slate-500 dark:text-slate-400">🕒 {recipe.cookTimeMin} phút</Text>
            <Text className="text-sm text-slate-500 dark:text-slate-400">🍽️ {recipe.servings} người</Text>
          </View>
          <Text className="font-semibold text-slate-700 dark:text-slate-300 mt-2 mb-1">Nguyên liệu ({recipe.ingredientItems?.length || 0}):</Text>
          <Text className="text-sm text-slate-600 dark:text-slate-400" numberOfLines={2}>
            {recipe.ingredientItems?.map((i: any) => i.rawText).join(', ')}
          </Text>
          <TouchableOpacity
            className="mt-4 bg-[#8670ff] active:bg-[#6c54ec] rounded-xl p-3"
            onPress={() => {
              setDraftRecipe(recipe);
              router.push('/create?fromAi=true');
            }}
          >
            <Text className="font-bold text-center text-white">
              Tạo công thức này
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  const renderSuggestions = (data: any) => {
    if (!data || !data.dishes || !Array.isArray(data.dishes)) return null;
    return (
      <View className="mt-3 gap-2">
        {data.dishes.map((dish: any, index: number) => (
          <TouchableOpacity 
            key={index} 
            activeOpacity={0.7}
            onPress={() => {
              setInput(`Tạo công thức ${dish.name}`);
              setTimeout(() => textInputRef.current?.focus(), 50);
            }}
            className="bg-white dark:bg-slate-800 border border-slate-100 dark:border-slate-700 rounded-xl p-3 shadow-sm"
          >
            <Text className="font-bold text-slate-800 dark:text-white text-base" numberOfLines={2}>{dish.name}</Text>
            <Text className="text-sm text-slate-500 dark:text-slate-400 mt-1 mb-2 leading-relaxed" numberOfLines={2}>{dish.reason}</Text>
            <View className="flex-row flex-wrap gap-1 mb-3">
              {dish.mainIngredients?.map((ing: string, idx: number) => (
                <View key={idx} className="bg-slate-100 dark:bg-slate-700 px-2 py-1 rounded-md">
                  <Text className="text-xs text-slate-600 dark:text-slate-300">{ing}</Text>
                </View>
              ))}
            </View>
            <View className="bg-purple-50 dark:bg-purple-900/20 py-2 rounded-lg items-center mt-1">
              <Text className="text-purple-600 dark:text-purple-400 font-semibold text-sm">
                Tạo công thức này
              </Text>
            </View>
          </TouchableOpacity>
        ))}
      </View>
    );
  };

  const renderMessage = ({ item }: { item: ChatMessage }) => {
    const isUser = item.role === 'user';

    return (
      <View className={`w-full mb-4 ${isUser ? 'items-end' : 'items-start'} px-4`}>
        {!isUser && (
          <View className="flex-row items-center mb-2 ml-1">
            <Image 
              source={require('../assets/ai/chatbot.png')} 
              style={{ width: 48, height: 48, marginRight: 6 }} 
              resizeMode="contain" 
            />
            <Text className="text-[15px] font-bold text-slate-700 dark:text-slate-300">CooKink AI</Text>
          </View>
        )}
        <View
          className={`max-w-[85%] rounded-2xl px-4 py-3 ${isUser
            ? 'bg-[#8B5CF6] rounded-tr-sm shadow-sm'
            : item.error
              ? 'bg-red-50 dark:bg-red-900/20 rounded-tl-sm border border-red-100 dark:border-red-800'
              : 'bg-white dark:bg-slate-800 rounded-tl-sm shadow-sm border border-slate-100 dark:border-slate-700'
            }`}
        >
          {item.content ? (
            <Text
              className={`text-[15px] leading-6 ${isUser
                ? 'text-white'
                : item.error
                  ? 'text-red-500 dark:text-red-400'
                  : 'text-slate-800 dark:text-slate-200'
                }`}
              numberOfLines={!isUser && (item.type === 'create_recipe' || item.type === 'suggest_recipe') ? 2 : undefined}
            >
              {item.content}
            </Text>
          ) : null}
          
          {item.error && usage?.plan === 'free' && usage?.remainingToday === 0 && (
             <TouchableOpacity 
               className="mt-3 bg-purple-100 dark:bg-purple-900/30 border border-purple-200 dark:border-purple-800 rounded-xl p-2.5 items-center"
               onPress={() => router.push('/premium')}
             >
               <Text className="text-purple-700 dark:text-purple-300 font-bold text-sm">
                 Nâng cấp Premium ngay
               </Text>
             </TouchableOpacity>
          )}

          {/* Render structured data if available */}
          {!isUser && item.type === 'create_recipe' && renderRecipeDraft(item.data)}
          {!isUser && item.type === 'suggest_recipe' && renderSuggestions(item.data)}
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView className="flex-1 bg-slate-50 dark:bg-slate-950" edges={['bottom', 'left', 'right']}>
      <Stack.Screen options={{ headerShown: false }} />

      <GradientHeader
        title="Trợ lý CooKink AI"
        subtitle="Powered by CooKink - Gemini"
        showBack={true}
        icon={<Sparkles size={18} color={isDark ? "#C4B0FA" : "#8B5CF6"} />}
      />

      {/* Chat Area */}
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {messages.length === 0 ? (
          <ScrollView className="flex-1" contentContainerStyle={{ flexGrow: 1 }}>
            {renderIntro()}
          </ScrollView>
        ) : (
          <FlatList
            ref={flatListRef}
            data={messages}
            keyExtractor={(item) => item.id}
            renderItem={renderMessage}
            contentContainerStyle={{ paddingVertical: 20 }}
            className="flex-1"
            showsVerticalScrollIndicator={false}
            ListFooterComponent={
              isSending ? (
                <View className="w-full mb-4 items-start px-4 mt-2">
                  <View className="flex-row items-center mb-2 ml-1">
                    <Image 
                      source={require('../assets/ai/chatbot.png')} 
                      style={{ width: 48, height: 48, marginRight: 6 }} 
                      resizeMode="contain" 
                    />
                    <Text className="text-[15px] font-bold text-slate-700 dark:text-slate-300">CooKink AI</Text>
                  </View>
                  <View className="max-w-[85%] rounded-2xl px-4 py-3 bg-white dark:bg-slate-800 rounded-tl-sm shadow-sm border border-slate-100 dark:border-slate-700">
                    <View className="flex-row items-center gap-2">
                      <ActivityIndicator size="small" color="#8B5CF6" />
                      <Text className="text-[15px] text-slate-500 dark:text-slate-400 italic">Đang trả lời...</Text>
                    </View>
                  </View>
                </View>
              ) : null
            }
          />
        )}

        {/* Input Area */}
        <View className="px-4 py-3 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800">
          <View className={`flex-row items-end bg-slate-100 dark:bg-slate-800 rounded-3xl p-1 pr-1.5 min-h-[50px] ${!user ? 'opacity-50' : ''}`}>
            <TextInput
              ref={textInputRef}
              value={input}
              onChangeText={setInput}
              placeholder={!user ? "Vui lòng đăng nhập để dùng AI." : isSending ? "AI đang trả lời..." : "Nhập nội dung chat..."}
              placeholderTextColor={isDark ? '#64748B' : '#94A3B8'}
              editable={!!user && !isSending && !(usage?.plan === 'free' && usage?.remainingToday === 0)}
              multiline
              maxLength={500}
              className="flex-1 text-base text-slate-900 dark:text-white px-4 pt-3.5 pb-3 max-h-[120px]"
              style={{ textAlignVertical: 'top' }}
            />
            <TouchableOpacity
              onPress={() => handleSend()}
              disabled={!user || isSending || input.trim() === '' || (usage?.plan === 'free' && usage?.remainingToday === 0)}
              className={`w-10 h-10 rounded-full items-center justify-center mb-1 mr-0.5 ${input.trim() !== '' && !isSending && user
                ? 'bg-[#8B5CF6]'
                : 'bg-slate-300 dark:bg-slate-700'
                }`}
            >
              <Send size={18} color={input.trim() !== '' && !isSending && user ? '#FFF' : (isDark ? '#475569' : '#94A3B8')} style={{ marginLeft: 2 }} />
            </TouchableOpacity>
          </View>
          {user && usage?.plan === 'free' && (
            <Text className="text-center text-xs text-slate-500 dark:text-slate-400 mt-2">
              Bạn còn {usage.remainingToday}/{usage.dailyLimit} lượt AI hôm nay.
            </Text>
          )}
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
