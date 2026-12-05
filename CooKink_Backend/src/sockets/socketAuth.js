const jwt = require('jsonwebtoken');
const User = require('../models/User');

const socketAuth = async (socket, next) => {
  const token = socket.handshake?.auth?.token;
  if (!token) {
    return next(new Error('Missing token'));
  }

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET || 'secret');
    const userId = String(payload?.id || payload?._id || payload?.uid || '');

    if (!userId) {
      return next(new Error('Invalid token'));
    }

    const user = await User.findById(userId).select('_id role').lean();
    if (!user) {
      return next(new Error('Invalid token'));
    }

    socket.userId = String(user._id);
    socket.userRole = user.role === 'admin' ? 'admin' : 'user';
    return next();
  } catch (error) {
    return next(new Error('Invalid token'));
  }
};

module.exports = socketAuth;
