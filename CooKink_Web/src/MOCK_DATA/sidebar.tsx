// MOCK DATA: Dùng tạm cho sidebar khi chưa nối backend.
// Khi nối backend, có thể thay bằng API:
// - GET /api/recipes?owner=me&status=all/saved/published

import React from 'react';
import { BookOpen, Bookmark, User, Globe } from 'lucide-react';

export const mockLibraryStats = [
  { label: 'Tất cả', count: 3, icon: <BookOpen size={22} />, to: '/saved?tab=all' },
  { label: 'Đã Lưu', count: 1, icon: <Bookmark size={22} />, to: '/saved?tab=saved' },
  { label: 'Món của tôi', count: 2, icon: <User size={22} />, to: '/saved?tab=mine' },
  { label: 'Đã lên sóng', count: 0, icon: <Globe size={22} />, to: '/saved?tab=published' },
];
