export const createRecipePromptSamples = [
  'Gợi ý tên món ăn thật hấp dẫn dựa trên nguyên liệu.',
  'Viết một đoạn mô tả ngắn gọn, cuốn hút cho công thức này.',
  'Đề xuất thêm một vài nguyên liệu phụ để món ăn tròn vị hơn.',
  'Giúp tôi hoàn thiện và sắp xếp lại các bước nấu cho hợp lý.',
  'Gợi ý thời gian nấu và khẩu phần hợp lý cho món này.',
  'Có mẹo nào để món này ngon hơn hoặc tránh bị hỏng không?',
  'Gợi ý cách trang trí và trình bày để món ăn trông bắt mắt.',
  'Làm sao để bảo quản món này được lâu mà vẫn giữ hương vị?',
  'Có thể thay thế những nguyên liệu nào nếu không có sẵn?',
  'Gợi ý một câu caption hấp dẫn để đăng bài lên CooKink.',
  'Món ăn này chứa bao nhiêu calo, có tốt cho sức khỏe không?',
  'Công thức này đã đủ chi tiết để người khác làm theo chưa?',
] as const;

const shuffleItems = <T,>(items: readonly T[]) => {
  const next = [...items];
  for (let index = next.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [next[index], next[swapIndex]] = [next[swapIndex], next[index]];
  }
  return next;
};

const haveSameOrder = (left: readonly string[], right: readonly string[]) =>
  left.length === right.length && left.every((item, index) => item === right[index]);

export const pickRandomCreateRecipePrompts = (
  count = 3,
  previous: readonly string[] = [],
) => {
  if (createRecipePromptSamples.length <= count) {
    return [...createRecipePromptSamples];
  }

  let selected = shuffleItems(createRecipePromptSamples).slice(0, count);
  let attempts = 0;

  while (attempts < 5 && haveSameOrder(selected, previous)) {
    selected = shuffleItems(createRecipePromptSamples).slice(0, count);
    attempts += 1;
  }

  return selected;
};
