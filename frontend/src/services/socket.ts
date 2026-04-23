import { io, type Socket } from 'socket.io-client';
import type { ClientToServerEvents, ServerToClientEvents } from '../types/index.js';

export type TypedSocketClient = Socket<
  ServerToClientEvents,
  ClientToServerEvents
>;

const backendUrl = import.meta.env.VITE_BACKEND_URL;
const useSameOrigin =
  typeof backendUrl !== 'string' || backendUrl.trim() === '';

export const socket: TypedSocketClient = useSameOrigin
  ? io({
      path: '/socket.io/',
      transports: ['websocket', 'polling'],
      autoConnect: false,
    })
  : io(backendUrl.replace(/\/$/, ''), {
      transports: ['websocket', 'polling'],
      autoConnect: false,
    });

export function connectSocket(): void {
  socket.connect();
}

export function disconnectSocket(): void {
  socket.disconnect();
}
