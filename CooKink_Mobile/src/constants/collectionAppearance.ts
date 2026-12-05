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
} from 'lucide-react-native';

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
  hex: string;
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
    hex: '#8B5CF6',
    classes: {
      card: 'border-violet-200 bg-violet-50 dark:border-violet-400 dark:bg-violet-900/30',
      iconBox: 'bg-violet-100 text-violet-600 dark:bg-violet-500/30 dark:text-violet-100',
      text: 'text-violet-600 dark:text-violet-300',
      ring: 'border-violet-400',
    },
  },
  {
    key: 'pink',
    label: 'Hồng',
    hex: '#EC4899',
    classes: {
      card: 'border-pink-200 bg-pink-50 dark:border-pink-400 dark:bg-pink-900/30',
      iconBox: 'bg-pink-100 text-pink-600 dark:bg-pink-500/30 dark:text-pink-100',
      text: 'text-pink-600 dark:text-pink-300',
      ring: 'border-pink-400',
    },
  },
  {
    key: 'blue',
    label: 'Xanh dương',
    hex: '#3B82F6',
    classes: {
      card: 'border-blue-200 bg-blue-50 dark:border-blue-400 dark:bg-blue-900/30',
      iconBox: 'bg-blue-100 text-blue-600 dark:bg-blue-500/30 dark:text-blue-100',
      text: 'text-blue-600 dark:text-blue-300',
      ring: 'border-blue-400',
    },
  },
  {
    key: 'emerald',
    label: 'Xanh lá',
    hex: '#10B981',
    classes: {
      card: 'border-emerald-200 bg-emerald-50 dark:border-emerald-400 dark:bg-emerald-900/30',
      iconBox: 'bg-emerald-100 text-emerald-600 dark:bg-emerald-500/30 dark:text-emerald-100',
      text: 'text-emerald-600 dark:text-emerald-300',
      ring: 'border-emerald-400',
    },
  },
  {
    key: 'amber',
    label: 'Vàng',
    hex: '#F59E0B',
    classes: {
      card: 'border-amber-200 bg-amber-50 dark:border-amber-400 dark:bg-amber-900/30',
      iconBox: 'bg-amber-100 text-amber-700 dark:bg-amber-500/30 dark:text-amber-100',
      text: 'text-amber-700 dark:text-amber-300',
      ring: 'border-amber-400',
    },
  },
  {
    key: 'rose',
    label: 'Đỏ hồng',
    hex: '#F43F5E',
    classes: {
      card: 'border-rose-200 bg-rose-50 dark:border-rose-400 dark:bg-rose-900/30',
      iconBox: 'bg-rose-100 text-rose-600 dark:bg-rose-500/30 dark:text-rose-100',
      text: 'text-rose-600 dark:text-rose-300',
      ring: 'border-rose-400',
    },
  },
  {
    key: 'cyan',
    label: 'Cyan',
    hex: '#06B6D4',
    classes: {
      card: 'border-cyan-200 bg-cyan-50 dark:border-cyan-400 dark:bg-cyan-900/30',
      iconBox: 'bg-cyan-100 text-cyan-700 dark:bg-cyan-500/30 dark:text-cyan-100',
      text: 'text-cyan-700 dark:text-cyan-300',
      ring: 'border-cyan-400',
    },
  },
  {
    key: 'slate',
    label: 'Slate',
    hex: '#64748B',
    classes: {
      card: 'border-slate-200 bg-slate-50 dark:border-slate-500 dark:bg-slate-900/30',
      iconBox: 'bg-slate-100 text-slate-600 dark:bg-slate-500/30 dark:text-slate-100',
      text: 'text-slate-600 dark:text-slate-300',
      ring: 'border-slate-400',
    },
  },
];

export const getCollectionIcon = (iconKey?: string) =>
  COLLECTION_ICONS.find((item) => item.key === iconKey) || COLLECTION_ICONS[0];

export const getCollectionColorClasses = (colorKey?: string) =>
  COLLECTION_COLORS.find((item) => item.key === colorKey)?.classes || COLLECTION_COLORS[0].classes;

export const getCollectionColorOption = (colorKey?: string) =>
  COLLECTION_COLORS.find((item) => item.key === colorKey) || COLLECTION_COLORS[0];
