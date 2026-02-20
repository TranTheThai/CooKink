// MOCK DATA: Dùng tạm cho UI/UX khi chưa nối backend.
// Khi kết nối backend, thay các import từ MOCK_DATA bằng API calls:
// - GET /api/recipes/:id -> dữ liệu Recipe Detail
// - GET /api/recipes -> list hiển thị
// - POST /api/recipes -> tạo mới
// - PUT /api/recipes/:id -> cập nhật

export const mockRecipeDetail = {
  id: 'recipe-001',
  title: 'Thịt Ba Chỉ Nướng Lá Mắc Mật',
  heroImage: 'https://images.unsplash.com/photo-1504674900247-0877df9cc836',
  author: { name: 'Bòn Bon', handle: '@bonbonhcm', location: 'Hồ Chí Minh' },
  note: 'Thật ra món này ăn lúc nào cũng được, đãi khách, lai rai...',
  servings: '4 người',
  ingredients: [
    '500gr thịt ba chỉ',
    '40 lá mắc mật',
    '16 cái xiên que',
    '1 tbsp nước cốt hành tỏi',
    '1 tbsp mirin',
    '1 chén mắm tôm pha (1:1:1 mắm:chanh:đường)',
    '1 quả ớt xắt',
    'Gia vị thông thường',
  ],
  steps: [
    {
      id: 'step-1',
      text:
        'Ba chỉ cắt con chì, ướp với chục lá mắc mật vò nát, nước mắm, đường, nước cốt hành tỏi và mirin ít nhất 15 phút.',
    },
    {
      id: 'step-2',
      text: 'Dùng xiên xen kẽ thịt và lá. Làm nóng nckd, cho vào nướng từng mẻ 10-15 phút có trở mặt.',
    },
  ],
};

export const mockCreateRecipe = {
  ingredients: [
    { id: 'ing-1', text: '250g bột' },
    { id: 'ing-2', text: '100ml nước' },
    { id: 'ing-3', text: '50g đường' },
  ],
  steps: [
    { id: 'step-1', text: 'Trộn bột và nước đến khi đặc lại' },
    { id: 'step-2', text: 'Đậy kín hỗn hợp và để ở nhiệt độ phòng...' },
  ],
};
