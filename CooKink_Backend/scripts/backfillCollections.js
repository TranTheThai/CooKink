const dotenv = require('dotenv');
const mongoose = require('mongoose');
const path = require('path');
const { connectDB } = require('../src/config/db');
const Save = require('../src/models/Save');
const Collection = require('../src/models/Collection');
const CollectionItem = require('../src/models/CollectionItem');
const {
  DEFAULT_COLLECTION_NAMES,
  LEGACY_DEFAULT_COLLECTION_NAME,
  getOrCreateDefaultCollection,
} = require('../src/services/collectionService');

dotenv.config({ path: path.resolve(__dirname, '../.env') });

const staleCollectionIndexes = [
  'userId_1_name_1',
  'userId_1_isDefault_1',
];

const dropStaleCollectionIndexes = async () => {
  for (const indexName of staleCollectionIndexes) {
    try {
      await Collection.collection.dropIndex(indexName);
      console.log(`Dropped stale index ${indexName}`);
    } catch (error) {
      if (error?.codeName !== 'IndexNotFound') {
        throw error;
      }
    }
  }
};

const uniqueCollectionName = async ({ userId, type, preferredName, excludeId = null }) => {
  const baseName = preferredName.slice(0, 60);
  let candidate = baseName;
  let suffix = 2;

  while (
    await Collection.exists({
      userId,
      type,
      name: candidate,
      ...(excludeId ? { _id: { $ne: excludeId } } : {}),
    })
  ) {
    const suffixText = ` ${suffix}`;
    candidate = `${baseName.slice(0, 60 - suffixText.length)}${suffixText}`;
    suffix += 1;
  }

  return candidate;
};

const createCollectionForSplit = async (collection, type) => {
  if (collection.isDefault) {
    return getOrCreateDefaultCollection(collection.userId, type);
  }

  const preferredName = collection.isDefault
    ? DEFAULT_COLLECTION_NAMES[type]
    : `${collection.name} ${type === 'post' ? 'bài viết' : 'công thức'}`;
  const name = await uniqueCollectionName({
    userId: collection.userId,
    type,
    preferredName,
  });

  return Collection.create({
    userId: collection.userId,
    name,
    nameKey: null,
    iconKey: 'folder',
    description: collection.description || '',
    coverImageUrl: collection.coverImageUrl || '',
    type,
    isDefault: Boolean(collection.isDefault),
    isSystem: false,
    isPublic: Boolean(collection.isPublic),
  });
};

const moveItemsToCollection = async ({ items, targetCollection }) => {
  let movedCount = 0;

  for (const item of items) {
    try {
      await CollectionItem.create({
        collectionId: targetCollection._id,
        userId: item.userId,
        targetType: item.targetType,
        targetId: item.targetId,
      });
      movedCount += 1;
    } catch (error) {
      if (error?.code !== 11000) {
        throw error;
      }
    }

    await CollectionItem.deleteOne({ _id: item._id });
  }

  return movedCount;
};

const inferCollectionType = (collection, items) => {
  if (collection.type === 'recipe' || collection.type === 'post') return collection.type;
  if (collection.isDefault && collection.name === LEGACY_DEFAULT_COLLECTION_NAME) return 'recipe';
  const targetTypes = new Set(items.map((item) => item.targetType));
  if (targetTypes.size === 1 && targetTypes.has('post')) return 'post';
  return 'recipe';
};

const migrateCollectionTypes = async () => {
  const collections = await Collection.find({}).sort({ createdAt: 1 });
  let splitCount = 0;

  for (const collection of collections) {
    const items = await CollectionItem.find({ collectionId: collection._id }).lean();
    const nextType = inferCollectionType(collection, items);

    collection.type = nextType;
    if (collection.isDefault && collection.name === LEGACY_DEFAULT_COLLECTION_NAME) {
      collection.name = await uniqueCollectionName({
        userId: collection.userId,
        type: nextType,
        preferredName: DEFAULT_COLLECTION_NAMES[nextType],
        excludeId: collection._id,
      });
    }

    if (!collection.isDefault) {
      collection.name = await uniqueCollectionName({
        userId: collection.userId,
        type: nextType,
        preferredName: collection.name,
        excludeId: collection._id,
      });
      collection.nameKey = null;
      collection.iconKey = collection.iconKey || 'folder';
      collection.isSystem = false;
    }

    await collection.save();

    const mismatchedItems = items.filter((item) => item.targetType !== nextType);
    const mismatchedTypes = Array.from(new Set(mismatchedItems.map((item) => item.targetType)));

    for (const targetType of mismatchedTypes) {
      const targetCollection = await createCollectionForSplit(collection, targetType);
      const itemsForType = mismatchedItems.filter((item) => item.targetType === targetType);
      splitCount += await moveItemsToCollection({ items: itemsForType, targetCollection });
    }
  }

  return splitCount;
};

const backfillSavesToDefaultCollections = async () => {
  const userIds = await Save.distinct('userId');
  let userCount = 0;
  let insertedCount = 0;

  for (const userId of userIds.filter(Boolean)) {
    const saves = await Save.find({ userId }).lean();
    userCount += 1;

    for (const save of saves) {
      const defaultCollection = await getOrCreateDefaultCollection(userId, save.targetType);
      try {
        await CollectionItem.create({
          collectionId: defaultCollection._id,
          userId: save.userId,
          targetType: save.targetType,
          targetId: save.targetId,
        });
        insertedCount += 1;
      } catch (error) {
        if (error?.code !== 11000) {
          throw error;
        }
      }
    }
  }

  return { userCount, insertedCount };
};

const normalizeSystemCollections = async () => {
  const usersByType = await Collection.aggregate([
    { $match: { isDefault: true, type: { $in: ['recipe', 'post'] } } },
    { $group: { _id: { userId: '$userId', type: '$type' } } },
  ]);

  const saveUsersByType = await Save.aggregate([
    { $match: { targetType: { $in: ['recipe', 'post'] } } },
    { $group: { _id: { userId: '$userId', type: '$targetType' } } },
  ]);

  const pairs = new Map();
  for (const row of [...usersByType, ...saveUsersByType]) {
    if (!row?._id?.userId || !row?._id?.type) continue;
    pairs.set(`${row._id.userId}:${row._id.type}`, row._id);
  }

  for (const { userId, type } of pairs.values()) {
    await getOrCreateDefaultCollection(userId, type);
  }

  await Collection.updateMany(
    { isDefault: { $ne: true }, isSystem: { $ne: true } },
    { $set: { nameKey: null, isSystem: false } }
  );

  await Collection.updateMany(
    { isDefault: { $ne: true }, isSystem: { $ne: true }, $or: [{ iconKey: null }, { iconKey: '' }, { iconKey: { $exists: false } }] },
    { $set: { iconKey: 'folder' } }
  );

  return pairs.size;
};

const refreshItemCounts = async () => {
  const collections = await Collection.find({}).select('_id type');

  for (const collection of collections) {
    const itemCount = await CollectionItem.countDocuments({
      collectionId: collection._id,
      targetType: collection.type,
    });
    await Collection.updateOne({ _id: collection._id }, { $set: { itemCount } });
  }
};

const backfillCollections = async () => {
  await connectDB();
  await dropStaleCollectionIndexes();

  const splitCount = await migrateCollectionTypes();
  const { userCount, insertedCount } = await backfillSavesToDefaultCollections();
  const systemCollectionCount = await normalizeSystemCollections();
  await refreshItemCounts();
  await Collection.syncIndexes();
  await CollectionItem.syncIndexes();

  console.log(
    `Backfilled collections for ${userCount} users, inserted ${insertedCount} items, moved ${splitCount} mixed items.`
  );
  console.log(`Normalized ${systemCollectionCount} system collection pairs.`);
};

backfillCollections()
  .then(() => mongoose.disconnect())
  .catch(async (error) => {
    console.error('[backfillCollections] failed', error);
    await mongoose.disconnect();
    process.exit(1);
  });
