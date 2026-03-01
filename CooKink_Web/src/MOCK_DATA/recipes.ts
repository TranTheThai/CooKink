// MOCK DATA: Dùng tạm cho UI/UX khi chưa nối backend.
// Khi kết nối backend, thay các import từ MOCK_DATA bằng API calls:
// - GET /api/recipes/:id -> dữ liệu RecipeDetailPage
// - GET /api/recipes -> list hiển thị
// - POST /api/recipes -> tạo mới
// - PUT /api/recipes/:id -> cập nhật

export const mockRecipeDetail = {
  id: 'recipe-001',
  title: 'Trà sữa truyền thống',
  description: 'Ngon tuyệt',
  subtitle: 'Annie Vo và các bạn khác đã thích',
  isPublic: true,
  reactions: [
    { label: '😍', count: 13 },
    { label: '❤️', count: 12 },
    { label: '👏', count: 12 },
  ],
  rating: {
    avg: 4.6,
    count: 128,
  },
  author: {
    name: 'Rose Truong',
    handle: '@RoseTruong',
    location: 'Nha Trang',
    note: 'Món gỏi khá ngon và đủ dinh dưỡng #beptevina',
  },
  heroImage: 'https://images.unsplash.com/photo-1504674900247-0877df9cc836',
  servings: '1 người',
  cookTime: '15p',
  ingredients: [
    { amount: '200 ml', name: 'hồng trà' },
    { amount: '40 g', name: 'sữa bột' },
    { amount: '40 ml', name: 'đường' },
    { amount: 'Trân châu', name: '' },
    { amount: '1 chút', name: 'đá' },
    { amount: '25 g', name: 'trân châu' },
  ],
  steps: [
    { id: 'step-1', text: '200ml hồng trà + 40ml đường + 40g sữa bột' },
    { id: 'step-2', text: 'Lắc đều cho hoà tan' },
    {
      id: 'step-3',
      text: 'Cho thêm đá vào và lắc đều lại cho trà sữa mát lạnh (nên cho đá sau để sữa bột và đường dễ tan)',
    },
    { id: 'step-4', text: 'Cho thêm trân châu đen vào và thưởng thức' },
  ],
  gallery: [
    'https://images.unsplash.com/photo-1504674900247-0877df9cc836',
    'https://images.unsplash.com/photo-1512058564366-18510be2db19',
    'https://images.unsplash.com/photo-1506806732259-39c2d0268443',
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

// MOCK LIST: dùng cho Feed/Saved/Posts để click vào trang chi tiết.
// Khi nối backend, thay bằng GET /api/recipes
export const mockRecipesList = [
  {
    id: 'recipe-001',
    title: 'Trà sữa truyền thống',
    img: 'https://images.unsplash.com/photo-1504674900247-0877df9cc836',
    author: 'Rose Truong',
    rating: 4.8,
    publishedAt: '2026-02-05T10:00:00Z',
  },
  {
    id: 'recipe-002',
    title: 'Món ngọt đơn giản',
    img: 'https://images.unsplash.com/photo-1509440159596-0249088772ff',
    author: 'Annie Vo',
    rating: 4.6,
    publishedAt: '2026-02-03T10:00:00Z',
  },
  {
    id: 'recipe-003',
    title: 'Mì cay xúc xích',
    img: 'https://images.unsplash.com/photo-1551183053-bf91a1d81141',
    author: 'Kim Anh',
    rating: 4.1,
    publishedAt: '2026-02-06T10:00:00Z',
  },
  {
    id: 'recipe-004',
    title: 'Món ngon từ heo',
    img: 'https://images.unsplash.com/photo-1555949963-aa79dcee981c',
    author: 'Hải Long',
    rating: 4.7,
    publishedAt: '2026-02-01T10:00:00Z',
  },
  {
    id: 'recipe-005',
    title: 'Khoai tây',
    img: 'https://images.unsplash.com/photo-1506806732259-39c2d0268443',
    author: 'Mai Trang',
    rating: 4.2,
    publishedAt: '2026-02-02T10:00:00Z',
  },
  {
    id: 'recipe-006',
    title: 'Matcha latte',
    img: 'https://images.unsplash.com/photo-1506806732259-39c2d0268443',
    author: 'Trần Thế Thái',
    rating: 4.2,
    publishedAt: '2026-02-02T10:00:00Z',
  },
];
