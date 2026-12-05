import {
  BookOpen,
  Cake,
  Calendar,
  ChefHat,
  Coffee,
  Flame,
  Folder,
  Heart,
  Leaf,
  Lock,
  Star,
  Utensils,
  type LucideIcon,
} from 'lucide-react';

export const DEFAULT_COLLECTION_ICON_KEY = 'folder';
export const DEFAULT_COLLECTION_COLOR_KEY = 'violet';

export type CollectionIconKey =
  | 'folder'
  | 'heart'
  | 'star'
  | 'book-open'
  | 'chef-hat'
  | 'utensils'
  | 'coffee'
  | 'flame'
  | 'leaf'
  | 'cake'
  | 'calendar'
  | 'lock';

export type CollectionColorKey =
  | 'violet'
  | 'pink'
  | 'blue'
  | 'emerald'
  | 'amber'
  | 'rose'
  | 'cyan'
  | 'slate';

export type CollectionIconOption = {
  key: CollectionIconKey;
  label: string;
  icon: LucideIcon;
};

export type CollectionColorOption = {
  key: CollectionColorKey;
  label: string;
  swatchClassName: string;
  classes: {
    card: string;
    iconBox: string;
    text: string;
    ring: string;
  };
};

export const COLLECTION_ICONS: CollectionIconOption[] = [
  { key: 'folder', label: 'Thư mục', icon: Folder },
  { key: 'heart', label: 'Yêu thích', icon: Heart },
  { key: 'star', label: 'Nổi bật', icon: Star },
  { key: 'book-open', label: 'Sổ tay', icon: BookOpen },
  { key: 'chef-hat', label: 'Đầu bếp', icon: ChefHat },
  { key: 'utensils', label: 'Bữa ăn', icon: Utensils },
  { key: 'coffee', label: 'Đồ uống', icon: Coffee },
  { key: 'flame', label: 'Món nóng', icon: Flame },
  { key: 'leaf', label: 'Healthy', icon: Leaf },
  { key: 'cake', label: 'Bánh ngọt', icon: Cake },
  { key: 'calendar', label: 'Kế hoạch', icon: Calendar },
  { key: 'lock', label: 'Riêng tư', icon: Lock },
];

export const COLLECTION_COLORS: CollectionColorOption[] = [
  {
    key: 'violet',
    label: 'Tím',
    swatchClassName: 'bg-violet-500',
    classes: {
      card: 'border-violet-200 bg-violet-50/40 dark:border-violet-400/25 dark:bg-violet-500/10',
      iconBox: 'bg-violet-100 text-violet-600 dark:bg-violet-500/15 dark:text-violet-300',
      text: 'text-violet-600 dark:text-violet-300',
      ring: 'ring-violet-200 dark:ring-violet-400/30',
    },
  },
  {
    key: 'pink',
    label: 'Hồng',
    swatchClassName: 'bg-pink-500',
    classes: {
      card: 'border-pink-200 bg-pink-50/40 dark:border-pink-400/25 dark:bg-pink-500/10',
      iconBox: 'bg-pink-100 text-pink-600 dark:bg-pink-500/15 dark:text-pink-300',
      text: 'text-pink-600 dark:text-pink-300',
      ring: 'ring-pink-200 dark:ring-pink-400/30',
    },
  },
  {
    key: 'blue',
    label: 'Xanh dương',
    swatchClassName: 'bg-blue-500',
    classes: {
      card: 'border-blue-200 bg-blue-50/40 dark:border-blue-400/25 dark:bg-blue-500/10',
      iconBox: 'bg-blue-100 text-blue-600 dark:bg-blue-500/15 dark:text-blue-300',
      text: 'text-blue-600 dark:text-blue-300',
      ring: 'ring-blue-200 dark:ring-blue-400/30',
    },
  },
  {
    key: 'emerald',
    label: 'Xanh lá',
    swatchClassName: 'bg-emerald-500',
    classes: {
      card:
        'border-emerald-200 bg-emerald-50/40 dark:border-emerald-400/25 dark:bg-emerald-500/10',
      iconBox: 'bg-emerald-100 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-300',
      text: 'text-emerald-600 dark:text-emerald-300',
      ring: 'ring-emerald-200 dark:ring-emerald-400/30',
    },
  },
  {
    key: 'amber',
    label: 'Vàng',
    swatchClassName: 'bg-amber-500',
    classes: {
      card: 'border-amber-200 bg-amber-50/40 dark:border-amber-400/25 dark:bg-amber-500/10',
      iconBox: 'bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300',
      text: 'text-amber-700 dark:text-amber-300',
      ring: 'ring-amber-200 dark:ring-amber-400/30',
    },
  },
  {
    key: 'rose',
    label: 'Đỏ hồng',
    swatchClassName: 'bg-rose-500',
    classes: {
      card: 'border-rose-200 bg-rose-50/40 dark:border-rose-400/25 dark:bg-rose-500/10',
      iconBox: 'bg-rose-100 text-rose-600 dark:bg-rose-500/15 dark:text-rose-300',
      text: 'text-rose-600 dark:text-rose-300',
      ring: 'ring-rose-200 dark:ring-rose-400/30',
    },
  },
  {
    key: 'cyan',
    label: 'Cyan',
    swatchClassName: 'bg-cyan-500',
    classes: {
      card: 'border-cyan-200 bg-cyan-50/40 dark:border-cyan-400/25 dark:bg-cyan-500/10',
      iconBox: 'bg-cyan-100 text-cyan-700 dark:bg-cyan-500/15 dark:text-cyan-300',
      text: 'text-cyan-700 dark:text-cyan-300',
      ring: 'ring-cyan-200 dark:ring-cyan-400/30',
    },
  },
  {
    key: 'slate',
    label: 'Slate',
    swatchClassName: 'bg-slate-500',
    classes: {
      card: 'border-slate-200 bg-slate-50/60 dark:border-slate-500/30 dark:bg-slate-500/10',
      iconBox: 'bg-slate-100 text-slate-600 dark:bg-slate-500/15 dark:text-slate-300',
      text: 'text-slate-600 dark:text-slate-300',
      ring: 'ring-slate-200 dark:ring-slate-400/30',
    },
  },
];

export const getCollectionIcon = (iconKey?: string) =>
  COLLECTION_ICONS.find((item) => item.key === iconKey) || COLLECTION_ICONS[0];

export const getCollectionColorClasses = (colorKey?: string) =>
  COLLECTION_COLORS.find((item) => item.key === colorKey)?.classes || COLLECTION_COLORS[0].classes;

export const getCollectionColorOption = (colorKey?: string) =>
  COLLECTION_COLORS.find((item) => item.key === colorKey) || COLLECTION_COLORS[0];
