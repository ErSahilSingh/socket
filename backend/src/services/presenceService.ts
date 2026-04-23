import type { SessionUser } from '../types/index.js';

type PresenceEntry = {
  sessionId: string;
  user: SessionUser;
};

const presenceBySocket = new Map<string, PresenceEntry>();

export function addUser(
  sessionId: string,
  socketId: string,
  user: SessionUser,
): void {
  presenceBySocket.set(socketId, { sessionId, user });
}

export function removeUser(socketId: string): string | undefined {
  const entry = presenceBySocket.get(socketId);
  if (!entry) return undefined;
  presenceBySocket.delete(socketId);
  return entry.sessionId;
}

export function getUsers(sessionId: string): SessionUser[] {
  const users: SessionUser[] = [];
  for (const { sessionId: sid, user } of presenceBySocket.values()) {
    if (sid === sessionId) {
      users.push(user);
    }
  }
  return users;
}

export function getEntry(socketId: string): PresenceEntry | undefined {
  return presenceBySocket.get(socketId);
}
