function apiOrigin(): string {
  const v = import.meta.env.VITE_BACKEND_URL;
  if (typeof v === 'string' && v.trim() !== '') {
    return v.replace(/\/$/, '');
  }
  return '';
}

const sessionBase = `${apiOrigin()}/session`;

export async function createSessionApi(name: string): Promise<{
  sessionId: string;
  name: string;
  createdAt: string;
}> {
  const res = await fetch(`${sessionBase}/create`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name }),
  });
  const data = (await res.json()) as
    | { sessionId: string; name: string; createdAt: string }
    | { error?: string };
  if (!res.ok || !('sessionId' in data)) {
    throw new Error(
      'error' in data && typeof data.error === 'string'
        ? data.error
        : 'Failed to create session',
    );
  }
  return data;
}

export async function joinSessionApi(sessionId: string): Promise<{
  sessionId: string;
  name: string;
}> {
  const res = await fetch(`${sessionBase}/join`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ sessionId }),
  });
  const data = (await res.json()) as
    | { sessionId: string; name: string }
    | { error?: string };
  if (!res.ok || !('sessionId' in data)) {
    throw new Error(
      'error' in data && typeof data.error === 'string'
        ? data.error
        : 'Failed to join session',
    );
  }
  return data;
}

export async function getSessionApi(sessionId: string): Promise<unknown> {
  const res = await fetch(
    `${sessionBase}/${encodeURIComponent(sessionId)}`,
  );
  const data = await res.json();
  if (!res.ok) {
    const err = data as { error?: string };
    throw new Error(
      typeof err.error === 'string' ? err.error : 'Failed to load session',
    );
  }
  return data;
}
