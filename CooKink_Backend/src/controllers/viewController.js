const { trackView } = require('../services/viewService');
const { resolveRecipeObjectIdByIdentifier } = require('../utils/recipeIdentity');

const trackRecipeViewHandler = async (req, res) => {
  try {
    const targetId = await resolveRecipeObjectIdByIdentifier(req.params.id);
    if (!targetId) {
      return res.status(404).json({ message: 'Target not found' });
    }

    const result = await trackView({
      targetType: 'recipe',
      targetId,
      userId: req.user?.id || null,
      ip: req.headers['x-forwarded-for'] || req.ip,
      userAgent: req.headers['user-agent'] || '',
    });
    return res.status(200).json(result);
  } catch (error) {
    if (error.message === 'Invalid targetType' || error.message === 'Invalid targetId') {
      return res.status(400).json({ message: error.message });
    }
    if (error.message === 'Target not found') {
      return res.status(404).json({ message: error.message });
    }
    if (error.message === 'Forbidden') {
      return res.status(403).json({ message: error.message });
    }
    return res.status(500).json({ message: 'Internal server error' });
  }
};

const trackPostViewHandler = async (req, res) => {
  try {
    const result = await trackView({
      targetType: 'post',
      targetId: req.params.id,
      userId: req.user?.id || null,
      ip: req.headers['x-forwarded-for'] || req.ip,
      userAgent: req.headers['user-agent'] || '',
    });
    return res.status(200).json(result);
  } catch (error) {
    if (error.message === 'Invalid targetType' || error.message === 'Invalid targetId') {
      return res.status(400).json({ message: error.message });
    }
    if (error.message === 'Target not found') {
      return res.status(404).json({ message: error.message });
    }
    if (error.message === 'Forbidden') {
      return res.status(403).json({ message: error.message });
    }
    return res.status(500).json({ message: 'Internal server error' });
  }
};

module.exports = { trackRecipeViewHandler, trackPostViewHandler };
