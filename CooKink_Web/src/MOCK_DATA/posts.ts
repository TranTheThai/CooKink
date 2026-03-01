// MOCK DATA: Dùng tạm cho UI/UX khi chưa nối backend.
// Khi kết nối backend, thay các import từ MOCK_DATA bằng API calls:
// - GET /api/posts -> danh sách bài đăng trang "Khám phá"
// - POST /api/posts -> tạo bài đăng mới
// - POST /api/posts/:id/like|dislike|save|share
// - GET /api/posts/:id/comments?cursor=... -> phân trang bình luận theo thời gian
// Ghi chú: recipe được đính kèm trong bài đăng sẽ được publish (public).

export const mockPosts = [
  {
    id: 'post-001',
    author: {
      name: 'Trần Thế Thái',
      handle: '@thaitranthe.bep',
    },
    time: '2 giờ trước',
    caption: 'Cuối tuần làm nồi lẩu nấm thanh đạm, ăn kèm rau vườn nhà. Mọi người thử nhé!',
    recipeIds: ['recipe-001', 'recipe-002'],
    likes: 24,
    dislikes: 1,
    comments: 6,
    saves: 9,
    shares: 2,
    commentsData: [
      { id: 'cm-1', user: 'Minh', time: '1 giờ trước', text: 'Nhìn hấp dẫn quá!' },
      { id: 'cm-2', user: 'Hà', time: '50 phút trước', text: 'Mình sẽ thử vào cuối tuần.' },
      {
        id: 'cm-3',
        user: 'Phúc',
        time: '30 phút trước',
        text: 'Cho xin bí quyết nấu nấm không bị thâm nhé.',
      },
      { id: 'cm-4', user: 'Nga', time: '20 phút trước', text: 'Món này chay hay mặn vậy bạn?' },
      { id: 'cm-5', user: 'Hùng', time: '10 phút trước', text: 'Đẹp quá, like!' },
      { id: 'cm-6', user: 'Quỳnh', time: '5 phút trước', text: 'Xin list nguyên liệu chi tiết.' },
    ],
  },
  {
    id: 'post-002',
    author: {
      name: 'Lê Thảo',
      handle: '@thao.cooking',
    },
    time: 'Hôm qua',
    caption: 'Một bữa sáng nhanh gọn với mì cay xúc xích. Ai thích ăn cay thì thử nhé!',
    recipeIds: ['recipe-003'],
    likes: 13,
    dislikes: 0,
    comments: 3,
    saves: 4,
    shares: 1,
    commentsData: [
      { id: 'cm-1', user: 'Tú', time: 'Hôm qua', text: 'Nhìn cay quá nhưng vẫn mê.' },
      { id: 'cm-2', user: 'Hải', time: 'Hôm qua', text: 'Cho mình xin tỉ lệ gia vị nhé.' },
      { id: 'cm-3', user: 'Nam', time: 'Hôm qua', text: 'Mình làm được rồi, ngon lắm!' },
    ],
  },
  {
    id: 'post-003',
    author: {
      name: 'Bé Yêu',
      handle: '@yeu.homechef',
    },
    time: '3 ngày trước',
    caption: 'Tổng hợp mấy món ngon từ heo, dễ làm và hợp bữa cơm gia đình.',
    recipeIds: ['recipe-004', 'recipe-005'],
    likes: 31,
    dislikes: 2,
    comments: 8,
    saves: 12,
    shares: 5,
    commentsData: [
      { id: 'cm-1', user: 'Vy', time: '2 ngày trước', text: 'Bài chia sẻ chất lượng quá.' },
      { id: 'cm-2', user: 'Kiên', time: '2 ngày trước', text: 'Mình thích món khoai tây.' },
      { id: 'cm-3', user: 'Ngọc', time: '1 ngày trước', text: 'Cảm ơn bạn đã chia sẻ.' },
      {
        id: 'cm-4',
        user: 'Hương',
        time: '1 ngày trước',
        text: 'Có món nào cho người ăn kiêng không?',
      },
    ],
  },
  {
    id: 'post-004',
    author: {
      name: 'Mai Trang',
      handle: '@mai.trang.bep',
    },
    time: '4 ngày trước',
    caption: 'Tối nay ăn gì? Gửi mọi người combo 3 món dễ làm mà ngon bất bại.',
    recipeIds: ['recipe-001', 'recipe-003', 'recipe-005'],
    likes: 18,
    dislikes: 0,
    comments: 4,
    saves: 7,
    shares: 2,
    commentsData: [
      { id: 'cm-1', user: 'Lan', time: '3 ngày trước', text: 'Nhìn là muốn làm luôn.' },
      { id: 'cm-2', user: 'Huy', time: '3 ngày trước', text: 'Có món nào không cay không?' },
    ],
  },
  {
    id: 'post-005',
    author: {
      name: 'Hải Long',
      handle: '@hailong.cook',
    },
    time: '1 tuần trước',
    caption: 'Set 4 món cho bữa cơm cuối tuần, ai cần thực đơn thì tham khảo nhé.',
    recipeIds: ['recipe-001', 'recipe-002', 'recipe-004', 'recipe-005'],
    likes: 42,
    dislikes: 1,
    comments: 9,
    saves: 14,
    shares: 6,
    commentsData: [
      { id: 'cm-1', user: 'Tùng', time: '6 ngày trước', text: 'Menu này quá hợp gia đình.' },
      { id: 'cm-2', user: 'Phương', time: '5 ngày trước', text: 'Mình sẽ lưu lại nấu dần.' },
      { id: 'cm-3', user: 'Quân', time: '5 ngày trước', text: 'Nhìn ngon hết sảy.' },
    ],
  },
  {
    id: 'post-006',
    author: {
      name: 'Annie Vo',
      handle: '@annie.kitchen',
    },
    time: '2 tuần trước',
    caption: 'Top 5 món tủ của mình, đủ vị cho cả tuần. Lưu ngay nhé!',
    recipeIds: ['recipe-001', 'recipe-002', 'recipe-003', 'recipe-004', 'recipe-005'],
    likes: 56,
    dislikes: 2,
    comments: 12,
    saves: 21,
    shares: 8,
    commentsData: [
      { id: 'cm-1', user: 'My', time: '2 tuần trước', text: 'Combo này đỉnh quá.' },
      { id: 'cm-2', user: 'Duy', time: '2 tuần trước', text: 'Cảm ơn bạn, mình lưu rồi.' },
    ],
  },
  {
    id: 'post-007',
    author: {
      name: 'Standy Nguyen',
      handle: '@standy.kitchen',
    },
    time: '2 tuần trước',
    caption: 'Top 5 món tủ của mình, đủ vị cho cả tuần. Lưu ngay nhé!',
    recipeIds: ['recipe-001', 'recipe-002', 'recipe-003', 'recipe-004', 'recipe-005', 'recipe-006'],
    likes: 101,
    dislikes: 3,
    comments: 12,
    saves: 21,
    shares: 8,
    commentsData: [
      { id: 'cm-1', user: 'My', time: '2 tuần trước', text: 'Combo này đỉnh quá.' },
      { id: 'cm-2', user: 'Duy', time: '2 tuần trước', text: 'Cảm ơn bạn, mình lưu rồi.' },
    ],
  },
];
