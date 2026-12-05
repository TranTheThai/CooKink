const { toggleSave, listSaves } = require('../services/saveService');

const listSavesHandler = async (req, res) => {
  try {
    const result = await listSaves({
      userId: req.user.id,
      targetType: req.query.targetType,
      page: req.query.page,
      limit: req.query.limit,
    });
    return res.status(200).json(result);
  } catch (error) {
    if (error.message === 'Missing auth') {
      return res.status(401).json({ message: 'Missing token' });
    }
    if (error.message === 'Invalid targetType') {
      return res.status(400).json({ message: error.message });
    }
    return res.status(500).json({ message: 'Internal server error' });
  }
};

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
    if (error.message === 'Invalid targetId') {
      return res.status(400).json({ message: error.message });
    }
    if (error.message === 'Target not found') {
      return res.status(404).json({ message: error.message });
    }
    if (error.message === 'Target not public') {
      return res.status(403).json({ message: error.message });
    }
    if (error.message === 'Missing parameters') {
      return res.status(400).json({ message: error.message });
    }
    console.error('[saves:toggle] failed', {
      message: error?.message,
      code: error?.code,
      name: error?.name,
    });
    res.status(500).json({ message: 'Internal server error' });
  }
};

module.exports = { listSavesHandler, toggleSaveHandler };
