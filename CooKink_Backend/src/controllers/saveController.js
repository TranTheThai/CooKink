const { toggleSave } = require('../services/saveService');

const toggleSaveHandler = async (req, res) => {
  try {
    const targetType = req.body.targetType || req.query.targetType;
    const targetId = req.body.targetId || req.params.targetId || req.query.targetId;

    if (!targetType || !targetId) {
      return res.status(400).json({ message: 'Missing parameters' });
    }

    const result = await toggleSave(req.user.id, targetType, targetId);
    res.status(200).json(result);
  } catch (error) {
    if (error.message === 'Invalid targetType') {
      return res.status(400).json({ message: error.message });
    }
    if (error.message === 'Target not found') {
      return res.status(404).json({ message: error.message });
    }
    if (error.message === 'Missing parameters') {
      return res.status(400).json({ message: error.message });
    }
    res.status(500).json({ message: 'Internal server error' });
  }
};

module.exports = { toggleSaveHandler };
