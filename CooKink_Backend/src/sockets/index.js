const { Server } = require('socket.io');
const socketAuth = require('./socketAuth');

const DEFAULT_CORS_ORIGINS = ['http://localhost:5173', 'http://127.0.0.1:5173'];

const userSockets = new Map(); // Map<userId, Set<socketId>>
let globalIo = null;

const setupSockets = (server, options = {}) => {
  const registerChatHandlers = require('./chat.socket');

  const allowedCorsOrigins = Array.from(
    new Set([...(options.allowedCorsOrigins || []), ...DEFAULT_CORS_ORIGINS]),
  );

  const io = new Server(server, {
    cors: {
      origin(origin, callback) {
        if (!origin || allowedCorsOrigins.includes(origin)) {
          callback(null, true);
          return;
        }
        callback(new Error(`Socket.IO CORS blocked origin: ${origin}`));
      },
      credentials: true,
    },
  });

  globalIo = io;

  io.use(socketAuth);
  
  io.on('connection', (socket) => {
    const userId = socket.userId;
    
    // Add to userSockets map
    if (!userSockets.has(userId)) {
      userSockets.set(userId, new Set());
    }
    userSockets.get(userId).add(socket.id);

    registerChatHandlers(io, socket);

    socket.on('disconnect', () => {
      // Remove from userSockets map
      if (userSockets.has(userId)) {
        const userSet = userSockets.get(userId);
        userSet.delete(socket.id);
        if (userSet.size === 0) {
          userSockets.delete(userId);
        }
      }
    });
  });

  return io;
};

const sendToUser = (userId, event, payload) => {
  if (!globalIo) {
    return;
  }
  const strId = String(userId);
  const userSet = userSockets.get(strId);
  if (userSet) {
    userSet.forEach((socketId) => {
      globalIo.to(socketId).emit(event, payload);
    });
  }
};

module.exports = {
  setupSockets,
  sendToUser
};
