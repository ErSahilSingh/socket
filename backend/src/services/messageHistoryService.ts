import { MessageModel } from '../models/Message.js';
import type { Message } from '../types/index.js';
import * as sessionService from './sessionService.js';

type LeanMessage = {
  id: string;
  sessionId: string;
  userId: string;
  username: string;
  content: string;
  type: 'chat' | 'system';
  timestamp: Date;
};

function toMessage(doc: LeanMessage): Message {
  return {
    id: doc.id,
    sessionId: doc.sessionId,
    userId: doc.userId,
    username: doc.username,
    content: doc.content,
    type: doc.type,
    timestamp:
      doc.timestamp instanceof Date
        ? doc.timestamp
        : new Date(doc.timestamp),
  };
}

export async function loadPersistedMessages(
  sessionId: string,
): Promise<Message[]> {
  const docs = await MessageModel.find({ sessionId })
    .sort({ timestamp: 1 })
    .lean()
    .exec();
  return docs.map((d) =>
    toMessage({
      id: String(d.id),
      sessionId: String(d.sessionId),
      userId: String(d.userId),
      username: String(d.username),
      content: String(d.content),
      type: d.type === 'system' ? 'system' : 'chat',
      timestamp: d.timestamp as Date,
    }),
  );
}

export function mergeMessageLists(a: Message[], b: Message[]): Message[] {
  const map = new Map<string, Message>();
  for (const m of [...a, ...b]) {
    map.set(m.id, m);
  }
  return [...map.values()].sort(
    (x, y) =>
      new Date(x.timestamp).getTime() - new Date(y.timestamp).getTime(),
  );
}

export async function hydrateSessionMessages(
  sessionId: string,
): Promise<boolean> {
  let session = sessionService.getSession(sessionId);
  if (!session) {
    session = await sessionService.ensureSessionLoaded(sessionId);
  }
  if (!session) {
    return false;
  }
  const fromDb = await loadPersistedMessages(sessionId);
  const merged = mergeMessageLists(session.messages, fromDb);
  sessionService.setMessages(sessionId, merged);
  return true;
}
