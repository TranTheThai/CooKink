import { io, type Socket } from 'socket.io-client';

let socket: Socket | null = null;
let activeToken = '';

const resolveSocketUrl = () => {
  const rawUrl =
    import.meta.env.VITE_API_URL ||
    import.meta.env.VITE_API_BASE_URL ||
    'http://localhost:5001/api';
  return String(rawUrl).replace(/\/api\/?$/, '').replace(/\/$/, '');
};

export const connectSocket = (token: string) => {
  if (socket && activeToken === token) {
    if (!socket.connected) socket.connect();
    return socket;
  }

  if (socket) {
    socket.disconnect();
  }

  activeToken = token;
  socket = io(resolveSocketUrl(), {
    auth: { token },
    transports: ['websocket'],
    autoConnect: true,
  });

  socket.on('connect_error', (err) => {
    const msg = err.message?.toLowerCase() || '';
    if (msg.includes('authentication error') || msg.includes('token')) {
      console.warn('[Socket] Auth error, stopping reconnect:', err.message);
      socket?.disconnect();
    }
  });

  return socket;
};

export const getSocket = () => socket;

export const disconnectSocket = () => {
  activeToken = '';
  if (socket) {
    socket.disconnect();
    socket = null;
  }
};
