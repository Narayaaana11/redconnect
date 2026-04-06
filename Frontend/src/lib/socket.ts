import { io, Socket } from 'socket.io-client';
import { getAuthToken, getAuthUser } from './auth';

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5001';

export type SocketStatus =
  | 'idle'
  | 'connecting'
  | 'connected'
  | 'reconnecting'
  | 'disconnected'
  | 'error';

let socket: Socket | null = null;
let socketStatus: SocketStatus = 'idle';
const socketStatusListeners = new Set<(status: SocketStatus) => void>();

const publishSocketStatus = (status: SocketStatus) => {
  socketStatus = status;
  socketStatusListeners.forEach((listener) => listener(status));
};

export const getSocketStatus = () => socketStatus;

export const onSocketStatusChange = (handler: (status: SocketStatus) => void) => {
  socketStatusListeners.add(handler);
  handler(socketStatus);

  return () => {
    socketStatusListeners.delete(handler);
  };
};

export const connectSocket = () => {
  const token = getAuthToken();

  if (socket) {
    socket.auth = { token };
    if (!socket.connected) {
      publishSocketStatus('connecting');
      socket.connect();
    }
    return socket;
  }

  socket = io(API_BASE, {
    auth: { token },
    transports: ['websocket'],
    autoConnect: false,
    reconnection: true,
    reconnectionDelay: 1000,
    reconnectionDelayMax: 8000,
    timeout: 10000,
  });

  socket.on('connect', () => {
    const user = getAuthUser();
    if (user?.id || user?._id) {
      const room = (user.id || user._id).toString();
      socket?.emit('join', room);
    }

    publishSocketStatus('connected');
  });

  socket.io.on('reconnect_attempt', () => {
    publishSocketStatus('reconnecting');
  });

  socket.io.on('reconnect', () => {
    publishSocketStatus('connected');
  });

  socket.on('disconnect', () => {
    publishSocketStatus('disconnected');
  });

  socket.on('connect_error', (error) => {
    console.error('Socket connection failed:', error.message);
    publishSocketStatus('error');
  });

  publishSocketStatus('connecting');
  socket.connect();

  return socket;
};

export const disconnectSocket = () => {
  if (!socket) return;
  socket.disconnect();
  socket = null;
  publishSocketStatus('disconnected');
};

export const onNewRequest = (handler: (payload: Record<string, unknown>) => void) => {
  const s = connectSocket();
  s.on('newRequest', handler);
  return () => s.off('newRequest', handler);
};

export const onRequestCreated = (handler: (payload: Record<string, unknown>) => void) => {
  const s = connectSocket();
  s.on('requestCreated', handler);
  return () => s.off('requestCreated', handler);
};

export const onAnalyticsUpdate = (handler: (payload: Record<string, unknown>) => void) => {
  const s = connectSocket();
  s.on('analyticsUpdated', handler);
  return () => s.off('analyticsUpdated', handler);
};

export const onDonationCreated = (handler: (payload: Record<string, unknown>) => void) => {
  const s = connectSocket();
  s.on('donationCreated', handler);
  return () => s.off('donationCreated', handler);
};

export const onSecurityLogCreated = (handler: (payload: Record<string, unknown>) => void) => {
  const s = connectSocket();
  s.on('securityLogCreated', handler);
  return () => s.off('securityLogCreated', handler);
};
