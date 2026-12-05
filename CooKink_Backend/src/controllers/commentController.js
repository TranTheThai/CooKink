const commentService = require('../services/commentService');

const createComment = async (req, res) => {
  try {
    const postId = req.params.postId || req.params.id || req.body.postId;
    const content = String(req.body.content || '').trim();
    const parentCommentId = req.body.parentCommentId || null;

    if (!postId) return res.status(400).json({ message: 'Missing postId' });
    if (!content) return res.status(400).json({ message: 'Missing content' });

    const comment = await commentService.createComment(
      postId,
      req.user.id,
      content,
      parentCommentId
    );

    res.status(201).json(comment);
  } catch (error) {
    if (error.message === 'Post not found') {
      return res.status(404).json({ message: error.message });
    }
    if (error.message === 'Parent comment not found') {
      return res.status(404).json({ message: error.message });
    }
    res.status(500).json({ message: 'Internal server error' });
  }
};

const updateComment = async (req, res) => {
  try {
    const postId = req.params.postId || req.params.id || req.body.postId;
    const commentId = req.params.commentId || req.params.id || req.body.commentId;
    const content = String(req.body.content || '').trim();

    if (!postId) return res.status(400).json({ message: 'Missing postId' });
    if (!commentId) return res.status(400).json({ message: 'Missing commentId' });
    if (!content) return res.status(400).json({ message: 'Missing content' });

    const updated = await commentService.updateComment(postId, commentId, req.user.id, content);
    res.status(200).json(updated);
  } catch (error) {
    if (error.message === 'Missing content') {
      return res.status(400).json({ message: error.message });
    }
    if (error.message === 'Comment not found') {
      return res.status(404).json({ message: error.message });
    }
    if (error.message === 'Forbidden') {
      return res.status(403).json({ message: 'Bạn không có quyền sửa bình luận này' });
    }
    if (error.message === 'Comment deleted') {
      return res.status(409).json({ message: 'Bình luận đã bị xoá, không thể chỉnh sửa' });
    }
    res.status(500).json({ message: 'Internal server error' });
  }
};

const deleteComment = async (req, res) => {
  try {
    const postId = req.params.postId || req.params.id || req.body.postId;
    const commentId = req.params.commentId || req.params.id || req.body.commentId;

    if (!postId) return res.status(400).json({ message: 'Missing postId' });
    if (!commentId) return res.status(400).json({ message: 'Missing commentId' });

    const result = await commentService.deleteComment(postId, commentId, req.user.id);
    res.status(200).json(result);
  } catch (error) {
    if (error.message === 'Comment not found') {
      return res.status(404).json({ message: error.message });
    }
    if (error.message === 'Forbidden') {
      return res.status(403).json({ message: 'Bạn không có quyền xoá bình luận này' });
    }
    if (error.message === 'Comment already deleted') {
      return res.status(409).json({ message: 'Bình luận đã được xoá trước đó' });
    }
    res.status(500).json({ message: 'Internal server error' });
  }
};

const toggleLike = async (req, res) => {
  try {
    const postId = req.params.postId || req.params.id || req.body.postId;
    const commentId = req.params.commentId || req.params.id || req.body.commentId;
    if (!postId) return res.status(400).json({ message: 'Missing postId' });
    if (!commentId) return res.status(400).json({ message: 'Missing commentId' });

    const result = await commentService.toggleLike(postId, commentId, req.user.id);
    res.status(200).json(result);
  } catch (error) {
    if (error.message === 'Comment not found') {
      return res.status(404).json({ message: error.message });
    }
    if (error.message === 'Comment deleted') {
      return res.status(409).json({ message: 'Bình luận đã bị xoá, không thể thích' });
    }
    res.status(500).json({ message: 'Internal server error' });
  }
};

const getPostComments = async (req, res) => {
  try {
    const postId = req.params.postId || req.params.id || req.query.postId;
    if (!postId) return res.status(400).json({ message: 'Missing postId' });

    const data = await commentService.getPostComments(
      postId,
      req.query.page,
      req.query.limit,
      req.user?.id || null
    );
    res.status(200).json(data);
  } catch (error) {
    if (error.message === 'Post not found') {
      return res.status(404).json({ message: error.message });
    }
    res.status(500).json({ message: 'Internal server error' });
  }
};

const getThread = async (req, res) => {
  try {
    const rootCommentId = req.params.rootCommentId || req.params.id || req.query.rootCommentId;
    if (!rootCommentId) return res.status(400).json({ message: 'Missing rootCommentId' });

    const comments = await commentService.getThread(rootCommentId, req.user?.id || null);
    res.status(200).json({ data: comments });
  } catch (error) {
    res.status(500).json({ message: 'Internal server error' });
  }
};

module.exports = {
  createComment,
  updateComment,
  deleteComment,
  toggleLike,
  getPostComments,
  getThread,
};
