const KEY = 'collab_recent_sessions';
const MAX = 8;

export type RecentSession = {
  id: string;
  name: string;
  ts: number;
};

function read(): RecentSession[] {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as RecentSession[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function write(sessions: RecentSession[]) {
  localStorage.setItem(KEY, JSON.stringify(sessions.slice(0, MAX)));
}

export function getRecentSessions(): RecentSession[] {
  return read();
}

export function rememberSession(sessionId: string, name?: string) {
  const prev = read().find((s) => s.id === sessionId);
  const label = name?.trim() || prev?.name || 'Session';
  const next = read().filter((s) => s.id !== sessionId);
  next.unshift({ id: sessionId, name: label, ts: Date.now() });
  write(next);
}

export function removeRecentSession(sessionId: string) {
  write(read().filter((s) => s.id !== sessionId));
}
