import { io, type Socket } from 'socket.io-client';
import { SERVER_HOST } from '../api/client';

let socket: Socket | null = null;

/** Mở kết nối thời gian thực, hoặc trả về kết nối đang có của cùng tài khoản. Bản web xác thực bằng cookie. */
export function initializeSocket(token?: string): Socket {
  const bearer = token === 'cookie' ? undefined : token;
  if (socket && (socket.auth as { token?: string }).token === bearer) return socket;
  socket?.disconnect();
  socket = io(SERVER_HOST, { auth: { token: bearer }, withCredentials: true, transports: ['websocket'], reconnectionDelayMax: 30_000 });
  return socket;
}

export const getSocket = () => socket;

export function disconnectSocket() {
  socket?.disconnect();
  socket = null;
}
