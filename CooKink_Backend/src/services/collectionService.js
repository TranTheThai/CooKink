const mongoose = require('mongoose');
const Collection = require('../models/Collection');
const CollectionItem = require('../models/CollectionItem');
const Save = require('../models/Save');
const Recipe = require('../models/Recipe');
const Post = require('../models/Post');
const User = require('../models/User');
const { attachDifficultyToRecipe } = require('../utils/recipeDifficulty');
const { NOT_SOFT_DELETED_FILTER, withNotSoftDeleted } = require('../utils/contentStatus');
const {
  buildPostAccessFilter,
  canViewPost,
} = require('./postVisibilityService');
const {
  DEFAULT_COLLECTION_ICON_KEY,
  DEFAULT_COLLECTION_COLOR_KEY,
  isValidCollectionIconKey,
  isValidCollectionColorKey,
} = require('../constants/collectionAppearance');

const SYSTEM_COLLECTIONS = {
  recipe: {
    name: 'Recipe favourites',
    nameKey: 'collections.system.recipeFavorites',
    iconKey: 'heart',
    colorKey: 'rose',
  },
  post: {
    name: 'Saved posts',
    nameKey: 'collections.system.postSaved',
    iconKey: 'book-open',
    colorKey: 'blue',
  },
};
const DEFAULT_COLLECTION_NAMES = {
  recipe: SYSTEM_COLLECTIONS.recipe.name,
  post: SYSTEM_COLLECTIONS.post.name,
};
const LEGACY_DEFAULT_COLLECTION_NAME = 'Đã lưu';
const LEGACY_DEFAULT_COLLECTION_NAMES = {
  recipe: ['Đã lưu công thức', LEGACY_DEFAULT_COLLECTION_NAME, SYSTEM_COLLECTIONS.recipe.name],
  post: ['Đã lưu bài viết', SYSTEM_COLLECTIONS.post.name],
};
const VALID_TARGET_TYPES = ['recipe', 'post'];
const BASIC_COLLECTION_LIMIT = 3;
const COLLECTION_LIMIT_EXCEEDED_MESSAGE =
  'Tài khoản thường chỉ được tạo tối đa 3 bộ sưu tập. Nâng cấp Premium để tạo không giới hạn.';

const isDuplicateKeyError = (error) => error?.code === 11000;

const isTransactionNotSupportedError = (error) => {
  const message = String(error?.message || '').toLowerCase();
  return (
    message.includes('transaction numbers are only allowed on a replica set member or mongos') ||
    message.includes('replica set') ||
    message.includes('mongos')
  );
};

const buildSessionOptions = (session) => (session ? { session } : undefined);

const withSession = (query, session) => {
  if (session) query.session(session);
  return query;
};

const createDocument = async (Model, payload, session) => {
  if (session) {
    const [created] = await Model.create([payload], { session });
    return created;
  }
  return Model.create(payload);
};

const runWithOptionalTransaction = async (operation) => {
  const session = await mongoose.startSession();
  let hasTransaction = false;

  try {
    session.startTransaction();
    hasTransaction = true;

    const result = await operation(session);
    await session.commitTransaction();
    return result;
  } catch (error) {
    if (hasTransaction) {
      try {
        await session.abortTransaction();
      } catch (_abortError) {
        // Preserve the original error.
      }
    }

    if (isTransactionNotSupportedError(error)) {
      return operation(null);
    }

    throw error;
  } finally {
    session.endSession();
  }
};

const toSafeInteger = (value, fallback) => {
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) ? parsed : fallback;
};

const normalizePagination = (page, limit) => {
  const safePage = Math.max(toSafeInteger(page, 1), 1);
  const safeLimit = Math.min(Math.max(toSafeInteger(limit, 20), 1), 50);
  return { safePage, safeLimit, skip: (safePage - 1) * safeLimit };
};

const normalizeString = (value) => (typeof value === 'string' ? value.trim() : '');

const createServiceError = (message, statusCode = 400) =>
  Object.assign(new Error(message), { statusCode });

const hasActivePremium = (premium) => {
  if (!premium?.isActive) return false;
  if (!premium.expireDate) return true;

  const expireTime = new Date(premium.expireDate).getTime();
  return !Number.isFinite(expireTime) || expireTime > Date.now();
};

const normalizeCollectionAppearance = (collection) => {
  const plain =
    collection && typeof collection.toObject === 'function'
      ? collection.toObject()
      : { ...(collection || {}) };
  const iconKey = normalizeString(plain.iconKey);
  const colorKey = normalizeString(plain.colorKey);

  return {
    ...plain,
    iconKey: isValidCollectionIconKey(iconKey) ? iconKey : DEFAULT_COLLECTION_ICON_KEY,
    colorKey: isValidCollectionColorKey(colorKey) ? colorKey : DEFAULT_COLLECTION_COLOR_KEY,
  };
};

const validateTargetType = (targetType) => {
  if (!VALID_TARGET_TYPES.includes(targetType)) {
    throw new Error('Invalid targetType');
  }
};

const normalizeCollectionType = (value = 'recipe') => {
  const type = normalizeString(value) || 'recipe';
  if (!VALID_TARGET_TYPES.includes(type)) {
    throw new Error('Invalid collection type');
  }
  return type;
};

const getSystemCollectionConfig = (type) => SYSTEM_COLLECTIONS[type] || SYSTEM_COLLECTIONS.recipe;

const getDefaultCollectionName = (type) => getSystemCollectionConfig(type).name;

const escapeRegex = (value) => String(value || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const getCollectionTypeMismatchError = (targetType, collectionType) => {
  if (targetType === 'recipe' && collectionType === 'post') {
    return createServiceError('Không thể lưu công thức vào bộ sưu tập bài viết.', 400);
  }
  if (targetType === 'post' && collectionType === 'recipe') {
    return createServiceError('Không thể lưu bài viết vào bộ sưu tập công thức.', 400);
  }
  return createServiceError('Collection type mismatch', 400);
};

const normalizeCollectionIds = (collectionIds) => {
  const rawIds = Array.isArray(collectionIds)
    ? collectionIds
    : collectionIds
      ? [collectionIds]
      : [];

  const ids = Array.from(
    new Set(rawIds.map((item) => normalizeString(String(item))).filter(Boolean))
  );

  if (ids.some((id) => !mongoose.isValidObjectId(id))) {
    throw new Error('Invalid collectionId');
  }

  return ids;
};

const validateTargetInput = (targetType, targetId) => {
  validateTargetType(targetType);

  if (!mongoose.isValidObjectId(targetId)) {
    throw new Error('Invalid targetId');
  }
};

const validateCollectionId = (collectionId) => {
  if (!mongoose.isValidObjectId(collectionId)) {
    throw new Error('Invalid collectionId');
  }
};

const getTargetModel = (targetType) => {
  if (targetType === 'recipe') return Recipe;
  if (targetType === 'post') return Post;
  return null;
};

const ensureTargetCanBeSaved = async ({ userId, targetType, targetId, session = null }) => {
  validateTargetInput(targetType, targetId);

  const Model = getTargetModel(targetType);
  const target = await withSession(Model.findOne(withNotSoftDeleted({ _id: targetId })), session);
  if (!target) {
    throw new Error('Target not found');
  }

  const ownerId = String(target.authorId?._id || target.authorId || '');
  if (targetType === 'post') {
    if (!(await canViewPost(target, userId))) {
      throw new Error('Target not public');
    }
  } else if (!target.isPublic && ownerId !== String(userId)) {
    throw new Error('Target not public');
  }

  return target;
};

const adjustCollectionCounts = async (collectionIds, delta, session = null) => {
  if (!Array.isArray(collectionIds) || collectionIds.length === 0 || delta === 0) return;

  const counts = collectionIds.reduce((map, collectionId) => {
    const key = String(collectionId);
    map.set(key, (map.get(key) || 0) + 1);
    return map;
  }, new Map());

  const updates = Array.from(counts.entries()).map(([collectionId, count]) => {
    const amount = delta * count;
    const filter = amount < 0
      ? { _id: collectionId, itemCount: { $gte: Math.abs(amount) } }
      : { _id: collectionId };
    return () => withSession(
      Collection.updateOne(filter, { $inc: { itemCount: amount } }),
      session
    );
  });

  if (!session) {
    await Promise.all(updates.map((update) => update()));
    return;
  }

  for (const update of updates) {
    await update();
  }
};

const updateTargetSaveCount = async ({ targetType, targetId, delta, session = null }) => {
  const Model = getTargetModel(targetType);
  if (!Model || delta === 0) return;

  const filter = delta < 0 ? { _id: targetId, saveCount: { $gt: 0 } } : { _id: targetId };
  await withSession(Model.updateOne(filter, { $inc: { saveCount: delta } }), session);
};

const createSaveIfMissing = async ({ userId, targetType, targetId, session = null }) => {
  const existing = await withSession(Save.findOne({ userId, targetType, targetId }), session);
  if (existing) return false;

  await ensureSavedItemLimit({ userId, session });

  try {
    await createDocument(Save, { userId, targetType, targetId }, session);
    return true;
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      return false;
    }
    throw error;
  }
};

const deleteSaveIfExists = async ({ userId, targetType, targetId, session = null }) => {
  const result = await withSession(
    Save.deleteOne({ userId, targetType, targetId }),
    session
  );
  return result.deletedCount > 0;
};

const createCollectionItems = async ({
  userId,
  targetType,
  targetId,
  collectionIds,
  session = null,
}) => {
  const insertedCollectionIds = [];

  for (const collectionId of collectionIds) {
    try {
      await createDocument(
        CollectionItem,
        { collectionId, userId, targetType, targetId },
        session
      );
      insertedCollectionIds.push(collectionId);
    } catch (error) {
      if (!isDuplicateKeyError(error)) {
        throw error;
      }
    }
  }

  await adjustCollectionCounts(insertedCollectionIds, 1, session);
  return insertedCollectionIds;
};

const removeCollectionItemsByIds = async ({ itemIds, collectionIds, session = null }) => {
  if (!Array.isArray(itemIds) || itemIds.length === 0) return 0;

  const result = await withSession(
    CollectionItem.deleteMany({ _id: { $in: itemIds } }),
    session
  );
  await adjustCollectionCounts(collectionIds, -1, session);
  return result.deletedCount;
};

const removeAllCollectionItemsForTarget = async ({ userId, targetType, targetId, session = null }) => {
  const items = await withSession(
    CollectionItem.find({ userId, targetType, targetId }).select('_id collectionId').lean(),
    session
  );
  if (items.length === 0) return 0;

  await removeCollectionItemsByIds({
    itemIds: items.map((item) => item._id),
    collectionIds: items.map((item) => item.collectionId),
    session,
  });
  return items.length;
};

const applySystemCollectionFields = async (collection, type, session = null, options = {}) => {
  const config = getSystemCollectionConfig(type);
  let changed = false;
  const preservedName = normalizeString(collection.name);

  const nextValues = {
    name: options.preserveName && preservedName ? preservedName : config.name,
    nameKey: config.nameKey,
    iconKey: config.iconKey,
    colorKey: config.colorKey,
    type,
    isDefault: true,
    isSystem: true,
    isPublic: false,
  };

  for (const [field, value] of Object.entries(nextValues)) {
    if (String(collection[field] ?? '') !== String(value ?? '')) {
      collection[field] = value;
      changed = true;
    }
  }

  if (changed) {
    await collection.save(buildSessionOptions(session));
  }

  return collection;
};

const getOrCreateDefaultCollection = async (userId, typeOrOptions = 'recipe', maybeOptions = {}) => {
  const type = typeof typeOrOptions === 'string' ? normalizeCollectionType(typeOrOptions) : 'recipe';
  const options = typeof typeOrOptions === 'string' ? maybeOptions : typeOrOptions || {};
  const session = options.session || null;
  const config = getSystemCollectionConfig(type);
  const defaultNameCandidates = LEGACY_DEFAULT_COLLECTION_NAMES[type] || [config.name];
  const shouldPreserveDefaultCollectionName = type === 'post';
  const typeCandidates = type === 'recipe'
    ? [{ type }, { type: { $exists: false } }, { type: null }]
    : [{ type }];

  const existing = await withSession(
    Collection.findOne({
      userId,
      type,
      $or: [{ nameKey: config.nameKey }, { isDefault: true }],
    }),
    session
  );
  if (existing) {
    return applySystemCollectionFields(existing, type, session, {
      preserveName: shouldPreserveDefaultCollectionName,
    });
  }

  const namedDefault = await withSession(
    Collection.findOne({
      userId,
      $and: [
        {
          $or: [
            { nameKey: config.nameKey },
            { name: { $in: defaultNameCandidates } },
          ],
        },
        { $or: typeCandidates },
      ],
    }),
    session
  );
  if (namedDefault) {
    return applySystemCollectionFields(namedDefault, type, session, {
      preserveName: shouldPreserveDefaultCollectionName,
    });
  }

  try {
    return await createDocument(
      Collection,
      {
        userId,
        name: config.name,
        nameKey: config.nameKey,
        iconKey: config.iconKey,
        colorKey: config.colorKey,
        description: '',
        coverImageUrl: '',
        type,
        isDefault: true,
        isSystem: true,
        isPublic: false,
      },
      session
    );
  } catch (error) {
    if (!isDuplicateKeyError(error)) {
      throw error;
    }

    const duplicateConflictConditions = [
      { nameKey: config.nameKey },
      { isDefault: true },
    ];
    if (type === 'post') {
      duplicateConflictConditions.push({ name: { $in: defaultNameCandidates } });
    }

    const duplicateFallbackFilter =
      type === 'post'
        ? {
            userId,
            $and: [
              {
                $or: duplicateConflictConditions,
              },
              { $or: typeCandidates },
            ],
          }
        : {
            userId,
            type,
            $or: duplicateConflictConditions,
          };

    const raced = await withSession(Collection.findOne(duplicateFallbackFilter), session);
    if (raced) {
      return applySystemCollectionFields(raced, type, session, {
        preserveName: shouldPreserveDefaultCollectionName,
      });
    }
    throw error;
  }
};

const ensureCollectionLimit = async ({ userId }) => {
  const user = await User.findById(userId).select('premium').lean();
  if (!user) {
    throw createServiceError('User not found', 404);
  }

  if (hasActivePremium(user.premium)) return;

  await Promise.all(VALID_TARGET_TYPES.map((type) => getOrCreateDefaultCollection(userId, type)));

  const collectionCount = await Collection.countDocuments({ userId });
  if (collectionCount >= BASIC_COLLECTION_LIMIT) {
    throw createServiceError(COLLECTION_LIMIT_EXCEEDED_MESSAGE, 403);
  }
};

const ensureSavedItemLimit = async () => {
  // Placeholder for future limits: Basic 30 saved items, Premium unlimited.
};

const normalizeCollectionPayload = (payload = {}, { requireName = false, includeType = false } = {}) => {
  payload = payload || {};
  const data = {};

  if (requireName || Object.prototype.hasOwnProperty.call(payload, 'name')) {
    const name = normalizeString(payload.name);
    if (!name) throw new Error('Collection name required');
    if (name.length > 60) throw new Error('Collection name too long');
    data.name = name;
  }

  if (Object.prototype.hasOwnProperty.call(payload, 'description')) {
    const description = normalizeString(payload.description);
    if (description.length > 200) throw new Error('Collection description too long');
    data.description = description;
  }

  if (Object.prototype.hasOwnProperty.call(payload, 'coverImageUrl')) {
    data.coverImageUrl = normalizeString(payload.coverImageUrl);
  }

  if (Object.prototype.hasOwnProperty.call(payload, 'iconKey')) {
    const iconKey = normalizeString(payload.iconKey);
    if (!isValidCollectionIconKey(iconKey)) {
      throw new Error('Invalid collection icon');
    }
    data.iconKey = iconKey;
  }

  if (Object.prototype.hasOwnProperty.call(payload, 'colorKey')) {
    const colorKey = normalizeString(payload.colorKey);
    if (!isValidCollectionColorKey(colorKey)) {
      throw new Error('Invalid collection color');
    }
    data.colorKey = colorKey;
  }

  if (Object.prototype.hasOwnProperty.call(payload, 'isPublic')) {
    data.isPublic = Boolean(payload.isPublic);
  }

  if (includeType) {
    data.type = normalizeCollectionType(payload.type);
  }

  return data;
};

const createCollection = async (userId, payload = {}) => {
  await ensureCollectionLimit({ userId });
  const data = normalizeCollectionPayload(payload, { requireName: true, includeType: true });

  try {
    return await Collection.create({
      userId,
      name: data.name,
      nameKey: null,
      iconKey: data.iconKey || DEFAULT_COLLECTION_ICON_KEY,
      colorKey: data.colorKey || DEFAULT_COLLECTION_COLOR_KEY,
      description: data.description || '',
      coverImageUrl: data.coverImageUrl || '',
      isPublic: data.isPublic || false,
      type: data.type,
      isDefault: false,
      isSystem: false,
    });
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      throw new Error('Duplicate collection name');
    }
    throw error;
  }
};

const getMyCollections = async (userId, filters = {}) => {
  const query = { userId };
  if (filters.type) {
    query.type = normalizeCollectionType(filters.type);
  }

  if (filters.type) {
    await getOrCreateDefaultCollection(userId, query.type);
  } else {
    await Promise.all(VALID_TARGET_TYPES.map((type) => getOrCreateDefaultCollection(userId, type)));
  }

  let targetCollectionIds = new Set();
  if (filters.targetType && filters.targetId) {
    validateTargetInput(filters.targetType, filters.targetId);
    const targetType = normalizeCollectionType(filters.targetType);
    if (query.type && query.type !== targetType) {
      throw getCollectionTypeMismatchError(targetType, query.type);
    }

    const targetItems = await CollectionItem.find({
      userId,
      targetType,
      targetId: filters.targetId,
    }).select('collectionId').lean();
    targetCollectionIds = new Set(targetItems.map((item) => String(item.collectionId)));
  }

  const collections = await Collection.find(query)
    .sort({ isDefault: -1, createdAt: -1 })
    .lean();

  return collections.map((collection) => ({
    ...normalizeCollectionAppearance(collection),
    type: normalizeCollectionType(collection.type),
    hasTarget: targetCollectionIds.has(String(collection._id)),
  })).sort((a, b) => {
    if (a.isDefault && !b.isDefault) return -1;
    if (!a.isDefault && b.isDefault) return 1;
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });
};

const getUserPublicCollections = async (userId, filters = {}) => {
  const query = { userId, isPublic: true };
  
  if (filters.search) {
    query.name = { $regex: escapeRegex(filters.search), $options: 'i' };
  }

  const { safePage, safeLimit, skip } = normalizePagination(filters.page, filters.limit);

  const [total, collections] = await Promise.all([
    Collection.countDocuments(query),
    Collection.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(safeLimit)
      .lean()
  ]);

  return {
    data: collections.map((collection) => ({
      ...normalizeCollectionAppearance(collection),
      type: normalizeCollectionType(collection.type),
    })),
    pagination: {
      page: safePage,
      limit: safeLimit,
      total,
      totalPages: Math.ceil(total / safeLimit),
      hasMore: skip + collections.length < total
    }
  };
};

const updateCollection = async (userId, collectionId, payload = {}) => {
  validateCollectionId(collectionId);

  const collection = await Collection.findOne({ _id: collectionId, userId });
  if (!collection) {
    throw new Error('Collection not found');
  }

  const protectedSystemFields = ['name', 'nameKey', 'iconKey', 'colorKey', 'type', 'isDefault'];
  if (
    collection.isSystem &&
    protectedSystemFields.some((field) => Object.prototype.hasOwnProperty.call(payload, field))
  ) {
    throw new Error('System collection protected fields cannot be updated');
  }

  const data = normalizeCollectionPayload(payload);
  if (collection.isDefault && Object.prototype.hasOwnProperty.call(data, 'name')) {
    throw new Error('Default collection cannot be renamed');
  }

  Object.assign(collection, data);

  try {
    await collection.save();
    return normalizeCollectionAppearance(collection);
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      throw new Error('Duplicate collection name');
    }
    throw error;
  }
};

const deleteCollectionWithOptionalSession = async ({ userId, collectionId, session = null }) => {
  validateCollectionId(collectionId);

  const collection = await withSession(Collection.findOne({ _id: collectionId, userId }), session);
  if (!collection) {
    throw new Error('Collection not found');
  }
  if (collection.isSystem || collection.isDefault) {
    throw new Error('System collection cannot be deleted');
  }

  const collectionType = normalizeCollectionType(collection.type);
  const items = await withSession(
    CollectionItem.find({ collectionId, userId }).select('_id collectionId targetType targetId').lean(),
    session
  );
  const mismatchedCount = items.filter((item) => item.targetType !== collectionType).length;
  if (mismatchedCount > 0) {
    console.warn(
      `[collections:deleteCollection] deleting ${mismatchedCount} mismatched items in collection ${collectionId}`
    );
  }

  await removeCollectionItemsByIds({
    itemIds: items.map((item) => item._id),
    collectionIds: items.map((item) => item.collectionId),
    session,
  });

  let removedSaveCount = 0;
  for (const item of items) {
    const remaining = await withSession(
      CollectionItem.exists({
        userId,
        targetType: item.targetType,
        targetId: item.targetId,
      }),
      session
    );

    if (!remaining) {
      const saveDeleted = await deleteSaveIfExists({
        userId,
        targetType: item.targetType,
        targetId: item.targetId,
        session,
      });
      if (saveDeleted) {
        await updateTargetSaveCount({
          targetType: item.targetType,
          targetId: item.targetId,
          delta: -1,
          session,
        });
        removedSaveCount += 1;
      }
    }
  }

  await withSession(Collection.deleteOne({ _id: collectionId, userId }), session);

  return {
    deleted: true,
    removedItemCount: items.length,
    removedSaveCount,
  };
};

const deleteCollection = async (userId, collectionId) =>
  runWithOptionalTransaction((session) =>
    deleteCollectionWithOptionalSession({ userId, collectionId, session })
  );

const assertCollectionsMatchTargetType = (collections, targetType) => {
  const mismatch = collections.find((collection) => normalizeCollectionType(collection.type) !== targetType);
  if (mismatch) {
    throw getCollectionTypeMismatchError(targetType, normalizeCollectionType(mismatch.type));
  }
};

const resolveOwnedCollections = async ({
  userId,
  targetType,
  collectionIds,
  useDefaultWhenEmpty,
  session = null,
}) => {
  validateTargetType(targetType);
  const ids = normalizeCollectionIds(collectionIds);
  if (ids.length === 0 && useDefaultWhenEmpty) {
    const defaultCollection = await getOrCreateDefaultCollection(userId, targetType, { session });
    return [defaultCollection];
  }

  if (ids.length === 0) return [];

  const collections = await withSession(
    Collection.find({ _id: { $in: ids }, userId }),
    session
  );

  if (collections.length !== ids.length) {
    throw new Error('Collection not found');
  }

  assertCollectionsMatchTargetType(collections, targetType);
  return collections;
};

const addTargetToCollectionsWithOptionalSession = async ({
  userId,
  targetType,
  targetId,
  collectionIds,
  session = null,
}) => {
  const normalizedCollectionIds = normalizeCollectionIds(collectionIds);
  if (normalizedCollectionIds.length === 0) {
    return syncTargetCollectionsWithOptionalSession({
      userId,
      targetType,
      targetId,
      collectionIds: normalizedCollectionIds,
      session,
    });
  }

  await ensureTargetCanBeSaved({ userId, targetType, targetId, session });

  const collections = await resolveOwnedCollections({
    userId,
    targetType,
    collectionIds: normalizedCollectionIds,
    useDefaultWhenEmpty: false,
    session,
  });
  const targetCollectionIds = collections.map((collection) => collection._id);

  const saveCreated = await createSaveIfMissing({ userId, targetType, targetId, session });
  if (saveCreated) {
    await updateTargetSaveCount({ targetType, targetId, delta: 1, session });
  }

  const insertedCollectionIds = await createCollectionItems({
    userId,
    targetType,
    targetId,
    collectionIds: targetCollectionIds,
    session,
  });

  return {
    saved: true,
    saveCreated,
    addedCollectionIds: insertedCollectionIds,
  };
};

const addTargetToCollections = async (userId, targetType, targetId, collectionIds = []) =>
  runWithOptionalTransaction((session) =>
    addTargetToCollectionsWithOptionalSession({
      userId,
      targetType,
      targetId,
      collectionIds,
      session,
    })
  );

const addTargetToDefaultCollection = async ({ userId, targetType, targetId, session = null }) => {
  validateTargetInput(targetType, targetId);
  const defaultCollection = await getOrCreateDefaultCollection(userId, targetType, { session });
  const insertedCollectionIds = await createCollectionItems({
    userId,
    targetType,
    targetId,
    collectionIds: [defaultCollection._id],
    session,
  });

  return {
    defaultCollectionId: defaultCollection._id,
    added: insertedCollectionIds.length > 0,
  };
};

const removeTargetFromDefaultCollection = async ({ userId, targetType, targetId, session = null }) => {
  validateTargetInput(targetType, targetId);
  const defaultCollection = await getOrCreateDefaultCollection(userId, targetType, { session });
  const item = await withSession(
    CollectionItem.findOne({
      collectionId: defaultCollection._id,
      userId,
      targetType,
      targetId,
    }),
    session
  );

  if (item) {
    await removeCollectionItemsByIds({
      itemIds: [item._id],
      collectionIds: [defaultCollection._id],
      session,
    });
  }

  const remaining = await withSession(
    CollectionItem.exists({ userId, targetType, targetId }),
    session
  );

  if (!remaining) {
    const saveDeleted = await deleteSaveIfExists({ userId, targetType, targetId, session });
    if (saveDeleted) {
      await updateTargetSaveCount({ targetType, targetId, delta: -1, session });
    }
    return { removed: Boolean(item), saved: false, saveDeleted };
  }

  return { removed: Boolean(item), saved: true, saveDeleted: false };
};

const removeTargetFromAllCollections = async ({ userId, targetType, targetId, session = null }) => {
  validateTargetInput(targetType, targetId);
  return removeAllCollectionItemsForTarget({ userId, targetType, targetId, session });
};

const removeTargetFromCollectionWithOptionalSession = async ({
  userId,
  targetType,
  targetId,
  collectionId,
  session = null,
}) => {
  validateTargetInput(targetType, targetId);
  validateCollectionId(collectionId);

  const collection = await withSession(Collection.findOne({ _id: collectionId, userId }), session);
  if (!collection) {
    throw new Error('Collection not found');
  }
  const collectionType = normalizeCollectionType(collection.type);
  if (collectionType !== targetType) {
    throw getCollectionTypeMismatchError(targetType, collectionType);
  }

  const item = await withSession(
    CollectionItem.findOne({ collectionId, userId, targetType, targetId }),
    session
  );
  if (!item) {
    return { removed: false, saved: true };
  }

  await removeCollectionItemsByIds({
    itemIds: [item._id],
    collectionIds: [collectionId],
    session,
  });

  const remaining = await withSession(
    CollectionItem.exists({ userId, targetType, targetId }),
    session
  );

  if (!remaining) {
    const saveDeleted = await deleteSaveIfExists({ userId, targetType, targetId, session });
    if (saveDeleted) {
      await updateTargetSaveCount({ targetType, targetId, delta: -1, session });
    }
    return { removed: true, saved: false };
  }

  return { removed: true, saved: true };
};

const removeTargetFromCollection = async (userId, targetType, targetId, collectionId) =>
  runWithOptionalTransaction((session) =>
    removeTargetFromCollectionWithOptionalSession({
      userId,
      targetType,
      targetId,
      collectionId,
      session,
    })
  );

const syncTargetCollectionsWithOptionalSession = async ({
  userId,
  targetType,
  targetId,
  collectionIds,
  session = null,
}) => {
  validateTargetInput(targetType, targetId);
  const targetCollectionIds = normalizeCollectionIds(collectionIds);

  if (targetCollectionIds.length > 0) {
    await ensureTargetCanBeSaved({ userId, targetType, targetId, session });
  }

  const collections = await resolveOwnedCollections({
    userId,
    targetType,
    collectionIds: targetCollectionIds,
    useDefaultWhenEmpty: false,
    session,
  });
  const desiredIds = collections.map((collection) => String(collection._id));
  const desiredSet = new Set(desiredIds);

  const existingItems = await withSession(
    CollectionItem.find({ userId, targetType, targetId }).select('_id collectionId').lean(),
    session
  );
  const existingSet = new Set(existingItems.map((item) => String(item.collectionId)));

  if (desiredIds.length === 0) {
    await removeCollectionItemsByIds({
      itemIds: existingItems.map((item) => item._id),
      collectionIds: existingItems.map((item) => item.collectionId),
      session,
    });

    const saveDeleted = await deleteSaveIfExists({ userId, targetType, targetId, session });
    if (saveDeleted) {
      await updateTargetSaveCount({ targetType, targetId, delta: -1, session });
    }

    return { saved: false, addedCollectionIds: [], removedCollectionIds: Array.from(existingSet) };
  }

  const saveCreated = await createSaveIfMissing({ userId, targetType, targetId, session });
  if (saveCreated) {
    await updateTargetSaveCount({ targetType, targetId, delta: 1, session });
  }

  const idsToAdd = desiredIds.filter((collectionId) => !existingSet.has(collectionId));
  const itemsToRemove = existingItems.filter((item) => !desiredSet.has(String(item.collectionId)));

  const addedCollectionIds = await createCollectionItems({
    userId,
    targetType,
    targetId,
    collectionIds: idsToAdd,
    session,
  });
  await removeCollectionItemsByIds({
    itemIds: itemsToRemove.map((item) => item._id),
    collectionIds: itemsToRemove.map((item) => item.collectionId),
    session,
  });

  return {
    saved: true,
    saveCreated,
    addedCollectionIds,
    removedCollectionIds: itemsToRemove.map((item) => String(item.collectionId)),
  };
};

const syncTargetCollections = async (userId, targetType, targetId, collectionIds = []) =>
  runWithOptionalTransaction((session) =>
    syncTargetCollectionsWithOptionalSession({
      userId,
      targetType,
      targetId,
      collectionIds,
      session,
    })
  );

const getViewableCollection = async (viewerId, collectionId) => {
  validateCollectionId(collectionId);

  const collection = await Collection.findById(collectionId).lean();
  if (!collection) {
    throw new Error('Collection not found');
  }

  const isOwner = viewerId && String(collection.userId) === String(viewerId);
  if (!collection.isPublic && !isOwner) {
    throw new Error('Collection forbidden');
  }

  return {
    collection: {
      ...normalizeCollectionAppearance(collection),
      type: normalizeCollectionType(collection.type),
    },
    isOwner,
  };
};

const getCollectionDetail = async (viewerId, collectionId) => {
  const { collection } = await getViewableCollection(viewerId, collectionId);
  return collection;
};

const getCollectionItems = async (viewerId, collectionId, options = {}) => {
  const { collection, isOwner } = await getViewableCollection(viewerId, collectionId);
  const collectionType = normalizeCollectionType(collection.type);
  const { safePage, safeLimit, skip } = normalizePagination(options.page, options.limit);
  const itemFilter = { collectionId, targetType: collectionType };

  const [total, items, mismatchedCount] = await Promise.all([
    CollectionItem.countDocuments(itemFilter),
    CollectionItem.find(itemFilter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(safeLimit)
      .lean(),
    CollectionItem.countDocuments({ collectionId, targetType: { $ne: collectionType } }),
  ]);
  if (mismatchedCount > 0) {
    console.warn(
      `[collections:getCollectionItems] ignored ${mismatchedCount} mismatched items in collection ${collectionId}`
    );
  }

  const recipeIds = items
    .filter((item) => item.targetType === 'recipe')
    .map((item) => item.targetId);
  const postIds = items
    .filter((item) => item.targetType === 'post')
    .map((item) => item.targetId);

  const recipeFilter = withNotSoftDeleted({ _id: { $in: recipeIds } });
  const postFilter = withNotSoftDeleted({ _id: { $in: postIds } });
  if (!isOwner) {
    recipeFilter.isPublic = true;
  }
  const viewablePostFilter = isOwner
    ? postFilter
    : {
        $and: [
          postFilter,
          await buildPostAccessFilter(viewerId),
        ],
      };

  const [recipes, posts] = await Promise.all([
    recipeIds.length > 0
      ? Recipe.find(recipeFilter)
          .select('title description coverImageUrl authorId saveCount averageRating ratingCount viewCount isPublic createdAt updatedAt ingredientItems steps tags cookTimeMin servings')
          .populate({ path: 'authorId', select: 'uid displayName name username avatarUrl premium' })
          .lean()
      : [],
    postIds.length > 0
      ? Post.find(viewablePostFilter)
          .select('content authorId recipeIds recipeLayout isPublic visibility likeCount saveCount viewCount commentCount createdAt updatedAt')
          .populate({ path: 'authorId', select: 'uid displayName name username avatarUrl premium' })
          .populate({ path: 'recipeIds', match: NOT_SOFT_DELETED_FILTER, select: 'title coverImageUrl isPublic authorId' })
          .lean()
      : [],
  ]);

  const recipeMap = new Map(recipes.map((item) => [String(item._id), attachDifficultyToRecipe(item)]));
  const postMap = new Map(posts.map((item) => [String(item._id), item]));

  const data = items
    .map((item) => {
      const key = String(item.targetId);
      const target = item.targetType === 'recipe' ? recipeMap.get(key) : postMap.get(key);
      if (!target) return null;
      return { ...item, target };
    })
    .filter(Boolean);

  return {
    collection,
    data,
    pagination: {
      page: safePage,
      limit: safeLimit,
      total,
      totalPages: Math.ceil(total / safeLimit),
    },
  };
};

module.exports = {
  DEFAULT_COLLECTION_NAMES,
  LEGACY_DEFAULT_COLLECTION_NAME,
  ensureSavedItemLimit,
  getOrCreateDefaultCollection,
  createCollection,
  getMyCollections,
  getUserPublicCollections,
  updateCollection,
  deleteCollection,
  addTargetToCollections,
  addTargetToDefaultCollection,
  removeTargetFromDefaultCollection,
  removeTargetFromAllCollections,
  removeTargetFromCollection,
  syncTargetCollections,
  getCollectionDetail,
  getCollectionItems,
};
