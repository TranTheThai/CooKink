import api from '../api/client';

export type CategoryItem = {
  _id: string;
  name: string;
  slug: string;
  description: string;
  imageUrl: string;
  isActive: boolean;
  deletedAt: string | null;
  createdAt: string;
  updatedAt: string;
};

export const getActiveCategories = async (): Promise<CategoryItem[]> => {
  const response = await api.get<CategoryItem[]>('/categories');
  return response.data;
};

export const getAdminCategories = async (): Promise<CategoryItem[]> => {
  const response = await api.get<CategoryItem[]>('/admin/categories');
  return response.data;
};

export const createCategory = async (payload: Partial<CategoryItem>): Promise<CategoryItem> => {
  const response = await api.post<CategoryItem>('/admin/categories', payload);
  return response.data;
};

export const updateCategory = async (id: string, payload: Partial<CategoryItem>): Promise<CategoryItem> => {
  const response = await api.patch<CategoryItem>(`/admin/categories/${id}`, payload);
  return response.data;
};

export const deleteCategory = async (id: string): Promise<{ message: string; categoryId: string }> => {
  const response = await api.delete<{ message: string; categoryId: string }>(`/admin/categories/${id}`);
  return response.data;
};
