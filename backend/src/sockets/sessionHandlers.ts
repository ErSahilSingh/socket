import type { Server as IOServer } from 'socket.io';
import type { Socket } from 'socket.io';
import type {
  ClientToServerEvents,
  Message,
  ServerToClientEvents,
  SocketData,
} from '../types/index.js';
import * as sessionService from '../services/sessionService.js';
import * as presenceService from '../services/presenceService.js';
import { hydrateSessionMessages } from '../services/messageHistoryService.js';
import { MessageModel } from '../models/Message.js';
import { generateId } from '../utils/generateId.js';

export type TypedIOServer = IOServer<
  ClientToServerEvents,
  ServerToClientEvents,
  Record<string, never>,
  SocketData
>;

export type TypedSocket = Socket<
  ClientToServerEvents,
  ServerToClientEvents,
  Record<string, never>,
  SocketData
>;

export function registerSessionHandlers(
  io: TypedIOServer,
  socket: TypedSocket,
): void {
  socket.on(
    'join_session',
    async (data: {
      sessionId: string;
      username: string;
      userId: string;
    }) => {
      try {
        const { sessionId, username, userId } = data;
        const hydrated = await hydrateSessionMessages(sessionId);
        if (!hydrated) {
          socket.emit('error', { message: 'Session not found' });
          return;
        }
        const session = sessionService.getSession(sessionId);
        if (!session) {
          socket.emit('error', { message: 'Session not found' });
          return;
        }

        const sessionUser = {
          socketId: socket.id,
          userId,
          username,
          status: 'online' as const,
          joinedAt: new Date(),
        };

        sessionService.addUser(sessionId, sessionUser);
        presenceService.addUser(sessionId, socket.id, sessionUser);
        await socket.join(sessionId);

        socket.emit('session_history', {
          messages: [...session.messages],
          editorContent: session.editorContent,
          users: presenceService.getUsers(sessionId),
        });

        socket.to(sessionId).emit('user_joined', {
          user: sessionUser,
          users: presenceService.getUsers(sessionId),
        });

        io.to(sessionId).emit(
          'presence_update',
          presenceService.getUsers(sessionId),
        );
      } catch {
        socket.emit('error', { message: 'Failed to join session' });
      }
    },
  );

  socket.on(
    'leave_session',
    async (data: { sessionId: string; userId: string }) => {
      try {
        const { sessionId, userId } = data;
        sessionService.removeUser(sessionId, socket.id);
        presenceService.removeUser(socket.id);

        socket.to(sessionId).emit('user_left', {
          userId,
          users: presenceService.getUsers(sessionId),
        });

        socket.to(sessionId).emit(
          'presence_update',
          presenceService.getUsers(sessionId),
        );

        await socket.leave(sessionId);
      } catch {
        socket.emit('error', { message: 'Failed to leave session' });
      }
    },
  );

  socket.on(
    'send_message',
    async (data: {
      sessionId: string;
      content: string;
      userId: string;
      username: string;
    }) => {
      try {
        const { sessionId, content, userId, username } = data;
        const session = sessionService.getSession(sessionId);
        if (!session) {
          socket.emit('error', { message: 'Session not found' });
          return;
        }

        const trimmed = content.trim();
        if (!trimmed) {
          return;
        }

        const message: Message = {
          id: generateId(),
          sessionId,
          userId,
          username,
          content: trimmed,
          type: 'chat',
          timestamp: new Date(),
        };

        await MessageModel.create({
          id: message.id,
          sessionId: message.sessionId,
          userId: message.userId,
          username: message.username,
          content: message.content,
          type: message.type,
          timestamp: message.timestamp,
        });

        sessionService.addMessage(sessionId, message);
        io.to(sessionId).emit('new_message', message);
      } catch {
        socket.emit('error', { message: 'Failed to send message' });
      }
    },
  );
}
