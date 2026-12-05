const COLLECTION_ICON_KEYS = [
  'folder',
  'heart',
  'star',
  'book-open',
  'chef-hat',
  'utensils',
  'coffee',
  'flame',
  'leaf',
  'cake',
  'calendar',
  'lock',
];

const COLLECTION_COLOR_KEYS = [
  'violet',
  'pink',
  'blue',
  'emerald',
  'amber',
  'rose',
  'cyan',
  'slate',
];

const DEFAULT_COLLECTION_ICON_KEY = 'folder';
const DEFAULT_COLLECTION_COLOR_KEY = 'violet';

const isValidCollectionIconKey = (iconKey) => COLLECTION_ICON_KEYS.includes(iconKey);

const isValidCollectionColorKey = (colorKey) => COLLECTION_COLOR_KEYS.includes(colorKey);

module.exports = {
  COLLECTION_ICON_KEYS,
  COLLECTION_COLOR_KEYS,
  DEFAULT_COLLECTION_ICON_KEY,
  DEFAULT_COLLECTION_COLOR_KEY,
  isValidCollectionIconKey,
  isValidCollectionColorKey,
};
