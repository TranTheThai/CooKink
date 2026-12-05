const viewHistoryService = require('../services/viewHistoryService');
const mongoose = require('mongoose');

const getViewHistory = async (req, res, next) => {
  try {
    const userId = req.user._id || req.user.id;
    let { type = 'all', limit = '10' } = req.query;

    if (!['all', 'recipe', 'post'].includes(type)) {
      type = 'all';
    }

    let parsedLimit = parseInt(limit, 10);
    if (isNaN(parsedLimit) || parsedLimit <= 0) {
      parsedLimit = 10;
    } else if (parsedLimit > 30) {
      parsedLimit = 30;
    }

    const history = await viewHistoryService.getViewHistory(userId, type, parsedLimit);

    res.status(200).json({
      success: true,
      message: 'View history fetched successfully',
      data: {
        items: history
      }
    });
  } catch (error) {
    next(error);
  }
};

const clearViewHistory = async (req, res, next) => {
  try {
    const userId = req.user._id || req.user.id;
    await viewHistoryService.clearViewHistory(userId);

    res.status(200).json({
      success: true,
      message: 'View history cleared successfully',
      data: null
    });
  } catch (error) {
    next(error);
  }
};

const removeViewHistoryItem = async (req, res, next) => {
  try {
    const userId = req.user._id || req.user.id;
    const { targetType, targetId } = req.params;

    if (!['post', 'recipe'].includes(targetType)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid target type',
        data: null
      });
    }

    if (!mongoose.isValidObjectId(targetId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid target ID',
        data: null
      });
    }

    await viewHistoryService.removeViewHistoryItem(userId, targetType, targetId);

    res.status(200).json({
      success: true,
      message: 'Item removed from view history successfully',
      data: null
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getViewHistory,
  clearViewHistory,
  removeViewHistoryItem
};
