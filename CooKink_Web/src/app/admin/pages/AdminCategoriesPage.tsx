import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../../context/AuthContext';
import { useToast } from '../../../context/ToastContext';
import AdminDataTable from '../components/AdminDataTable';
import AdminStatusBadge from '../components/AdminStatusBadge';
import { getAdminCategories, createCategory, deleteCategory, type CategoryItem } from '../../../services/categoryApi';

const AdminCategoriesPage: React.FC = () => {
  const { t } = useTranslation();
  const { token } = useAuth();
  const { error: showError, success: showSuccess } = useToast();
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [loading, setLoading] = useState(true);

  // Form state
  const [showForm, setShowForm] = useState(false);
  const [newCatName, setNewCatName] = useState('');
  const [newCatSlug, setNewCatSlug] = useState('');

  const loadCategories = async () => {
    if (!token) return;
    setLoading(true);
    try {
      const data = await getAdminCategories();
      setCategories(data || []);
    } catch (error: any) {
      showError({
        title: error?.response?.data?.message || 'Failed to load categories',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadCategories();
  }, [token]);

  const handleCreate = async () => {
    if (!newCatName || !newCatSlug) {
      showError({ title: 'Name and slug are required' });
      return;
    }
    try {
      await createCategory({ name: newCatName, slug: newCatSlug, isActive: true });
      showSuccess({ title: 'Category created' });
      setNewCatName('');
      setNewCatSlug('');
      setShowForm(false);
      void loadCategories();
    } catch (error: any) {
      showError({ title: error?.response?.data?.message || 'Failed to create category' });
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this category?')) return;
    try {
      await deleteCategory(id);
      showSuccess({ title: 'Category deleted' });
      void loadCategories();
    } catch (error: any) {
      showError({ title: error?.response?.data?.message || 'Failed to delete category' });
    }
  };

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-[18px] font-bold text-ink">Categories</h2>
        <button
          type="button"
          className="rounded-[10px] bg-primary px-4 py-2 font-semibold text-white hover:bg-primary-hover"
          onClick={() => setShowForm(!showForm)}
        >
          {showForm ? 'Cancel' : 'Add Category'}
        </button>
      </div>

      {showForm && (
        <div className="rounded-[12px] border border-line bg-[var(--surface)] p-4">
          <h3 className="mb-3 font-semibold text-ink">New Category</h3>
          <div className="flex gap-3">
            <input
              type="text"
              placeholder="Name (e.g., Món mặn)"
              value={newCatName}
              onChange={(e) => {
                setNewCatName(e.target.value);
                // Auto-generate slug suggestion
                setNewCatSlug(e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, ''));
              }}
              className="flex-1 rounded-[10px] border border-line bg-transparent px-3 py-2 text-ink outline-none"
            />
            <input
              type="text"
              placeholder="Slug (e.g., mon-man)"
              value={newCatSlug}
              onChange={(e) => setNewCatSlug(e.target.value)}
              className="flex-1 rounded-[10px] border border-line bg-transparent px-3 py-2 text-ink outline-none"
            />
            <button
              type="button"
              onClick={handleCreate}
              className="rounded-[10px] bg-primary px-4 py-2 font-semibold text-white hover:bg-primary-hover"
            >
              Save
            </button>
          </div>
        </div>
      )}

      <AdminDataTable
        keyExtractor={(row) => row._id}
        rows={categories}
        columns={[
          {
            key: 'name',
            header: 'Name',
            render: (row) => <p className="font-semibold text-ink">{row.name}</p>,
          },
          {
            key: 'slug',
            header: 'Slug',
            render: (row) => <p className="text-[13px] text-muted">{row.slug}</p>,
          },
          {
            key: 'isActive',
            header: 'Status',
            render: (row) => (
              <span className={`rounded-full px-2 py-1 text-xs font-medium ${row.isActive ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                {row.isActive ? 'Active' : 'Deleted'}
              </span>
            ),
          },
          {
            key: 'actions',
            header: 'Actions',
            render: (row) => (
              <button
                type="button"
                onClick={() => handleDelete(row._id)}
                disabled={!row.isActive}
                className="text-sm font-semibold text-red-500 hover:text-red-600 disabled:opacity-50"
              >
                Delete
              </button>
            ),
          },
        ]}
        emptyMessage={loading ? t('admin.common.loading') : t('admin.common.noData')}
      />
    </section>
  );
};

export default AdminCategoriesPage;
