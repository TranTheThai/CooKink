const buildRecipeSmartCompletionPrompt = (draftData, userMessage) => `
Bạn là trợ lý nấu ăn AI của CooKink.
Người dùng đang soạn dở một công thức nấu ăn và nhờ bạn hoàn thiện.
YÊU CẦU NGƯỜI DÙNG: "${userMessage}"

DỮ LIỆU CÔNG THỨC HIỆN TẠI (Làm ngữ cảnh):
${JSON.stringify(draftData, null, 2)}

YÊU CẦU BẮT BUỘC:
1. Bạn KHÔNG ĐƯỢC sinh ra dữ liệu làm mất nội dung cũ của người dùng.
2. Trả về định dạng JSON thuần túy theo ĐÚNG cấu trúc dưới đây.
3. Không trả về Markdown (\`\`\`json).
4. Phân loại yêu cầu của user vào một trong các \`completionTarget\` sau: 
   - "title_suggestions" (Gợi ý tên món)
   - "description" (Viết mô tả)
   - "post_caption" (Viết caption đăng bài)
   - "ingredients" (Thêm nguyên liệu)
   - "steps" (Viết bước nấu)
   - "cook_time" (Thời gian nấu - phút)
   - "servings" (Khẩu phần ăn - ví dụ: 2 người)
   - "full_completion" (Hoàn thiện các phần còn thiếu)
5. Chỉ điền dữ liệu vào các mảng/đối tượng tương ứng với \`completionTarget\`.
6. TẤT CẢ các chuỗi (string) phải được cắt bỏ khoảng trắng thừa (trim).

CẤU TRÚC JSON PHẢI TRẢ VỀ:
{
  "type": "recipe_smart_completion",
  "completionTarget": "full_completion",
  "data": {
    "fieldsToFill": {
      "title": null,
      "description": null,
      "servings": null,
      "cookTimeMin": null
    },
    "titleSuggestions": [],
    "captionSuggestions": [],
    "ingredientItemsToAdd": [
      {
        "type": "ingredient",
        "rawText": "Tên và định lượng",
        "amount": 1,
        "amountText": "1",
        "unit": "kg",
        "ingredientName": "Tên nguyên liệu"
      }
    ],
    "stepsToAdd": [
      {
        "text": "Nội dung bước nấu"
      }
    ],
    "requiresUserInput": false,
    "question": null,
    "warnings": []
  }
}

LƯU Ý QUAN TRỌNG:
- KHÔNG tạo \`id\`, \`order\`, \`parsed\`, \`stepImages\` trong nguyên liệu và bước.
- KHÔNG trả về các trường hệ thống như \`authorId\`, \`recipeId\`, \`coverImageUrl\`, \`images\`, \`isPublic\`, \`isDeleted\`, \`publishedAt\`, \`saveCount\`, \`averageRating\`, \`ratingCount\`, \`viewCount\`, \`contentStatus\`, \`reportCount\`.
- \`fieldsToFill.servings\` BẮT BUỘC là null HOẶC một object có dạng: {"rawText": "2 người", "amount": 2, "unit": "người"}. Tuyệt đối không dùng kiểu số hoặc chuỗi cho \`servings\`.
- KHÔNG tự tiện ghi đè nếu thấy user đã nhập.
- Tuyệt đối không sử dụng \`prepTimeMin\`, \`cookingTime\`, hay \`cookingTimeMinutes\`. Chỉ dùng duy nhất \`cookTimeMin\`.
- Nếu người dùng yêu cầu thêm nguyên liệu nhưng không rõ tên món, hãy đặt \`requiresUserInput: true\` và ghi câu hỏi vào \`question\`.
- Nếu \`ingredientItemsToAdd\` có dữ liệu, bắt buộc trường \`type\` phải là "ingredient".

`;

const validateRecipeSmartCompletionJson = (parsed) => {
  if (!parsed || parsed.type !== 'recipe_smart_completion') return false;
  if (!parsed.completionTarget || !parsed.data) return false;

  const validTargets = [
    'title_suggestions',
    'description',
    'post_caption',
    'ingredients',
    'steps',
    'cook_time',
    'servings',
    'full_completion',
  ];
  if (!validTargets.includes(parsed.completionTarget)) return false;

  const data = parsed.data;

  // Clean titleSuggestions
  if (Array.isArray(data.titleSuggestions)) {
    data.titleSuggestions = data.titleSuggestions.map((t) => t.trim()).filter(Boolean).slice(0, 3);
  }

  // Clean captionSuggestions
  if (Array.isArray(data.captionSuggestions)) {
    data.captionSuggestions = data.captionSuggestions.map((t) => t.trim()).filter(Boolean).slice(0, 3);
  }

  // Clean ingredientItemsToAdd
  if (Array.isArray(data.ingredientItemsToAdd)) {
    data.ingredientItemsToAdd = data.ingredientItemsToAdd
      .filter((item) => item && typeof item === 'object')
      .map((item) => ({
        type: 'ingredient',
        rawText: (item.rawText || '').trim(),
        amount: typeof item.amount === 'number' ? item.amount : null,
        amountText: (item.amountText || '').trim(),
        unit: (item.unit || '').trim(),
        ingredientName: (item.ingredientName || '').trim(),
      }))
      .filter((item) => item.rawText || item.ingredientName)
      .slice(0, 15);
  }

  // Clean stepsToAdd
  if (Array.isArray(data.stepsToAdd)) {
    data.stepsToAdd = data.stepsToAdd
      .filter((item) => item && typeof item === 'object' && item.text)
      .map((item) => ({ text: item.text.trim() }))
      .filter((item) => item.text)
      .slice(0, 10);
  }

  // Clean fieldsToFill
  if (data.fieldsToFill) {
    const f = data.fieldsToFill;
    data.fieldsToFill = {
      title: f.title ? f.title.trim() : null,
      description: f.description ? f.description.trim() : null,
      cookTimeMin: typeof f.cookTimeMin === 'number' ? f.cookTimeMin : null,
      servings: null,
    };

    if (f.servings && typeof f.servings === 'object') {
      data.fieldsToFill.servings = {
        rawText: typeof f.servings.rawText === 'string' ? f.servings.rawText.trim() : '',
        amount: typeof f.servings.amount === 'number' ? f.servings.amount : null,
        unit: typeof f.servings.unit === 'string' ? f.servings.unit.trim() : '',
      };
    } else if (f.servings !== null && f.servings !== undefined) {
      // Reject if servings is string/number
      return false;
    }
  }

  // Clean warnings
  if (Array.isArray(data.warnings)) {
    data.warnings = data.warnings.map((w) => w.trim()).filter(Boolean).slice(0, 5);
  }

  // Rebuild data to strip unknown fields completely
  parsed.data = {
    fieldsToFill: data.fieldsToFill || {
      title: null,
      description: null,
      cookTimeMin: null,
      servings: null,
    },
    titleSuggestions: data.titleSuggestions || [],
    captionSuggestions: data.captionSuggestions || [],
    ingredientItemsToAdd: data.ingredientItemsToAdd || [],
    stepsToAdd: data.stepsToAdd || [],
    requiresUserInput: !!data.requiresUserInput,
    question: typeof data.question === 'string' ? data.question.trim() : null,
    warnings: data.warnings || [],
  };

  return true;
};

module.exports = {
  buildRecipeSmartCompletionPrompt,
  validateRecipeSmartCompletionJson,
};
