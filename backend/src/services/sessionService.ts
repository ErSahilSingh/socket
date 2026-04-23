import type { Message, Session, SessionUser } from '../types/index.js';
import { generateId } from '../utils/generateId.js';
import { SessionModel } from '../models/Session.js';

const sessions = new Map<string, Session>();

export async function createSession(name: string): Promise<Session> {
  const id = generateId();
  const createdAt = new Date();
  const session: Session = {
    id,
    name,
    createdAt,
    editorContent: '',
    messages: [],
    users: [],
  };
  sessions.set(id, session);

  try {
    await SessionModel.create({
      id,
      name,
      createdAt,
      editorContent: '',
    });
  } catch {
    // dup key or mongo hiccup — we still have the room in memory
  }

  return session;
}

export function getSession(id: string): Session | undefined {
  return sessions.get(id);
}

// cold start / join with empty ram — pull row from mongo
export async function ensureSessionLoaded(
  sessionId: string,
): Promise<Session | undefined> {
  const existing = getSession(sessionId);
  if (existing) {
    return existing;
  }

  const raw = await SessionModel.findOne({ id: sessionId }).lean().exec();
  const doc = raw as
    | {
        id: string;
        name: string;
        createdAt: Date | string;
        editorContent?: string;
      }
    | null;

  if (!doc || typeof doc.id !== 'string') {
    return undefined;
  }

  const createdAt =
    doc.createdAt instanceof Date ? doc.createdAt : new Date(doc.createdAt);
  const session: Session = {
    id: doc.id,
    name: String(doc.name),
    createdAt,
    editorContent:
      typeof doc.editorContent === 'string' ? doc.editorContent : '',
    messages: [],
    users: [],
  };
  sessions.set(session.id, session);
  return session;
}

export function setMessages(
  sessionId: string,
  messages: Message[],
): Session | undefined {
  const session = sessions.get(sessionId);
  if (!session) {
    return undefined;
  }
  session.messages = messages;
  return session;
}

export function updateEditorContent(
  sessionId: string,
  content: string,
): Session | undefined {
  const session = sessions.get(sessionId);
  if (!session) return undefined;
  session.editorContent = content;
  return session;
}

export function addMessage(sessionId: string, message: Message): Session | undefined {
  const session = sessions.get(sessionId);
  if (!session) return undefined;
  session.messages.push(message);
  return session;
}

export function addUser(sessionId: string, user: SessionUser): Session | undefined {
  const session = sessions.get(sessionId);
  if (!session) return undefined;
  const idx = session.users.findIndex((u) => u.socketId === user.socketId);
  if (idx >= 0) {
    session.users[idx] = user;
  } else {
    session.users.push(user);
  }
  return session;
}

export function removeUser(sessionId: string, socketId: string): Session | undefined {
  const session = sessions.get(sessionId);
  if (!session) return undefined;
  session.users = session.users.filter((u) => u.socketId !== socketId);
  return session;
}
