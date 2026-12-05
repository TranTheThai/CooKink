const jwt = require('jsonwebtoken');
const User = require('../models/User');

const requireAuth = async (req, res, next) => {
  const auth = req.headers.authorization || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7) : null;
  if (!token) return res.status(401).json({ message: 'Missing token' });

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET || 'secret');
    
    const user = await User.findById(payload.id || payload._id).select('status').lean();
    if (user && user.status === 'blocked') {
      return res.status(403).json({ message: 'Tài khoản của bạn đã bị khóa.' });
    }

    req.user = payload;
    return next();
  } catch (err) {
    return res.status(401).json({ message: 'Invalid token' });
  }
};

const optionalAuth = async (req, res, next) => {
  const auth = req.headers.authorization || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7) : null;
  if (!token) return next();

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET || 'secret');
    
    const user = await User.findById(payload.id || payload._id).select('status').lean();
    if (user && user.status === 'blocked') {
      return res.status(403).json({ message: 'Tài khoản của bạn đã bị khóa.' });
    }

    req.user = payload;
    return next();
  } catch (err) {
    return res.status(401).json({ message: 'Invalid token' });
  }
};

const protect = requireAuth;

const adminOnly = async (req, res, next) => {
  if (req.user && req.user.role === 'admin') {
    return next();
  }

  try {
    const userId = req.user?.id || req.user?._id;
    if (!userId) {
      return res.status(403).json({ message: 'Quyền truy cập bị từ chối' });
    }

    const user = await User.findById(userId).select('role').lean();
    if (user?.role === 'admin') {
      req.user = { ...(req.user || {}), role: 'admin' };
      return next();
    }
  } catch (error) {
    // fall through to forbidden
  }

  return res.status(403).json({ message: 'Quyền truy cập bị từ chối' });
};

module.exports = { requireAuth, optionalAuth, protect, adminOnly };
