
import { io } from 'socket.io-client';

const SOCKET_URL = process.env.EXPO_PUBLIC_SOCKET_URL?.trim().replace(/\/+$/, '');

if (!SOCKET_URL || !SOCKET_URL.startsWith('https://')) {
  throw new Error('A valid HTTPS EXPO_PUBLIC_SOCKET_URL is required.');
}

let socket = null;
let activeToken = null;

export function connectSocket(token) {
  if (!token) {
    return null;
  }

  // Reuse the existing authenticated connection.
  if (socket && activeToken === token) {
    if (!socket.connected) {
      socket.connect();
    }
    return socket;
  }

  disconnectSocket();

  activeToken = token;

  socket = io(SOCKET_URL, {
    auth: {
      token,
    },
    autoConnect: true,
    reconnection: true,
    reconnectionAttempts: Infinity,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 10000,
    timeout: 20000,
  });

  socket.on('connect', () => {
    console.log('Socket connected:', socket.id);
  });

  socket.on('disconnect', (reason) => {
    console.log('Socket disconnected:', reason);
  });

  socket.on('connect_error', (error) => {
    console.warn('Socket connection failed:', error.message);
  });

  return socket;
}

export function disconnectSocket() {
  if (socket) {
    socket.disconnect();
    socket.removeAllListeners();
    socket = null;
  }

  activeToken = null;
}

export function getSocket() {
  return socket;
}

export function isSocketConnected() {
  return Boolean(socket?.connected);
}
