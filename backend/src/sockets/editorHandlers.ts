import type { TypedIOServer, TypedSocket } from './sessionHandlers.js';
import type { EditorUpdate } from '../types/index.js';
import * as sessionService from '../services/sessionService.js';
import { SessionModel } from '../models/Session.js';

const typingUsersBySession = new Map<string, Set<string>>();

function getTypingSet(sessionId: string): Set<string> {
  let set = typingUsersBySession.get(sessionId);
  if (!set) {
    set = new Set<string>();
    typingUsersBySession.set(sessionId, set);
  }
  return set;
}

export function registerEditorHandlers(
  _io: TypedIOServer,
  socket: TypedSocket,
): void {
  socket.on('editor_update', (data: EditorUpdate) => {
    const { sessionId, content, userId, timestamp } = data;
    const session = sessionService.updateEditorContent(sessionId, content);
    if (!session) {
      socket.emit('error', { message: 'Session not found' });
      return;
    }

    void SessionModel.updateOne(
      { id: sessionId },
      { $set: { editorContent: content } },
    ).exec();
    const payload: EditorUpdate = {
      sessionId,
      content,
      userId,
      timestamp,
    };
    socket.to(sessionId).emit('editor_synced', payload);
  });

  socket.on('typing_start', (data: { sessionId: string; username: string }) => {
    const { sessionId, username } = data;
    const set = getTypingSet(sessionId);
    set.add(username);
    socket.to(sessionId).emit('typing_users', [...set]);
  });

  socket.on('typing_stop', (data: { sessionId: string; username: string }) => {
    const { sessionId, username } = data;
    const set = typingUsersBySession.get(sessionId);
    if (set) {
      set.delete(username);
      if (set.size === 0) {
        typingUsersBySession.delete(sessionId);
      }
    }
    const remaining = typingUsersBySession.get(sessionId);
    socket.to(sessionId).emit('typing_users', remaining ? [...remaining] : []);
  });
}
