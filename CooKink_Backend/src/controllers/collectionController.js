const {
  createCollection,
  getMyCollections,
  updateCollection,
  deleteCollection,
  addTargetToCollections,
  removeTargetFromCollection,
  syncTargetCollections,
  getCollectionDetail,
  getCollectionItems,
  getUserPublicCollections,
} = require('../services/collectionService');

const errorStatusMap = {
  'Missing parameters': 400,
  'User not found': 404,
  'Invalid collectionId': 400,
  'Invalid collection icon': 400,
  'Invalid collection color': 400,
  'Invalid collection type': 400,
  'Invalid targetId': 400,
  'Invalid targetType': 400,
  'Collection type mismatch': 400,
  'Collection name required': 400,
  'Collection name too long': 400,
  'Collection description too long': 400,
  'Duplicate collection name': 409,
  'Default collection cannot be renamed': 400,
  'Default collection cannot be deleted': 400,
  'System collection protected fields cannot be updated': 400,
  'System collection cannot be deleted': 400,
  'Collection not found': 404,
  'Target not found': 404,
  'Target not public': 403,
  'Collection forbidden': 403,
  'Tài khoản thường chỉ được tạo tối đa 3 bộ sưu tập. Nâng cấp Premium để tạo không giới hạn.': 403,
};

const sendSuccess = (res, status, message, data = null) =>
  res.status(status).json({ success: true, message, data });

const sendError = (res, error, context) => {
  const status = error.statusCode || errorStatusMap[error.message] || 500;
  if (status === 500) {
    console.error(`[collections:${context}] error`, error);
  }
  return res.status(status).json({
    success: false,
    message: status === 500 ? 'Internal server error' : error.message,
  });
};

const getMyCollectionsHandler = async (req, res) => {
  try {
    const collections = await getMyCollections(req.user.id, {
      type: req.query.type,
      targetType: req.query.targetType,
      targetId: req.query.targetId,
    });
    return sendSuccess(res, 200, 'Collections loaded', collections);
  } catch (error) {
    return sendError(res, error, 'getMyCollections');
  }
};

const getUserPublicCollectionsHandler = async (req, res) => {
  try {
    const result = await getUserPublicCollections(req.params.userId, {
      search: req.query.search,
      page: req.query.page,
      limit: req.query.limit,
    });
    return sendSuccess(res, 200, 'User public collections loaded', result);
  } catch (error) {
    return sendError(res, error, 'getUserPublicCollections');
  }
};

const createCollectionHandler = async (req, res) => {
  try {
    const collection = await createCollection(req.user.id, req.body);
    return sendSuccess(res, 201, 'Collection created', collection);
  } catch (error) {
    return sendError(res, error, 'createCollection');
  }
};

const updateCollectionHandler = async (req, res) => {
  try {
    const collection = await updateCollection(req.user.id, req.params.collectionId, req.body);
    return sendSuccess(res, 200, 'Collection updated', collection);
  } catch (error) {
    return sendError(res, error, 'updateCollection');
  }
};

const deleteCollectionHandler = async (req, res) => {
  try {
    const result = await deleteCollection(req.user.id, req.params.collectionId);
    return sendSuccess(res, 200, 'Collection deleted', result);
  } catch (error) {
    return sendError(res, error, 'deleteCollection');
  }
};

const getCollectionDetailHandler = async (req, res) => {
  try {
    const collection = await getCollectionDetail(req.user?.id, req.params.collectionId);
    return sendSuccess(res, 200, 'Collection loaded', collection);
  } catch (error) {
    return sendError(res, error, 'getCollectionDetail');
  }
};

const getCollectionItemsHandler = async (req, res) => {
  try {
    const result = await getCollectionItems(req.user?.id, req.params.collectionId, {
      page: req.query.page,
      limit: req.query.limit,
    });
    return sendSuccess(res, 200, 'Collection items loaded', result);
  } catch (error) {
    return sendError(res, error, 'getCollectionItems');
  }
};

const addTargetToCollectionsHandler = async (req, res) => {
  try {
    const { targetType, targetId, collectionIds } = req.body;
    if (!targetType || !targetId) {
      return sendError(res, new Error('Missing parameters'), 'addTargetToCollections');
    }

    const result = await addTargetToCollections(req.user.id, targetType, targetId, collectionIds);
    return sendSuccess(res, 200, 'Target added to collections', result);
  } catch (error) {
    return sendError(res, error, 'addTargetToCollections');
  }
};

const syncTargetCollectionsHandler = async (req, res) => {
  try {
    const { targetType, targetId, collectionIds } = req.body;
    if (!targetType || !targetId) {
      return sendError(res, new Error('Missing parameters'), 'syncTargetCollections');
    }

    const result = await syncTargetCollections(req.user.id, targetType, targetId, collectionIds);
    return sendSuccess(res, 200, 'Target collections synced', result);
  } catch (error) {
    return sendError(res, error, 'syncTargetCollections');
  }
};

const removeTargetFromCollectionHandler = async (req, res) => {
  try {
    const { targetType, targetId } = req.body;
    if (!targetType || !targetId) {
      return sendError(res, new Error('Missing parameters'), 'removeTargetFromCollection');
    }

    const result = await removeTargetFromCollection(
      req.user.id,
      targetType,
      targetId,
      req.params.collectionId
    );
    return sendSuccess(res, 200, 'Target removed from collection', result);
  } catch (error) {
    return sendError(res, error, 'removeTargetFromCollection');
  }
};

module.exports = {
  getMyCollectionsHandler,
  createCollectionHandler,
  updateCollectionHandler,
  deleteCollectionHandler,
  getCollectionDetailHandler,
  getCollectionItemsHandler,
  addTargetToCollectionsHandler,
  syncTargetCollectionsHandler,
  removeTargetFromCollectionHandler,
  getUserPublicCollectionsHandler,
};
