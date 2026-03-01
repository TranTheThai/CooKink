const { createPost } = require('../services/postService');

const createPostHandler = async (req, res) => {
  try {
    const content = String(req.body.content || '').trim();
    const recipeIds = req.body.recipeIds || [];

    if (!content) {
      return res.status(400).json({ message: 'Missing content' });
    }

    const post = await createPost(req.user.id, content, recipeIds);
    res.status(201).json(post);
  } catch (error) {
    if (error.message === 'Recipe ownership mismatch') {
      return res.status(403).json({ message: error.message });
    }
    if (error.message === 'Missing parameters') {
      return res.status(400).json({ message: error.message });
    }
    res.status(500).json({ message: 'Internal server error' });
  }
};

module.exports = { createPostHandler };
