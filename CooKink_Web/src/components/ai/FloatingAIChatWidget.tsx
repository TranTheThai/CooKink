import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Send, Sparkles, Maximize2, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAIChat } from '../../context/AIChatContext';
import { useAuth } from '../../context/AuthContext';
import Button from '../ui/Button';
import CircleChatbotImg from '../../assets/ai/circleChatbot.png';
import ChatbotImg from '../../assets/ai/chatbot.png';

type DraftIngredientDisplay = {
  name: string;
  amount: string;
};

type DraftIngredientItem = {
  id?: string;
  type?: 'section' | 'ingredient';
  title?: string;
  rawText?: string;
  amount?: number | null;
  amountText?: string;
  unit?: string;
  ingredientName?: string;
  parsed?: boolean;
  order?: number;
};

type DraftStep = {
  text: string;
  order: number;
  imageUrl: string;
};

type NormalizedRecipeDraft = {
  title: string;
  description: string;
  servings: number | null;
  cookTimeMin: number | null;
  cookTimeMinutes: number | null;
  ingredients: DraftIngredientDisplay[];
  ingredientItems: DraftIngredientItem[];
  steps: DraftStep[];
};

const toTrimmedString = (value: unknown) => (typeof value === 'string' ? value.trim() : '');
const toFiniteNumberOrNull = (value: unknown) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
};

const normalizeRecipeDraft = (value: unknown): NormalizedRecipeDraft | null => {
  if (!value || typeof value !== 'object') return null;
  const source = value as {
    title?: unknown;
    description?: unknown;
    servings?: unknown;
    cookTimeMin?: unknown;
    cookTimeMinutes?: unknown;
    ingredients?: unknown;
    ingredientItems?: unknown;
    steps?: unknown;
  };

  const ingredientItems = Array.isArray(source.ingredientItems)
    ? source.ingredientItems.filter((item): item is DraftIngredientItem =>
        Boolean(item && typeof item === 'object'),
      )
    : [];

  const ingredientsFromRecipeSchema = ingredientItems
    .filter((item) => item.type === 'ingredient')
    .map((item) => ({
      name: toTrimmedString(item.ingredientName || item.rawText),
      amount: toTrimmedString(item.amountText || item.rawText),
    }))
    .filter((item) => item.name || item.amount);

  const ingredientsFromLegacySchema = Array.isArray(source.ingredients)
    ? source.ingredients
        .map((item) => {
          if (!item || typeof item !== 'object') return null;
          const entry = item as { name?: unknown; amount?: unknown };
          return {
            name: toTrimmedString(entry.name),
            amount: toTrimmedString(entry.amount),
          };
        })
        .filter((item): item is DraftIngredientDisplay =>
          Boolean(item && (item.name || item.amount)),
        )
    : [];

  const normalizedSteps = Array.isArray(source.steps)
    ? source.steps
        .map((step, index) => {
          if (typeof step === 'string') {
            const text = step.trim();
            return text ? { text, order: index + 1, imageUrl: '' } : null;
          }
          if (!step || typeof step !== 'object') return null;
          const entry = step as { text?: unknown; order?: unknown; imageUrl?: unknown };
          const text = toTrimmedString(entry.text);
          if (!text) return null;
          return {
            text,
            order: toFiniteNumberOrNull(entry.order) ?? index + 1,
            imageUrl: toTrimmedString(entry.imageUrl),
          };
        })
        .filter((step): step is DraftStep => Boolean(step))
    : [];

  return {
    title: toTrimmedString(source.title),
    description: toTrimmedString(source.description),
    servings: toFiniteNumberOrNull(source.servings),
    cookTimeMin: toFiniteNumberOrNull(source.cookTimeMin),
    cookTimeMinutes:
      toFiniteNumberOrNull(source.cookTimeMin) ?? toFiniteNumberOrNull(source.cookTimeMinutes),
    ingredients:
      ingredientsFromRecipeSchema.length > 0
        ? ingredientsFromRecipeSchema
        : ingredientsFromLegacySchema,
    ingredientItems,
    steps: normalizedSteps,
  };
};

const createDraftFromText = (text: string): NormalizedRecipeDraft => {
  const lines = text.split('\n');
  const steps: DraftStep[] = [];
  const ingredients: DraftIngredientDisplay[] = [];
  let descText = '';

  lines.forEach((line) => {
    const trimmed = line.trim();
    if (!trimmed) return;

    if (/^\d+\.\s/.test(trimmed)) {
      steps.push({ text: trimmed.replace(/^\d+\.\s*/, ''), order: steps.length + 1, imageUrl: '' });
    } else if (/^[-*•]\s/.test(trimmed)) {
      ingredients.push({ name: trimmed.replace(/^[-*•]\s*/, ''), amount: '' });
    } else {
      if (steps.length > 0) {
        steps[steps.length - 1].text += '\n' + trimmed;
      } else {
        descText += (descText ? '\n' : '') + trimmed;
      }
    }
  });

  return {
    title: '',
    description: descText.trim(),
    steps: steps.length > 0 ? steps : [{ text: text.trim(), order: 1, imageUrl: '' }],
    ingredients: ingredients,
    ingredientItems: [],
    servings: null,
    cookTimeMin: null,
    cookTimeMinutes: null,
  };
};

const renderMessageWithBold = (text: string) => {
  const safeText = typeof text === 'string' ? text : '';
  // Replace Markdown list asterisks with bullet character for cleaner UI
  const processedText = safeText.replace(/(^|\n)\*\s/g, '$1• ');

  const segments = processedText.split(/(\*\*[^*]+\*\*)/g).filter(Boolean);

  return segments.map((segment, index) => {
    const boldMatch = segment.match(/^\*\*([^*]+)\*\*$/);
    if (boldMatch) {
      return <strong key={`msg-part-${index}`}>{boldMatch[1]}</strong>;
    }
    return <React.Fragment key={`msg-part-${index}`}>{segment}</React.Fragment>;
  });
};

const formatContextLabel = (screen: string, t: (key: string) => string) => {
  const labels: Record<string, string> = {
    general: t('ai.widget.contextLabels.general'),
    create_recipe: t('ai.widget.contextLabels.createRecipe'),
    edit_recipe: t('ai.widget.contextLabels.editRecipe'),
    recipe_detail: t('ai.widget.contextLabels.recipeDetail'),
    create_post: t('ai.widget.contextLabels.createPost'),
    post_detail: t('ai.widget.contextLabels.postDetail'),
    profile: t('ai.widget.contextLabels.profile'),
    search: t('ai.widget.contextLabels.search'),
    feed: t('ai.widget.contextLabels.feed'),
  };

  if (labels[screen]) return labels[screen];
  return screen.replace(/[_-]+/g, ' ').trim() || t('ai.widget.contextLabels.general');
};

const normalizeMessageText = (text: string) => text.replace(/\s+/g, ' ').trim().toLowerCase();

const FloatingAIChatWidget: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const {
    messages,
    isSending,
    error,
    sendMessage,
    screenContext,
    isWidgetOpen,
    draftMessage,
    usage,
    setWidgetOpen,
    setDraftMessage,
    toggleWidget,
  } = useAIChat();
  const { token } = useAuth();
  const [isExpanded, setIsExpanded] = useState(false);
  const listRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const quickPrompts = useMemo(
    () => [
      t('ai.widget.quickPrompts.recipeWithChickenAndMushrooms'),
      t('ai.widget.quickPrompts.whatToEatToday'),
      t('ai.widget.quickPrompts.quickPho'),
    ],
    [t],
  );
  const contextScreen = screenContext?.screen || 'general';
  const contextLabel = useMemo(() => formatContextLabel(contextScreen, t), [contextScreen, t]);
  const visibleMessages = useMemo(
    () =>
      messages.filter((message, index, source) => {
        if (index === 0) return true;
        const previous = source[index - 1];
        if (message.role !== 'assistant' || previous.role !== 'assistant') return true;
        return normalizeMessageText(message.text) !== normalizeMessageText(previous.text);
      }),
    [messages],
  );

  useEffect(() => {
    if (!isWidgetOpen || !listRef.current) return;
    listRef.current.scrollTop = listRef.current.scrollHeight;
  }, [isWidgetOpen, messages]);

  useEffect(() => {
    if (!isWidgetOpen) return;
    const focusTimer = window.setTimeout(() => {
      inputRef.current?.focus();
    }, 120);

    return () => window.clearTimeout(focusTimer);
  }, [isWidgetOpen]);

  useEffect(() => {
    if (!isWidgetOpen) return;
    const onEscClose = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setWidgetOpen(false);
    };

    window.addEventListener('keydown', onEscClose);
    return () => window.removeEventListener('keydown', onEscClose);
  }, [isWidgetOpen, setWidgetOpen]);

  useEffect(() => {
    if (!isWidgetOpen) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setWidgetOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isWidgetOpen, setWidgetOpen]);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const prompt = draftMessage.trim();
    if (!prompt || isSending) return;
    setDraftMessage('');
    await sendMessage(prompt);
  };

  return (
    <div
      ref={containerRef}
      className="fixed bottom-4 right-4 z-[70] flex flex-col items-end gap-3 sm:bottom-6 sm:right-8"
    >
      {isWidgetOpen && (
        <section
          className={`overflow-hidden rounded-[18px] border border-line bg-surface shadow-[0_20px_42px_rgba(24,38,74,0.22)] transition-all duration-300 ease-in-out ${
            isExpanded ? 'w-[min(92vw,620px)] h-[84vh]' : 'w-[min(92vw,420px)] h-[580px]'
          }`}
        >
          <div className="flex h-full flex-col">
            <header className="flex items-center justify-between border-b border-line bg-soft px-3.5 py-3">
              <div className="min-w-0">
                <div className="inline-flex items-center gap-1.5 text-[14px] font-bold text-ink">
                  <Sparkles size={15} className="text-primary" />
                  {t('ai.widget.quickAssistant')}
                </div>
                <div className="truncate text-[12px] text-muted">
                  {t('ai.widget.context')}: {contextLabel}
                </div>
              </div>
              <div className="inline-flex items-center gap-1">
                <div className="group relative">
                  <button
                    type="button"
                    onClick={() => setIsExpanded((prev) => !prev)}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-line bg-surface text-muted transition hover:text-ink"
                    aria-label={
                      isExpanded ? t('ai.widget.collapseAssistant') : t('ai.widget.expandAssistant')
                    }
                  >
                    <Maximize2 size={14} />
                  </button>
                  <span className="pointer-events-none absolute -bottom-8 left-1/2 z-10 -translate-x-1/2 whitespace-nowrap rounded-md border border-line bg-surface px-2 py-1 text-[11px] font-semibold text-muted opacity-0 shadow-sm transition-opacity duration-200 group-hover:opacity-100">
                    {isExpanded ? t('ai.widget.collapseTooltip') : t('ai.widget.expandTooltip')}
                  </span>
                </div>
                <div className="group relative">
                  <button
                    type="button"
                    onClick={() => setWidgetOpen(false)}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-line bg-surface text-muted transition hover:text-ink"
                    aria-label={t('ai.widget.closeQuickChat')}
                  >
                    <X size={14} />
                  </button>
                  <span className="pointer-events-none absolute -bottom-8 left-1/2 z-10 -translate-x-1/2 whitespace-nowrap rounded-md border border-line bg-surface px-2 py-1 text-[11px] font-semibold text-muted opacity-0 shadow-sm transition-opacity duration-200 group-hover:opacity-100">
                    {t('ai.widget.closeTooltip')}
                  </span>
                </div>
              </div>
            </header>

            <div
              ref={listRef}
              className="flex-1 space-y-3 overflow-y-auto overscroll-contain px-3.5 py-4"
            >
              <div className="flex justify-center">
                <span className="rounded-full bg-gray-100 px-3 py-1 text-[11px] font-semibold text-gray-500 dark:bg-white/10 dark:text-[#9db0d4]">
                  {t('ai.widget.today')}
                </span>
              </div>

              {visibleMessages.map((msg) => {
                const isUser = msg.role === 'user';
                const payload = msg.payload;
                const suggestionItems =
                  payload?.type === 'suggest_recipe'
                    ? (
                        payload.data as {
                          dishes?: Array<{
                            name?: string;
                            reason?: string;
                            cookTimeMinutes?: number;
                            mainIngredients?: string[];
                          }>;
                        }
                      )?.dishes || []
                    : [];
                const recipeDraft =
                  payload?.type === 'create_recipe'
                    ? normalizeRecipeDraft(
                        (payload.data as { recipe?: unknown } | undefined)?.recipe,
                      )
                    : null;
                const smartCompletionData =
                  payload?.type === 'recipe_smart_completion' ? payload : null;
                return (
                  <div key={msg.id} className={`flex ${isUser ? 'justify-end' : 'justify-start'} mb-3`}>
                    {!isUser && (
                      <div className="mr-2 flex shrink-0 flex-col items-center mt-1">
                        <img 
                          src={ChatbotImg} 
                          alt="AI Avatar" 
                          className="h-12 w-12 object-contain" 
                        />
                      </div>
                    )}
                    <div className="max-w-[92%]">
                      {msg.text && (
                        <div
                          className={`inline-block w-fit break-words whitespace-pre-wrap rounded-2xl px-3.5 py-2.5 text-[14px] leading-relaxed shadow-sm ${
                            isUser
                              ? 'rounded-br-sm bg-gradient-to-r from-[#3ba4ff] to-[#6c63ff] text-white shadow-[0_10px_18px_rgba(99,102,241,0.24)]'
                              : 'rounded-bl-sm bg-[#f2f4fa] text-[#1f2937] dark:bg-[#1f2a40] dark:text-[#e7ecf8]'
                          }`}
                        >
                          {renderMessageWithBold(msg.text)}
                          {!isUser &&
                            !recipeDraft &&
                            !smartCompletionData &&
                            msg.payload?.type === 'create_recipe' &&
                            msg.text.length > 100 && (
                              <div className="mt-3.5 border-t border-[rgba(0,0,0,0.06)] pt-3.5 dark:border-[rgba(255,255,255,0.06)]">
                                <p className="mb-2.5 text-[13px] font-medium text-[#4b5563] dark:text-[#9badcf]">
                                  {t(
                                    'ai.widget.quickCreatePrompt',
                                    'Bạn có muốn tạo món nhanh với công thức này không?',
                                  )}
                                </p>
                                <div className="flex justify-start">
                                  <Button
                                    variant="primary"
                                    type="button"
                                    onClick={() => {
                                      const draft = createDraftFromText(msg.text);
                                      navigate('/recipes/new', {
                                        state: { aiRecipeDraft: draft },
                                      });
                                      setWidgetOpen(false);
                                    }}
                                    className="w-full !h-[36px] !rounded-[10px] !px-4 !text-[13px] sm:w-auto"
                                  >
                                    <Sparkles size={14} />
                                    {t('ai.widget.applyRecipe', 'Áp dụng tạo công thức')}
                                  </Button>
                                </div>
                              </div>
                            )}
                        </div>
                      )}

                      {!isUser && recipeDraft && (
                        <div className="mt-2 rounded-[14px] border border-line bg-white px-3 py-2 text-[12px] text-ink dark:bg-[#121b2f]">
                          <div className="text-[13px] font-bold text-ink">
                            {recipeDraft.title || t('ai.widget.suggestedRecipeTitle')}
                          </div>
                          {recipeDraft.description && (
                            <div className="mt-1 text-[12px] text-muted">
                              {recipeDraft.description}
                            </div>
                          )}
                          <div className="mt-2 flex flex-wrap gap-2 text-[11px] text-muted">
                            {recipeDraft.cookTimeMinutes ? (
                              <span>
                                {t('ai.widget.cookTimeMinutes', {
                                  minutes: recipeDraft.cookTimeMinutes,
                                })}
                              </span>
                            ) : null}
                            {recipeDraft.servings ? (
                              <span>
                                {t('ai.widget.servingsPortions', {
                                  servings: recipeDraft.servings,
                                })}
                              </span>
                            ) : null}
                          </div>
                          {Array.isArray(recipeDraft.ingredients) &&
                            recipeDraft.ingredients.length > 0 && (
                              <ul className="mt-2 list-disc pl-4 text-[12px] text-ink">
                                {recipeDraft.ingredients.slice(0, 4).map((item, index) => (
                                  <li key={`${item.name}-${index}`}>
                                    {item.name}
                                    {item.amount ? ` - ${item.amount}` : ''}
                                  </li>
                                ))}
                              </ul>
                            )}
                          <Button
                            variant="primary"
                            type="button"
                            onClick={() => {
                              navigate('/recipes/new', {
                                state: { aiRecipeDraft: recipeDraft },
                              });
                              setWidgetOpen(false);
                            }}
                            className="mt-3 w-full !h-[38px] !rounded-[10px] !text-[13px]"
                          >
                            {t('ai.widget.applyRecipe')}
                          </Button>
                        </div>
                      )}
                      {!isUser && suggestionItems.length > 0 && (
                        <div className="mt-2 grid gap-2">
                          {suggestionItems.slice(0, 3).map((item, index) => (
                            <div
                              key={`${item.name || 'dish'}-${index}`}
                              onClick={() => {
                                const text = `Tạo công thức ${item.name || ''}`;
                                setDraftMessage(text);
                                setTimeout(() => {
                                  if (inputRef.current) {
                                    inputRef.current.focus();
                                    inputRef.current.setSelectionRange(text.length, text.length);
                                  }
                                }, 50);
                              }}
                              className="cursor-pointer rounded-[14px] border border-line bg-white px-3 py-2 text-[12px] text-ink transition hover:bg-gray-50 dark:bg-[#121b2f] dark:hover:bg-[#1a2540]"
                            >
                              <div className="text-[13px] font-bold text-ink">
                                {item.name || t('ai.widget.suggestedDishTitle')}
                              </div>
                              {item.reason && (
                                <div className="mt-1 text-[12px] text-muted">{item.reason}</div>
                              )}
                              <div className="mb-2 mt-2 flex flex-wrap gap-2 text-[11px] text-muted">
                                {item.cookTimeMinutes ? (
                                  <span>
                                    {t('ai.widget.cookTimeMinutes', {
                                      minutes: item.cookTimeMinutes,
                                    })}
                                  </span>
                                ) : null}
                                {Array.isArray(item.mainIngredients) &&
                                item.mainIngredients.length > 0 ? (
                                  <span>{item.mainIngredients.slice(0, 3).join(', ')}</span>
                                ) : null}
                              </div>
                              <div className="mt-1">
                                <Button
                                  variant="outline"
                                  type="button"
                                  className="w-full !h-[32px] !rounded-[8px] !text-[12px]"
                                >
                                  Tạo công thức này
                                </Button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                      {!isUser &&
                        smartCompletionData &&
                        (() => {
                          const compData = (smartCompletionData.data as any) || smartCompletionData;
                          return (
                            <div className="mt-2 rounded-[14px] border border-line bg-white px-3 py-2 text-[12px] text-ink dark:bg-[#121b2f]">
                              {compData?.requiresUserInput && compData?.question ? (
                                <div className="text-[13px] font-medium text-[#4b5563] dark:text-[#9badcf]">
                                  {compData.question}
                                </div>
                              ) : (
                                <>
                                  <div className="text-[13px] font-bold text-ink">
                                    {compData?.titleSuggestions?.[0] || 'Đã hoàn thiện nội dung'}
                                  </div>
                                  {compData?.fieldsToFill?.description && (
                                    <div className="mt-1 text-[12px] text-muted line-clamp-2">
                                      {compData.fieldsToFill.description}
                                    </div>
                                  )}
                                  <div className="mt-1.5 flex flex-wrap gap-2 text-[11px] font-medium text-[#7c879c] dark:text-[#92a2bf]">
                                    {compData?.ingredientItemsToAdd?.length > 0 && (
                                      <span className="rounded-md bg-slate-100 px-2 py-0.5 dark:bg-slate-800/50">
                                        {compData.ingredientItemsToAdd.length} nguyên liệu
                                      </span>
                                    )}
                                    {compData?.stepsToAdd?.length > 0 && (
                                      <span className="rounded-md bg-slate-100 px-2 py-0.5 dark:bg-slate-800/50">
                                        {compData.stepsToAdd.length} bước nấu
                                      </span>
                                    )}
                                  </div>
                                  {compData?.ingredientItemsToAdd?.length > 0 && (
                                    <div className="mt-2 text-[11px] text-muted line-clamp-2">
                                      <span className="font-semibold">Nguyên liệu:</span> {compData.ingredientItemsToAdd.map((i: any) => i.rawText || i.ingredientName || '').filter(Boolean).join(', ')}
                                    </div>
                                  )}
                                  {compData?.stepsToAdd?.length > 0 && (
                                    <div className="mt-1 text-[11px] text-muted line-clamp-2">
                                      <span className="font-semibold">Cách làm:</span> {compData.stepsToAdd.map((s: any) => s.text).filter(Boolean).join(' - ')}
                                    </div>
                                  )}
                                  <Button
                                    variant="primary"
                                    type="button"
                                    onClick={() => {
                                      window.dispatchEvent(
                                        new CustomEvent('ai_recipe_smart_completion_apply', {
                                          detail: smartCompletionData,
                                        }),
                                      );
                                    }}
                                    className="mt-3 w-full !h-[38px] !rounded-[10px] !text-[13px]"
                                  >
                                    {t('ai.widget.applySuggestion', 'Áp dụng gợi ý')}
                                  </Button>
                                </>
                              )}
                            </div>
                          );
                        })()}
                      <div
                        className={`mt-1 text-[11px] text-[#7c879c] dark:text-[#92a2bf] ${isUser ? 'text-right' : ''}`}
                      >
                        {msg.createdAt}
                      </div>
                    </div>
                  </div>
                );
              })}
              {isSending && (
                <div className="flex justify-start mb-3">
                  <div className="mr-2 flex shrink-0 flex-col items-center mt-1">
                    <img 
                      src={ChatbotImg} 
                      alt="AI Avatar" 
                      className="h-12 w-12 object-contain" 
                    />
                  </div>
                  <div className="inline-flex rounded-2xl rounded-bl-sm bg-[#f2f4fa] px-3 py-2 text-[13px] text-[#6b7280] dark:bg-[#1f2a40] dark:text-[#9badcf]">
                    {t('ai.chat.aiTyping')}
                  </div>
                </div>
              )}
            </div>

            {error && (
              <div className="px-3.5 pb-2 text-[12px] text-red-600 flex flex-col gap-1.5">
                <span>{error}</span>
                {usage?.plan === 'free' && usage.remainingToday === 0 && (
                  <Button 
                    variant="primary" 
                    onClick={() => { setWidgetOpen(false); navigate('/premium'); }}
                    className="w-fit !h-[28px] !text-[11px] !px-3"
                  >
                    Nâng cấp Premium
                  </Button>
                )}
              </div>
            )}

            <div className="flex flex-wrap gap-2 border-t border-line px-3.5 pb-2 pt-3">
              {quickPrompts.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => {
                    setDraftMessage(prompt);
                    setTimeout(() => {
                      if (inputRef.current) {
                        inputRef.current.focus();
                        inputRef.current.setSelectionRange(prompt.length, prompt.length);
                      }
                    }, 50);
                  }}
                  className="rounded-full border border-[rgba(108,117,240,0.35)] bg-white px-3.5 py-1.5 text-[12px] font-semibold text-[var(--primary-2)] transition hover:bg-[rgba(108,117,240,0.08)] dark:border-[#6f82b8]/65 dark:bg-[#101a2e] dark:text-[#b9c8ee] dark:hover:bg-[#17253f]"
                >
                  {prompt}
                </button>
              ))}
            </div>
            <form onSubmit={handleSubmit} className="px-3.5 pb-3">
              <div className="flex items-center gap-2">
                <div className="flex h-12 w-full items-center rounded-full border border-line bg-gray-100/90 px-4 dark:border-[#556690] dark:bg-[#0f172a]/90">
                  <input
                    ref={inputRef}
                    value={draftMessage}
                    onChange={(event) => setDraftMessage(event.target.value)}
                    placeholder={!token ? "Vui lòng đăng nhập để sử dụng CooKink AI." : t('ai.widget.inputPlaceholder')}
                    disabled={!token || isSending || (usage?.plan === 'free' && usage?.remainingToday === 0)}
                    className="h-full w-full bg-transparent text-[14px] text-ink outline-none placeholder:text-gray-500 dark:placeholder:text-[#7f90b4] disabled:opacity-50"
                  />
                </div>
                <button
                  type="submit"
                  disabled={!token || isSending || draftMessage.trim() === '' || (usage?.plan === 'free' && usage?.remainingToday === 0)}
                  className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[var(--primary)] to-[var(--primary-2)] text-white shadow-[0_10px_22px_rgba(98,117,245,0.3)] transition hover:-translate-y-0.5 disabled:opacity-60 disabled:shadow-none disabled:hover:translate-y-0"
                  aria-label={t('ai.chat.sendMessage')}
                >
                  <Send size={18} />
                </button>
              </div>
              {token && usage?.plan === 'free' && (
                <div className="mt-2 text-center text-[11px] text-[#7c879c] dark:text-[#92a2bf]">
                  Bạn còn {usage.remainingToday}/{usage.dailyLimit} lượt AI hôm nay.
                </div>
              )}
            </form>
          </div>
        </section>
      )}

      <button
        type="button"
        onClick={toggleWidget}
        className="group relative inline-flex items-center gap-2 rounded-full border border-[#8fa8ff]/60 bg-[linear-gradient(135deg,rgba(255,255,255,0.96)_0%,rgba(243,247,255,0.94)_100%)] px-3.5 py-2.5 text-[13px] font-bold text-[#465fcb] shadow-[0_10px_22px_rgba(99,102,241,0.18)] transition-[transform,box-shadow,border-color] duration-250 ease-out hover:-translate-y-0.5 hover:border-[#9eb5ff] hover:shadow-[0_0_0_2px_rgba(158,181,255,0.24),0_14px_28px_rgba(99,102,241,0.24)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#95b4ff]/45 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:border-[#6f82b8]/65 dark:bg-[linear-gradient(135deg,rgba(15,24,42,0.96)_0%,rgba(20,30,52,0.96)_100%)] dark:text-[#c3d4ff] dark:shadow-[0_12px_24px_rgba(2,6,23,0.58)] dark:hover:border-[#90a6e6] dark:hover:shadow-[0_0_0_2px_rgba(144,166,230,0.22),0_16px_30px_rgba(2,6,23,0.66)] dark:focus-visible:ring-[#9db3ff]/45 dark:focus-visible:ring-offset-[#0b1222]"
        aria-label={
          isWidgetOpen ? t('ai.widget.collapseAssistant') : t('ai.widget.expandAssistant')
        }
      >
        <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-r from-[#3ba4ff] to-[#6c63ff] text-white shadow-[0_6px_12px_rgba(99,102,241,0.34)]">
          <img src={CircleChatbotImg} alt="Chatbot" className="h-full w-full object-cover" />
        </span>
        <span>{isWidgetOpen ? t('ai.widget.hideLabel') : t('ai.widget.openLabel')}</span>
        <span
          aria-hidden
          className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-[#22d3ee] shadow-[0_0_0_2px_rgba(255,255,255,0.9),0_0_10px_rgba(34,211,238,0.6)] dark:shadow-[0_0_0_2px_rgba(15,24,42,0.95),0_0_10px_rgba(34,211,238,0.55)]"
        />
      </button>
    </div>
  );
};

export default FloatingAIChatWidget;
