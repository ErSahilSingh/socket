import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Editor } from '../components/Editor.js';
import { ActivityFeed } from '../components/ActivityFeed.js';
import { PresencePanel } from '../components/PresencePanel.js';
import { useSocket } from '../hooks/useSocket.js';
import { getSessionApi } from '../services/api.js';
import { rememberSession } from '../lib/recentSessions.js';

const STORAGE_USER = 'collab_user_id';
const STORAGE_USERNAME = 'collab_username';

type Identity = {
  userId: string;
  username: string;
};

function ensureUserId(): string {
  let userId = localStorage.getItem(STORAGE_USER);
  if (!userId) {
    userId = crypto.randomUUID();
    localStorage.setItem(STORAGE_USER, userId);
  }
  return userId;
}

function ensureUsername(userId: string): string {
  let username = localStorage.getItem(STORAGE_USERNAME);
  if (!username) {
    const entered = window.prompt('Your name in sessions:');
    username =
      entered && entered.trim().length > 0
        ? entered.trim()
        : `Guest-${userId.slice(0, 6)}`;
    localStorage.setItem(STORAGE_USERNAME, username);
  }
  return username;
}

export function RoomPage() {
  const { sessionId } = useParams<{ sessionId: string }>();
  const [identity, setIdentity] = useState<Identity | null>(null);

  useEffect(() => {
    const userId = ensureUserId();
    const username = ensureUsername(userId);
    setIdentity({ userId, username });
  }, []);

  useEffect(() => {
    if (!sessionId) return;
    rememberSession(sessionId);
    void getSessionApi(sessionId)
      .then((raw) => {
        const d = raw as { name?: string };
        if (typeof d.name === 'string') {
          rememberSession(sessionId, d.name);
        }
      })
      .catch(() => {
        /* session gone or offline — recent row still ok */
      });
  }, [sessionId]);

  const activeSessionId = identity && sessionId ? sessionId : undefined;

  const socketState = useSocket(
    activeSessionId,
    identity?.username ?? '',
    identity?.userId ?? '',
  );

  function copySessionId() {
    if (!sessionId) return;
    void navigator.clipboard.writeText(sessionId);
  }

  if (!sessionId) {
    return (
      <div className="p-6 font-sans">
        <Link
          to="/"
          className="text-blue-600 hover:text-blue-800 hover:underline"
        >
          ← Home
        </Link>
        <p className="mt-2 text-slate-600">Missing session id.</p>
      </div>
    );
  }

  if (!identity) {
    return (
      <div className="flex min-h-screen items-center justify-center font-sans">
        <p className="text-slate-500">Loading…</p>
      </div>
    );
  }

  return (
    <div className="flex h-screen min-h-0 flex-col bg-slate-100 font-sans">
      <header className="sticky top-0 z-10 flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 bg-white/90 px-4 py-3 backdrop-blur-md sm:px-5">
        <div className="flex flex-wrap items-center gap-3 sm:gap-4">
          <Link
            to="/"
            className="text-sm font-semibold text-blue-600 hover:text-blue-800"
          >
            ← Home
          </Link>
          <span className="hidden h-4 w-px bg-slate-200 sm:block" aria-hidden />
          <h1 className="text-base font-bold text-slate-900">Room</h1>
          <button
            type="button"
            onClick={() => copySessionId()}
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-sm transition hover:border-slate-300 hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
          >
            Copy ID
          </button>
        </div>
        <div className="flex items-center gap-3">
          <div
            className={`flex items-center gap-2 rounded-full px-3 py-1 text-xs font-bold ${
              socketState.isConnected
                ? 'bg-emerald-50 text-emerald-800'
                : 'bg-red-50 text-red-800'
            }`}
          >
            <span
              className={`h-2 w-2 rounded-full ${
                socketState.isConnected ? 'bg-emerald-500' : 'bg-red-500'
              }`}
            />
            {socketState.isConnected ? 'Connected' : 'Disconnected'}
          </div>
          <span className="max-w-[140px] truncate text-sm text-slate-600">
            {identity.username}
          </span>
        </div>
      </header>

      <div className="grid min-h-0 flex-1 grid-cols-1 gap-4 overflow-auto p-4 lg:grid-cols-12 lg:overflow-hidden lg:p-5">
        <aside className="order-2 flex min-h-0 flex-col lg:order-none lg:col-span-3">
          <PresencePanel
            users={socketState.users}
            currentUserId={identity.userId}
          />
        </aside>

        <main className="order-1 flex min-h-[min(50vh,420px)] flex-col lg:order-none lg:col-span-6 lg:min-h-0">
          <Editor
            sessionId={sessionId}
            userId={identity.userId}
            seedContent={socketState.editorContent}
            isConnected={socketState.isConnected}
          />
        </main>

        <aside className="order-3 flex min-h-[min(40vh,320px)] flex-col lg:order-none lg:col-span-3 lg:min-h-0">
          <ActivityFeed
            sessionId={sessionId}
            userId={identity.userId}
            username={identity.username}
            messages={socketState.messages}
            typingUsers={socketState.typingUsers}
          />
        </aside>
      </div>
    </div>
  );
}
