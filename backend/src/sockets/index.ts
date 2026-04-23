import * as presenceService from '../services/presenceService.js';
import * as sessionService from '../services/sessionService.js';
import { registerSessionHandlers } from './sessionHandlers.js';
import { registerEditorHandlers } from './editorHandlers.js';
import type { TypedIOServer, TypedSocket } from './sessionHandlers.js';

export type { TypedIOServer, TypedSocket } from './sessionHandlers.js';

export function initializeSocket(io: TypedIOServer): void {
  io.on('connection', (socket: TypedSocket) => {
    registerSessionHandlers(io, socket);
    registerEditorHandlers(io, socket);

    socket.on('disconnect', () => {
      try {
        const entry = presenceService.getEntry(socket.id);
        const sessionId = presenceService.removeUser(socket.id);
        if (sessionId && entry) {
          sessionService.removeUser(sessionId, socket.id);
          io.to(sessionId).emit('user_left', {
            userId: entry.user.userId,
            users: presenceService.getUsers(sessionId),
          });
          io.to(sessionId).emit(
            'presence_update',
            presenceService.getUsers(sessionId),
          );
        }
      } catch (err) {
        console.error('Disconnect cleanup failed', err);
      }
    });
  });
}
