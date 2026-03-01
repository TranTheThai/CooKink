const { togglePostLike } = require('../services/postLikeService');

const togglePostLikeHandler = async (req, res) => {
  try {
    const postId = req.body.postId || req.params.postId || req.params.id;
    if (!postId) {
      return res.status(400).json({ message: 'Missing postId' });
    }

    const result = await togglePostLike(req.user.id, postId);
    res.status(200).json(result);
  } catch (error) {
    if (error.message === 'Post not found') {
      return res.status(404).json({ message: error.message });
    }
    if (error.message === 'Missing parameters') {
      return res.status(400).json({ message: error.message });
    }
    res.status(500).json({ message: 'Internal server error' });
  }
};

module.exports = { togglePostLikeHandler };
