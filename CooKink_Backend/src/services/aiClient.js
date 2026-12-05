const crypto = require('crypto');
const { computeDifficulty } = require('../utils/recipeDifficulty');
const {
  buildRecipeSmartCompletionPrompt,
  validateRecipeSmartCompletionJson,
} = require('./recipeSmartCompletion.service');

const DEFAULT_FALLBACK_MESSAGE =
  'Xin chào! nội dung này chưa thuộc phạm vi mà mình có thể hỗ trợ. Nội dung CooKink AI hỗ trợ xoay quay về các chủ đề nấu ăn như tạo công thức, gợi ý món ngon hay mẹo vào bếp. Bạn muốn mình hỗ trợ gợi ý món ăn hay tạo công thức mới?';

// --- RATE LIMITING ---
const rateLimitMap = new Map();
const RATE_LIMIT_WINDOW_MS = 60 * 1000;
const MAX_REQUESTS_PER_MINUTE = 5;

const checkRateLimit = (identifier) => {
  const now = Date.now();
  if (!rateLimitMap.has(identifier)) {
    rateLimitMap.set(identifier, { count: 1, resetTime: now + RATE_LIMIT_WINDOW_MS });
    return true;
  }

  const record = rateLimitMap.get(identifier);
  if (now > record.resetTime) {
    rateLimitMap.set(identifier, { count: 1, resetTime: now + RATE_LIMIT_WINDOW_MS });
    return true;
  }

  if (record.count >= MAX_REQUESTS_PER_MINUTE) {
    return false;
  }

  record.count += 1;
  return true;
};

// --- API CLIENTS ---
let OpenAIClient;
let geminiClient;
let openaiClient;

const getOpenAIClient = () => {
  if (!OpenAIClient) {
    OpenAIClient = require('openai');
  }
  return OpenAIClient;
};

const getGeminiClient = () => {
  if (!process.env.GEMINI_API_KEY) return null;
  if (!geminiClient) {
    const OpenAI = getOpenAIClient();
    geminiClient = new OpenAI({
      apiKey: process.env.GEMINI_API_KEY,
      baseURL: 'https://generativelanguage.googleapis.com/v1beta/openai/',
    });
  }
  return geminiClient;
};

const getOpenaiClient = () => {
  if (!process.env.OPENAI_API_KEY) return null;
  if (!openaiClient) {
    const OpenAI = getOpenAIClient();
    openaiClient = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  }
  return openaiClient;
};

const MODEL_GEMINI = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
const MODEL_OPENAI = process.env.OPENAI_MODEL || 'gpt-4o-mini';

// --- HELPERS ---
const sanitizeInput = (text = '') => {
  return text.trim().substring(0, 500);
};

const normalizePrompt = (text = '') => text.toLowerCase().trim();
const hasAnyKeyword = (text, keywords) => keywords.some((keyword) => text.includes(keyword));

const isCookingRelated = (prompt) => {
  const text = normalizePrompt(prompt);
  const cookingKeywords = [
    // Hành động nấu ăn
    'nấu',
    'làm',
    'cách làm',
    'cách nấu',
    'chế biến',
    'sơ chế',
    'chuẩn bị',
    'ướp',
    'tẩm ướp',
    'trộn',
    'nhào',
    'khuấy',
    'đảo',
    'rim',
    'kho',
    'om',
    'hầm',
    'ninh',
    'luộc',
    'hấp',
    'chiên',
    'rán',
    'xào',
    'nướng',
    'áp chảo',
    'rang',
    'quay',
    'rán giòn',
    'chiên giòn',
    'chần',
    'trụng',
    'phi',
    'thắng',
    'đun',
    'đun sôi',
    'đun nhỏ lửa',
    'làm nóng',
    'rã đông',
    'ướp lạnh',
    'làm nguội',
    'bảo quản',
    'cất',
    'để tủ lạnh',
    'để ngoài',
    'hâm nóng',
    'làm lại',
    'ăn kèm',

    // Công thức / món ăn
    'công thức',
    'recipe',
    'món',
    'món ăn',
    'món ngon',
    'món chính',
    'món phụ',
    'món khai vị',
    'món tráng miệng',
    'đồ ăn',
    'thức ăn',
    'bữa ăn',
    'bữa sáng',
    'bữa trưa',
    'bữa tối',
    'ăn sáng',
    'ăn trưa',
    'ăn tối',
    'ăn gì',
    'ăn kiêng',
    'eat clean',
    'healthy',
    'thực đơn',
    'meal plan',
    'khẩu phần',
    'suất ăn',
    'phần ăn',

    // Nguyên liệu / gia vị
    'nguyên liệu',
    'thành phần',
    'gia vị',
    'nêm',
    'nêm nếm',
    'muối',
    'đường',
    'bột ngọt',
    'mì chính',
    'hạt nêm',
    'nước mắm',
    'nước tương',
    'xì dầu',
    'dầu ăn',
    'dầu hào',
    'dầu mè',
    'giấm',
    'mật ong',
    'tiêu',
    'ớt',
    'sa tế',
    'tỏi',
    'hành',
    'hành tím',
    'hành lá',
    'gừng',
    'sả',
    'riềng',
    'nghệ',
    'lá chanh',
    'rau thơm',
    'ngò',
    'mùi tàu',
    'húng quế',
    'rau răm',
    'quế',
    'hồi',
    'bơ',
    'sữa',
    'kem',
    'phô mai',
    'trứng',
    'bột',
    'bột mì',
    'bột gạo',
    'bột năng',
    'bột chiên giòn',
    'men nở',

    // Nhóm thịt / hải sản / đạm
    'thịt',
    'thịt bò',
    'bò',
    'thịt heo',
    'heo',
    'lợn',
    'thịt gà',
    'gà',
    'vịt',
    'ngan',
    'cá',
    'tôm',
    'mực',
    'cua',
    'ghẹ',
    'ốc',
    'sò',
    'nghêu',
    'hến',
    'hải sản',
    'trứng',
    'đậu phụ',
    'đậu hũ',
    'đậu nành',
    'xúc xích',
    'chả',
    'giò',
    'pate',

    // Rau củ quả
    'rau',
    'củ',
    'quả',
    'trái cây',
    'hoa quả',
    'dưa chuột',
    'dưa leo',
    'cà chua',
    'cà rốt',
    'khoai tây',
    'khoai lang',
    'bí đỏ',
    'bí xanh',
    'bầu',
    'mướp',
    'cải',
    'cải thảo',
    'bắp cải',
    'rau muống',
    'rau cải',
    'súp lơ',
    'bông cải',
    'nấm',
    'hành tây',
    'ớt chuông',
    'su su',
    'đậu cô ve',
    'ngô',
    'bắp',
    'chuối',
    'táo',
    'cam',
    'chanh',
    'dứa',
    'thơm',
    'xoài',
    'bơ',
    'dưa hấu',

    // Nhóm món phổ biến
    'cơm',
    'cháo',
    'xôi',
    'bún',
    'phở',
    'mì',
    'miến',
    'hủ tiếu',
    'bánh',
    'bánh mì',
    'bánh ngọt',
    'bánh xèo',
    'bánh cuốn',
    'bánh bao',
    'canh',
    'súp',
    'lẩu',
    'salad',
    'gỏi',
    'nộm',
    'nem',
    'chả giò',
    'cuốn',
    'nước chấm',
    'sốt',
    'sauce',
    'đồ uống',
    'nước ép',
    'sinh tố',
    'trà',
    'cà phê',

    // Trạng thái món ăn / cảm quan
    'mùi',
    'vị',
    'hương vị',
    'độ ngọt',
    'độ mặn',
    'độ chua',
    'độ cay',
    'độ béo',
    'giòn',
    'mềm',
    'dai',
    'bở',
    'khô',
    'ẩm',
    'ngon',
    'dở',
    'đắng',
    'chua',
    'mặn',
    'ngọt',
    'cay',
    'béo',
    'thơm',
    'tanh',
    'khét',
    'cháy',
    'sống',
    'chín',
    'chín tới',
    'tái',
    'ôi',
    'thiu',
    'hỏng',
    'mốc',
    'nhũn',
    'nát',
    'lên men',

    // Thời gian / nhiệt độ / định lượng
    'bao lâu',
    'mấy phút',
    'mấy giờ',
    'thời gian',
    'nhiệt độ',
    'bao nhiêu độ',
    'độ c',
    'lửa nhỏ',
    'lửa vừa',
    'lửa lớn',
    'lửa to',
    'lửa liu riu',
    'gram',
    'gam',
    'kg',
    'kilogram',
    'ml',
    'lít',
    'muỗng',
    'thìa',
    'chén',
    'bát',
    'cốc',
    'nhúm',
    'ít',
    'vừa đủ',

    // Thiết bị / dụng cụ nấu ăn
    'nồi',
    'chảo',
    'bếp',
    'lò nướng',
    'nồi chiên không dầu',
    'nồi cơm điện',
    'nồi áp suất',
    'lò vi sóng',
    'máy xay',
    'máy đánh trứng',
    'dao',
    'thớt',
    'khay nướng',
    'giấy bạc',
    'giấy nến',
    'khuôn bánh',

    // Bảo quản thực phẩm
    'tủ lạnh',
    'ngăn mát',
    'ngăn đá',
    'đông lạnh',
    'rã đông',
    'hạn sử dụng',
    'để được bao lâu',
    'để lâu',
    'bảo quản được bao lâu',
    'có bị hỏng không',
    'lâu hỏng',
    'nhanh hỏng',
    'bị hỏng',
    'bị thiu',
    'bị mốc',
    'bị ôi',
    'còn ăn được không',
    'an toàn thực phẩm',
    'thực phẩm',
    'đồ tươi',
    'rau củ',
    'đồ sống',
    'đồ chín',
    'để qua đêm',
    'qua đêm',
    'hâm lại',
    'ăn lại',

    // Câu hỏi thường gặp khi nấu ăn
    'nên làm gì',
    'làm sao',
    'tại sao',
    'có nên',
    'có cần',
    'có được không',
    'thay bằng gì',
    'thay thế',
    'thiếu nguyên liệu',
    'bị mặn',
    'bị nhạt',
    'bị chua',
    'bị cay',
    'bị khét',
    'bị tanh',
    'khử mùi',
    'khử tanh',
    'làm mềm',
    'làm giòn',
    'làm đặc',
    'làm loãng',
    'chữa mặn',
    'chữa cháy',
    'mẹo nấu ăn',
    'bí quyết',
    'tips',
  ];
  return hasAnyKeyword(text, cookingKeywords);
};

const isGenericCreateRecipePrompt = (text = '') => {
  const normalized = normalizePrompt(text);

  const exactGenericPhrases = [
    'tạo công thức',
    'tạo công thức đi',
    'tạo công thức này',
    'tạo thành công thức',
    'tạo món đi',
    'làm đi',
    'làm món đó đi',
    'nấu món đó đi',
    'cho công thức đi',
    'viết công thức đi',
    'tao cong thuc',
    'tao cong thuc di',
    'tao mon di',
    'lam di',
    'cho cong thuc di',
    'viet cong thuc di',
  ];

  if (exactGenericPhrases.includes(normalized)) return true;

  const hasCreateIntent =
    normalized.includes('tạo công thức') ||
    normalized.includes('tao cong thuc') ||
    normalized.includes('cho công thức') ||
    normalized.includes('viết công thức');

  const hasSpecificDishSignal =
    normalized.length > 28 ||
    normalized.includes('món ') ||
    normalized.includes('gà') ||
    normalized.includes('phở') ||
    normalized.includes('rau') ||
    normalized.includes('cá') ||
    normalized.includes('thịt') ||
    normalized.includes('tôm') ||
    normalized.includes('trứng') ||
    normalized.includes('bò') ||
    normalized.includes('heo') ||
    normalized.includes('vịt') ||
    normalized.includes('cơm') ||
    normalized.includes('bún') ||
    normalized.includes('mì') ||
    normalized.includes('canh') ||
    normalized.includes('xào') ||
    normalized.includes('luộc') ||
    normalized.includes('rán') ||
    normalized.includes('chiên') ||
    normalized.includes('nướng') ||
    normalized.includes('hấp');

  return hasCreateIntent && !hasSpecificDishSignal;
};

const isUsefulCookingContextMessage = (content = '') => {
  const text = normalizePrompt(content);
  if (!text || text.length < 8) return false;

  const genericFollowUps = [
    'tạo công thức',
    'tạo công thức đi',
    'tạo công thức này',
    'tạo thành công thức',
    'cho công thức đi',
    'viết công thức đi',
    'tạo đi',
    'làm đi',
    'làm món đó đi',
    'nấu món đó đi',
    'tiếp',
    'tiếp đi',
    'ok',
    'ừ',
  ];

  if (genericFollowUps.includes(text)) return false;

  return isCookingRelated(content);
};

const getLastCookingUserMessage = (historyMessages = []) => {
  const reversed = [...historyMessages].reverse();

  const found = reversed.find((item) => {
    if (!item || item.role !== 'user') return false;
    return isUsefulCookingContextMessage(item.content || '');
  });

  return found?.content || '';
};

const detectIntent = (prompt, screenContext) => {
  const text = normalizePrompt(prompt);

  const createKeywords = [
    'tạo công thức',
    'tạo món',
    'làm món',
    'nấu món',
    'với nguyên liệu',
    'từ nguyên liệu',
    'tao cong thuc',
    'tao mon',
    'lam mon',
    'nau mon',
    'voi nguyen lieu',
    'tu nguyen lieu',
  ];

  const suggestKeywords = [
    'hôm nay nên ăn gì',
    'gợi ý món',
    'ăn gì',
    'món gì',
    'thực đơn',
    'goi y mon',
    'hom nay nen an gi',
    'an gi',
    'mon gi',
    'thuc don',
  ];

  if (screenContext?.hints?.draftData) {
    const draftKeywords = [
      'hoàn thiện',
      'caption',
      'mô tả',
      'tiêu đề',
      'tên món',
      'nguyên liệu',
      'bước',
      'công thức',
    ];
    const isRelated = isCookingRelated(text) || hasAnyKeyword(text, draftKeywords);

    if (!isRelated) {
      return 'out_of_scope';
    }

    const smartCompletionKeywords = [
      'viết',
      'gợi ý',
      'tạo',
      'thêm',
      'điền',
      'đề xuất',
      ...draftKeywords,
    ];
    if (hasAnyKeyword(text, smartCompletionKeywords)) {
      return 'recipe_smart_completion';
    }
    // If not matching explicit fill commands, assume it's QA based on the draft context
    return 'cooking_qa';
  }

  if (hasAnyKeyword(text, createKeywords)) return 'create_recipe';
  if (hasAnyKeyword(text, suggestKeywords)) return 'suggest_recipe';
  if (isCookingRelated(text)) return 'cooking_qa';

  return 'out_of_scope';
};

const extractIngredients = (text) => {
  const regex = /nguyên liệu\s*:\s*(.*)/i;
  const match = text.match(regex);
  if (match && match[1]) {
    return match[1]
      .split(',')
      .map((item) => item.trim())
      .filter((item) => item.length > 0);
  }
  return [];
};

const toHistoryMessages = (history = []) =>
  history
    .filter((item) => item && typeof item.content === 'string')
    .slice(-8)
    .map((item) => ({ role: item.role, content: item.content }));

const parseJsonPayload = (text) => {
  if (!text) return null;
  // Remove markdown JSON block wrappers if they exist
  let cleanText = text
    .replace(/```json\n?/g, '')
    .replace(/```\n?/g, '')
    .trim();

  const startIndex = cleanText.indexOf('{');
  const endIndex = cleanText.lastIndexOf('}');

  if (startIndex === -1 || endIndex === -1) return null;

  try {
    return JSON.parse(cleanText.substring(startIndex, endIndex + 1));
  } catch (error) {
    console.error('JSON parse error:', error);
    return null;
  }
};

// --- AI CALLING WITH FALLBACK ---
const callAiWithFallback = async ({ system, messages, temperature = 0.4, timeoutMs = 30000 }) => {
  const finalMessages = system ? [{ role: 'system', content: system }, ...messages] : messages;

  // Try Gemini
  const gemini = getGeminiClient();
  if (gemini) {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

      const completion = await gemini.chat.completions.create(
        { model: MODEL_GEMINI, messages: finalMessages, temperature },
        { signal: controller.signal },
      );
      clearTimeout(timeoutId);
      if (completion?.choices?.[0]?.message?.content) {
        return completion.choices[0].message.content;
      }
    } catch (error) {
      console.warn('Gemini call failed or timed out:', error.message);
    }
  }

  // Try OpenAI Fallback
  const openai = getOpenaiClient();
  if (openai) {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

      const completion = await openai.chat.completions.create(
        { model: MODEL_OPENAI, messages: finalMessages, temperature },
        { signal: controller.signal },
      );
      clearTimeout(timeoutId);
      if (completion?.choices?.[0]?.message?.content) {
        return completion.choices[0].message.content;
      }
    } catch (error) {
      console.warn('OpenAI fallback failed or timed out:', error.message);
    }
  }

  throw new Error('AI_UNAVAILABLE');
};

// --- PROMPTS ---
const getStrictJsonPrompt = () => `
OUTPUT RULES:
- JSON ONLY
- NO markdown
- NO explanation
- NO text outside JSON

FORMAT:
{
  "title": "string",
  "description": "string",
  "servings": 2,
  "cookTimeMin": 25,
  "ingredients": [
    {
      "rawText": "2 quả trứng",
      "amount": 2,
      "unit": "quả",
      "ingredientName": "trứng"
    }
  ],
  "steps": [
    { "text": "string" },
    { "text": "string" }
  ],
  "tags": ["string"]
}
`;

const buildCreatePrompt = (prompt, ingredients) => {
  let basePrompt = `Bạn là một đầu bếp chuyên nghiệp tại Việt Nam.\n`;

  if (ingredients && ingredients.length > 0) {
    basePrompt += `Yêu cầu của người dùng: "${prompt}". Create a cooking recipe using these ingredients: ${ingredients.join(', ')}\n`;
  } else {
    basePrompt += `Yêu cầu của người dùng: "${prompt}". Create a cooking recipe based on the user's request. If the request is generic, create a simple, easy-to-cook Vietnamese recipe.\n`;
  }

  basePrompt += `
YÊU CẦU BẮT BUỘC:
- Món ăn phải thực tế, có thể nấu được
- Phổ biến tại Việt Nam
- Ít nhất 1 nguyên liệu
- Ít nhất 2 bước nấu

DATA CONSTRAINTS:
- "servings", "cookTimeMin" must be NUMBER
- "cookTimeMin" is the total minutes needed to complete the dish
- "amount" must be NUMBER or null
- "ingredientName" must NOT be empty
`;
  return basePrompt + getStrictJsonPrompt();
};

const validateRecipeJson = (data) => {
  if (!data || typeof data !== 'object') return false;
  if (!data.title) return false;
  if (!Array.isArray(data.ingredients) || data.ingredients.length === 0) return false;
  if (!Array.isArray(data.steps) || data.steps.length < 2) return false;
  if (typeof data.servings !== 'number') return false;
  if (typeof data.cookTimeMin !== 'number') return false;
  return true;
};

const buildQaPrompt = (message, screenContext) => {
  let contextStr = '';
  if (screenContext?.hints?.draftData) {
    const draft = screenContext.hints.draftData;
    contextStr = `
Ngữ cảnh: Người dùng đang tạo/chỉnh sửa công thức nấu ăn. Thông tin công thức hiện tại:
- Tiêu đề: ${draft.title || 'Chưa có'}
- Khẩu phần: ${draft.servings || 'Chưa rõ'}
- Thời gian nấu: ${draft.cookTimeMin || 'Chưa rõ'} phút
- Nguyên liệu: ${JSON.stringify((draft.ingredientItems || []).map((i) => i.rawText))}
- Các bước nấu: ${JSON.stringify((draft.steps || []).map((s) => s.text))}
`;
  }

  return `
Bạn là trợ lý nấu ăn của CooKink.
${contextStr}
Trả lời câu hỏi sau một cách rõ ràng, ngắn gọn, dễ hiểu:

${message}

YÊU CẦU:
- Chỉ trả lời trong lĩnh vực nấu ăn
- Trả lời đúng trọng tâm, không lan man
- Dựa vào ngữ cảnh hiện tại (nếu có) để trả lời chính xác nhất.
- Có thể đưa mẹo nhỏ nếu phù hợp

QUY TẮC:
- Không trả lời ngoài lĩnh vực nấu ăn
- Không đề cập chính trị, y học, giáo dục và các lĩnh vực khác
`;
};

// --- MAIN HANDLER ---
const buildSuggestPrompt = (message) => `
Bạn là trợ lý nấu ăn của CooKink.

Yêu cầu: Gợi ý 3-5 món ăn phù hợp với nhu cầu người dùng.
Mô tả người dùng: "${message}".

Trả về đúng JSON theo cấu trúc:
{
  "dishes": [
    {
      "name": "",
      "reason": "",
      "cookTimeMinutes": 25,
      "mainIngredients": ["", ""]
    }
  ]
}
`;

const generateCookingHelp = async ({ prompt, screenContext, history, user, ip }) => {
  // 1. Security & Sanitization
  const identifier = user?.id || ip || 'unknown';
  if (!checkRateLimit(identifier)) {
    return {
      reply: 'Bạn đang thao tác quá nhanh. Vui lòng thử lại sau ít phút.',
      type: 'fallback',
      error: 'RATE_LIMIT_EXCEEDED',
    };
  }

  const cleanPrompt = sanitizeInput(prompt);
  if (!cleanPrompt) {
    return { reply: DEFAULT_FALLBACK_MESSAGE, type: 'fallback' };
  }

  // 2. Intent Detection
  const intent = detectIntent(cleanPrompt, screenContext);
  const historyMessages = toHistoryMessages(history);

  try {
    if (intent === 'recipe_smart_completion') {
      const draftData = screenContext.hints.draftData;
      const userPrompt = buildRecipeSmartCompletionPrompt(draftData, cleanPrompt);
      const messages = [...historyMessages, { role: 'user', content: userPrompt }];

      let payload = null;
      let attempt = 0;

      while (attempt < 2 && !payload) {
        attempt++;
        const content = await callAiWithFallback({ messages, temperature: 0.4 });
        const parsed = parseJsonPayload(content);
        if (validateRecipeSmartCompletionJson(parsed)) {
          payload = parsed;
        } else {
          if (attempt < 2) {
            messages.push({ role: 'assistant', content });
            messages.push({
              role: 'user',
              content:
                'Chỉ trả về JSON hợp lệ đúng chuẩn schema recipe_smart_completion, tuyệt đối không có markdown hoặc text ngoài JSON.',
            });
          }
        }
      }

      if (!payload) {
        throw new Error('INVALID_AI_RESPONSE');
      }

      return {
        reply: '',
        type: 'recipe_smart_completion',
        completionTarget: payload.completionTarget,
        data: payload.data,
      };
    }

    if (intent === 'create_recipe') {
      const isGeneric = isGenericCreateRecipePrompt(cleanPrompt);
      const ingredients = extractIngredients(cleanPrompt);

      let actualPrompt = cleanPrompt;
      if (isGeneric && historyMessages.length > 0) {
        // Resolve subject explicitly from user history
        const lastContext = getLastCookingUserMessage(historyMessages);
        if (lastContext) {
          actualPrompt = `Hãy tạo công thức chi tiết cho món ăn được nhắc đến trong yêu cầu này: "${lastContext}".`;
        } else {
          // Fallback if no specific cooking message found
          actualPrompt = `Dựa vào cuộc trò chuyện trên, hãy tạo công thức nấu ăn mà chúng ta vừa thảo luận. Yêu cầu hiện tại của người dùng: "${cleanPrompt}"`;
        }
      }

      const userPrompt = buildCreatePrompt(actualPrompt, ingredients);

      let messages = [...historyMessages, { role: 'user', content: userPrompt }];

      // Call AI with validation loop
      let payload = null;
      let attempt = 0;

      while (attempt < 2 && !payload) {
        attempt++;
        const content = await callAiWithFallback({ messages, temperature: 0.4 });

        const parsed = parseJsonPayload(content);
        if (validateRecipeJson(parsed)) {
          payload = parsed;
        } else {
          if (attempt < 2) {
            messages.push({ role: 'assistant', content });
            messages.push({
              role: 'user',
              content: 'Chỉ trả về JSON hợp lệ, không có text ngoài JSON',
            });
          }
        }
      }

      if (!payload) {
        throw new Error('INVALID_AI_RESPONSE');
      }

      // Map to strict schema
      const mappedRecipe = {
        title: payload.title,
        description: payload.description || '',
        servings: payload.servings,
        cookTimeMin: payload.cookTimeMin,
        ingredientItems: payload.ingredients.map((item, index) => ({
          id: crypto.randomUUID(),
          type: 'ingredient',
          rawText: item.rawText || '',
          amount: item.amount ?? null,
          amountText: item.rawText || '',
          unit: item.unit || '',
          ingredientName: item.ingredientName || '',
          parsed: true,
          order: index + 1,
        })),
        steps: payload.steps.map((s, index) => ({
          order: index + 1,
          text: s.text,
          imageUrl: '',
        })),
        tags: payload.tags || [],
      };
      mappedRecipe.difficulty = computeDifficulty(mappedRecipe);

      // Compatibility aliases for older frontend payload readers.
      mappedRecipe.cookTimeMinutes = mappedRecipe.cookTimeMin;
      mappedRecipe.ingredients = mappedRecipe.ingredientItems.map((item) => ({
        name: item.ingredientName || item.rawText || '',
        amount: item.amountText || item.rawText || '',
      }));

      return {
        reply: 'Mình đã tạo bản nháp công thức. Bạn có thể chỉnh sửa thêm nếu muốn.',
        type: 'create_recipe',
        data: { recipe: mappedRecipe },
      };
    }

    if (intent === 'suggest_recipe') {
      const userPrompt = buildSuggestPrompt(cleanPrompt);
      const messages = [...historyMessages, { role: 'user', content: userPrompt }];
      const content = await callAiWithFallback({ messages, temperature: 0.5, timeoutMs: 30000 });
      const parsed = parseJsonPayload(content);

      if (parsed?.dishes) {
        return {
          reply: 'Mình đã gợi ý vài món phù hợp. Bạn xem thử nhé.',
          type: 'suggest_recipe',
          data: parsed,
        };
      }

      return {
        reply: content || DEFAULT_FALLBACK_MESSAGE,
        type: 'suggest_recipe',
      };
    }

    if (intent === 'out_of_scope') {
      return {
        reply: DEFAULT_FALLBACK_MESSAGE,
        type: 'fallback',
      };
    }

    if (intent === 'cooking_qa') {
      const userPrompt = buildQaPrompt(cleanPrompt, screenContext);
      const messages = [...historyMessages, { role: 'user', content: userPrompt }];

      const content = await callAiWithFallback({ messages, temperature: 0.5, timeoutMs: 30000 });
      return {
        reply: content || DEFAULT_FALLBACK_MESSAGE,
        type: 'cooking_qa',
      };
    }
  } catch (error) {
    console.error('[generateCookingHelp] error:', error);
    if (error.message === 'AI_UNAVAILABLE') {
      return {
        reply: 'Hiện tại hệ thống AI đang quá tải. Vui lòng thử lại sau.',
        type: 'fallback',
        error: 'AI_UNAVAILABLE',
      };
    }
    return {
      reply: 'Có lỗi xảy ra khi xử lý yêu cầu của bạn.',
      type: 'fallback',
      error: error?.message || 'AI_ERROR',
    };
  }

  return {
    reply: DEFAULT_FALLBACK_MESSAGE,
    type: 'fallback',
  };
};

module.exports = { generateCookingHelp, callAiWithFallback, parseJsonPayload };
