const {
  createPost,
  deletePost,
  getPostById,
  listPosts,
  updatePost,
} = require('../services/postService');
const { recordViewHistory } = require('../services/viewHistoryService');

const listPostsHandler = async (req, res) => {
  try {
    const owner = req.query.owner;
    if (owner === 'me' && !req.user) {
      return res.status(401).json({ message: 'Missing token' });
    }

    const result = await listPosts({
      owner,
      author: req.query.author || req.query.authorId,
      search: req.query.search,
      page: req.query.page,
      limit: req.query.limit,
      cursor: req.query.cursor,
      feedType: req.query.feedType,
      currentUserId: req.user?.id || null,
    });
    return res.status(200).json(result);
  } catch (error) {
    if (error.message === 'Missing auth') {
      return res.status(401).json({ message: 'Missing token' });
    }
    return res.status(500).json({ message: 'Internal server error' });
  }
};

const getPostHandler = async (req, res) => {
  try {
    const post = await getPostById({
      postId: req.params.id,
      currentUserId: req.user?.id || null,
    });
    
    if (req.user?.id) {
      recordViewHistory({
        userId: req.user.id,
        targetType: 'post',
        targetId: post._id
      }).catch(err => console.error('Failed to record post view history:', err));
    }
    
    return res.status(200).json(post);
  } catch (error) {
    if (error.message === 'Post not found') {
      return res.status(404).json({ message: error.message });
    }
    if (error.message === 'Forbidden') {
      return res.status(403).json({ message: error.message });
    }
    return res.status(500).json({ message: 'Internal server error' });
  }
};

const createPostHandler = async (req, res) => {
  try {
    const content = String(req.body.content || req.body.caption || '').trim();
    const recipeIds = req.body.recipeIds || [];
    const recipeLayout = req.body.recipeLayout;
    const visibility = req.body.visibility;

    if (!content && recipeIds.length === 0) {
      return res.status(400).json({ message: 'Missing content or recipes' });
    }

    const post = await createPost(req.user.id, content, recipeIds, recipeLayout, visibility);
    res.status(201).json(post);
  } catch (error) {
    if (error.message === 'Recipe ownership mismatch') {
      return res.status(403).json({ message: error.message });
    }
    if (error.message === 'Missing parameters') {
      return res.status(400).json({ message: error.message });
    }
    console.error('[createPostHandler] failed:', error.message);
    res.status(500).json({ message: 'Internal server error' });
  }
};

const updatePostHandler = async (req, res) => {
  try {
    const content = String(req.body.content || req.body.caption || '').trim();
    const recipeIds = Object.prototype.hasOwnProperty.call(req.body, 'recipeIds')
      ? Array.isArray(req.body.recipeIds)
        ? req.body.recipeIds
        : []
      : undefined;
    const recipeLayout = req.body.recipeLayout;
    const visibility = req.body.visibility;

    if (!content && (!recipeIds || recipeIds.length === 0)) {
      return res.status(400).json({ message: 'Missing content or recipes' });
    }

    const post = await updatePost({
      postId: req.params.id,
      authorId: req.user.id,
      content,
      recipeIds,
      recipeLayout,
      visibility,
      currentUserId: req.user.id,
    });

    return res.status(200).json(post);
  } catch (error) {
    if (error.message === 'Post not found') {
      return res.status(404).json({ message: error.message });
    }
    if (error.message === 'Forbidden' || error.message === 'Recipe ownership mismatch') {
      return res.status(403).json({ message: error.message });
    }
    if (error.message === 'Missing parameters' || error.message === 'Missing content') {
      return res.status(400).json({ message: error.message });
    }
    console.error('[updatePostHandler] failed:', error.message);
    return res.status(500).json({ message: 'Internal server error' });
  }
};

const deletePostHandler = async (req, res) => {
  try {
    const result = await deletePost({
      postId: req.params.id,
      authorId: req.user.id,
    });
    return res.status(200).json(result);
  } catch (error) {
    if (error.message === 'Post not found') {
      return res.status(404).json({ message: error.message });
    }
    if (error.message === 'Forbidden') {
      return res.status(403).json({ message: error.message });
    }
    if (error.message === 'Missing parameters') {
      return res.status(400).json({ message: error.message });
    }
    console.error('[deletePostHandler] failed:', error.message);
    return res.status(500).json({ message: 'Internal server error' });
  }
};

module.exports = {
  listPostsHandler,
  getPostHandler,
  createPostHandler,
  updatePostHandler,
  deletePostHandler,
};
