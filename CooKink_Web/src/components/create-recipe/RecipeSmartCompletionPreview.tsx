import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AlertCircle, Check, Copy, X, Wand2 } from 'lucide-react';
import Button from '../ui/Button';
import type { IngredientListItem, SortableItem } from '../../types/createRecipe';

interface SmartCompletionData {
  fieldsToFill?: {
    title?: string | null;
    description?: string | null;
    cookTimeMin?: number | null;
    servings?: { rawText: string; amount: number | null; unit: string } | null;
  };
  titleSuggestions?: string[];
  captionSuggestions?: string[];
  ingredientItemsToAdd?: Array<{
    type: 'ingredient' | 'section';
    rawText: string;
    amount: number | null;
    amountText: string;
    unit: string;
    ingredientName: string;
  }>;
  stepsToAdd?: Array<{ text: string }>;
  warnings?: string[];
  requiresUserInput?: boolean;
  question?: string | null;
}

interface SmartCompletionPayload {
  type: 'recipe_smart_completion';
  completionTarget: string;
  data: SmartCompletionData;
}

interface Props {
  open: boolean;
  onClose: () => void;
  payload: SmartCompletionPayload | null;
  currentIngredients: IngredientListItem[];
  currentSteps: SortableItem[];
  onApply: (data: SmartCompletionData, completionTarget: string, selectedTitle?: string, replaceMode?: boolean) => void;
}

export default function RecipeSmartCompletionPreview({
  open,
  onClose,
  payload,
  currentIngredients,
  currentSteps,
  onApply,
}: Props) {
  const { t } = useTranslation();
  const [selectedTitle, setSelectedTitle] = useState<string>('');
  const [copiedText, setCopiedText] = useState<string | null>(null);

  const target = payload?.completionTarget || 'full_completion';
  const data = (payload?.data as SmartCompletionData) || (payload as unknown as SmartCompletionData);

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedText(text);
    setTimeout(() => setCopiedText(null), 2000);
  };

  const duplicates = useMemo(() => {
    if (!data) return { ingredients: false, steps: false };
    const hasDuplicateIngredient = data.ingredientItemsToAdd?.some((aiItem) => {
      const aiText = (aiItem.ingredientName || aiItem.rawText || '').toLowerCase().trim();
      return currentIngredients.some((cur) => {
        const curText = ((cur as any).ingredientName || (cur as any).rawText || '').toLowerCase().trim();
        return aiText && curText && (aiText.includes(curText) || curText.includes(aiText));
      });
    });

    const hasDuplicateStep = data.stepsToAdd?.some((aiStep) => {
      const aiText = (aiStep.text || '').toLowerCase().trim();
      return currentSteps.some((cur) => {
        const curText = (cur.text || '').toLowerCase().trim();
        return aiText && curText && (aiText.includes(curText) || curText.includes(aiText));
      });
    });

    return {
      ingredients: !!hasDuplicateIngredient,
      steps: !!hasDuplicateStep,
    };
  }, [data, currentIngredients, currentSteps]);

  if (!open || !payload || !data) return null;

  const isAppendAction = ['ingredients', 'steps', 'full_completion'].includes(target);
  const hasDuplicates = duplicates.ingredients || duplicates.steps;

  const hasExistingIngredients = currentIngredients.length > 1 || (currentIngredients[0] && 'rawText' in currentIngredients[0] && (currentIngredients[0] as any).rawText.trim() !== '');
  const hasExistingSteps = currentSteps.length > 1 || (currentSteps[0] && currentSteps[0].text.trim() !== '');

  return (
    <div
      className="fixed inset-0 z-[120] flex items-start justify-center bg-slate-950/30 px-3 pt-[80px] pb-5 backdrop-blur-[3px] sm:px-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <section className="mt-[80px] flex max-h-[70vh] w-full max-w-[800px] flex-col overflow-hidden rounded-xl bg-white dark:bg-slate-800 shadow-[0_24px_80px_rgba(15,23,42,0.16)] dark:shadow-[0_24px_80px_rgba(0,0,0,0.6)]">
        <header className="relative flex items-center border-b border-slate-200 dark:border-white/10 px-4 py-4 sm:px-6">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-[#8B7CFF] to-[#FF7AC8]">
              <Wand2 size={16} className="text-white" />
            </div>
            <h3 className="text-[18px] font-extrabold tracking-[-0.02em] text-slate-900 dark:text-white">
              CooKink AI gợi ý
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="absolute right-4 top-1/2 -translate-y-1/2 inline-flex h-8 w-8 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-white/10"
          >
            <X size={18} />
          </button>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4 sm:px-6">
          {data.requiresUserInput && data.question && (
            <div className="rounded-xl bg-blue-50 p-4 text-blue-800 dark:bg-blue-900/30 dark:text-blue-200">
              {data.question}
            </div>
          )}

          {!data.requiresUserInput && (
            <div className="space-y-5">
              {/* Duplicate Warning */}
              {hasDuplicates && (
                <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-amber-800 dark:border-amber-500/20 dark:bg-amber-500/10 dark:text-amber-200">
                  <AlertCircle size={18} className="mt-0.5 shrink-0" />
                  <p className="text-[14px] font-medium leading-relaxed">
                    Dữ liệu từ AI có thể trùng lặp với dữ liệu cũ (nguyên liệu hoặc các bước). Bạn
                    có thể chọn nối thêm hoặc thay thế sau khi áp dụng.
                  </p>
                </div>
              )}

              {/* Warnings */}
              {data.warnings && data.warnings.length > 0 && (
                <div className="flex flex-col gap-2 rounded-xl bg-slate-50 p-4 dark:bg-slate-700/50">
                  <p className="text-[13px] font-bold text-slate-700 dark:text-slate-300">
                    Lưu ý từ AI:
                  </p>
                  <ul className="list-inside list-disc space-y-1 text-[13px] text-slate-600 dark:text-slate-400">
                    {data.warnings.map((w, i) => (
                      <li key={i}>{w}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Title Suggestions */}
              {data.titleSuggestions && data.titleSuggestions.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-[14px] font-bold text-slate-900 dark:text-white">Gợi ý tên món</h4>
                  <div className="grid gap-2">
                    {data.titleSuggestions.map((title, i) => (
                      <label
                        key={i}
                        className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3 ${selectedTitle === title
                          ? 'border-primary bg-primary/5 dark:border-primary/50'
                          : 'border-slate-200 dark:border-white/10'
                          }`}
                      >
                        <input
                          type="radio"
                          name="ai-title"
                          value={title}
                          checked={selectedTitle === title}
                          onChange={(e) => setSelectedTitle(e.target.value)}
                          className="h-4 w-4 text-primary focus:ring-primary"
                        />
                        <span className="text-[14px] text-slate-700 dark:text-slate-300">
                          {title}
                        </span>
                      </label>
                    ))}
                  </div>
                </div>
              )}

              {/* Caption Suggestions */}
              {data.captionSuggestions && data.captionSuggestions.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <h4 className="text-[14px] font-bold text-slate-900 dark:text-white">Gợi ý caption đăng bài (chỉ xem/copy)</h4>
                  </div>
                  <div className="grid gap-2">
                    {data.captionSuggestions.map((cap, i) => (
                      <div key={i} className="group relative rounded-xl bg-slate-50 p-3 pr-10 text-[14px] text-slate-700 dark:bg-slate-700/50 dark:text-slate-300">
                        {cap}
                        <button
                          onClick={() => handleCopy(cap)}
                          className="absolute right-2 top-2 rounded-md p-1.5 text-slate-500 opacity-0 transition-all hover:bg-slate-200 hover:text-slate-800 group-hover:opacity-100 dark:text-slate-400 dark:hover:bg-slate-600 dark:hover:text-slate-100"
                          title="Copy caption"
                        >
                          {copiedText === cap ? <Check size={16} className="text-green-500" /> : <Copy size={16} />}
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Fields to fill */}
              {data.fieldsToFill &&
                (data.fieldsToFill.description ||
                  data.fieldsToFill.cookTimeMin ||
                  data.fieldsToFill.servings) && (
                  <div className="space-y-2">
                    <h4 className="text-[14px] font-bold text-slate-900 dark:text-white">Nội dung sẽ điền</h4>
                    <div className="rounded-xl border border-slate-200 bg-white p-3 text-[14px] dark:border-white/10 dark:bg-slate-800">
                      {data.fieldsToFill.description && (
                        <div className="mb-2 flex items-start gap-2">
                          <div className="flex-1">
                            <span className="font-semibold">Mô tả:</span> {data.fieldsToFill.description}
                          </div>
                          <button
                            onClick={() => handleCopy(data.fieldsToFill!.description!)}
                            className="shrink-0 rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-700 dark:hover:text-slate-100 transition-colors"
                            title="Copy mô tả"
                          >
                            {copiedText === data.fieldsToFill.description ? <Check size={16} className="text-green-500" /> : <Copy size={16} />}
                          </button>
                        </div>
                      )}
                      {data.fieldsToFill.cookTimeMin && (
                        <p className="mb-2"><span className="font-semibold">Thời gian nấu:</span> {data.fieldsToFill.cookTimeMin} phút</p>
                      )}
                      {data.fieldsToFill.servings && (
                        <p className="mb-2"><span className="font-semibold">Khẩu phần:</span> {data.fieldsToFill.servings.rawText}</p>
                      )}
                    </div>
                  </div>
                )}

              {/* Ingredients to add */}
              {data.ingredientItemsToAdd && data.ingredientItemsToAdd.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-[14px] font-bold text-slate-900 dark:text-white">
                    {isAppendAction ? 'Nguyên liệu từ AI' : 'Nguyên liệu đề xuất'}
                  </h4>
                  <ul className="list-inside list-disc space-y-1 rounded-xl bg-slate-50 p-3 text-[14px] text-slate-700 dark:bg-slate-700/50 dark:text-slate-300">
                    {data.ingredientItemsToAdd.map((ing, i) => (
                      <li key={i}>{ing.rawText}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Steps to add */}
              {data.stepsToAdd && data.stepsToAdd.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-[14px] font-bold text-slate-900 dark:text-white">
                    {isAppendAction ? 'Các bước nấu từ AI' : 'Các bước nấu đề xuất'}
                  </h4>
                  <div className="space-y-2 rounded-xl bg-slate-50 p-3 text-[14px] text-slate-700 dark:bg-slate-700/50 dark:text-slate-300">
                    {data.stepsToAdd.map((step, i) => (
                      <p key={i}>
                        <span className="font-bold">{i + 1}.</span> {step.text}
                      </p>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        <footer className="flex flex-col-reverse gap-2 border-t border-slate-200 px-4 py-4 dark:border-white/10 sm:flex-row sm:justify-end sm:px-6">
          <Button type="button" variant="outline" onClick={onClose}>
            {t('common.cancel', 'Hủy')}
          </Button>
          {!data.requiresUserInput && target !== 'post_caption' && (
            <>
              <Button
                type="button"
                variant="primary"
                disabled={!!(data.titleSuggestions && data.titleSuggestions.length > 0 && !selectedTitle)}
                onClick={() => onApply(data, target, selectedTitle)}
              >
                Áp dụng gợi ý từ AI
              </Button>
            </>
          )}
        </footer>
      </section>
    </div>
  );
}
