import {
  useEffect,
  useState,
  type FormEvent,
  type MouseEvent,
} from 'react';
import { useNavigate } from 'react-router-dom';
import { createSessionApi, joinSessionApi } from '../services/api.js';
import {
  getRecentSessions,
  rememberSession,
  removeRecentSession,
  type RecentSession,
} from '../lib/recentSessions.js';

const STORAGE_USER = 'collab_user_id';
const STORAGE_USERNAME = 'collab_username';

function ensureIdentity(): { userId: string; username: string } {
  let userId = localStorage.getItem(STORAGE_USER);
  if (!userId) {
    userId = crypto.randomUUID();
    localStorage.setItem(STORAGE_USER, userId);
  }
  let username = localStorage.getItem(STORAGE_USERNAME);
  if (!username) {
    const entered = window.prompt('Your name in sessions:');
    username =
      entered && entered.trim().length > 0
        ? entered.trim()
        : `Guest-${userId.slice(0, 6)}`;
    localStorage.setItem(STORAGE_USERNAME, username);
  }
  return { userId, username };
}

export function HomePage() {
  const navigate = useNavigate();
  const [tab, setTab] = useState<'create' | 'join'>('create');
  const [sessionName, setSessionName] = useState('');
  const [sessionIdInput, setSessionIdInput] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [recent, setRecent] = useState<RecentSession[]>(() =>
    getRecentSessions(),
  );

  useEffect(() => {
    void ensureIdentity();
  }, []);

  function refreshRecent() {
    setRecent(getRecentSessions());
  }

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      setBusy(true);
      ensureIdentity();
      const name = sessionName.trim();
      if (!name) {
        setError('Please enter a session name.');
        return;
      }
      const created = await createSessionApi(name);
      rememberSession(created.sessionId, created.name);
      refreshRecent();
      navigate(`/room/${created.sessionId}`);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Could not create session';
      setError(msg);
    } finally {
      setBusy(false);
    }
  }

  async function handleJoin(e: FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      setBusy(true);
      ensureIdentity();
      const sid = sessionIdInput.trim();
      if (!sid) {
        setError('Please enter a session ID.');
        return;
      }
      const joined = await joinSessionApi(sid);
      rememberSession(joined.sessionId, joined.name);
      refreshRecent();
      navigate(`/room/${joined.sessionId}`);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Could not join session';
      setError(msg);
    } finally {
      setBusy(false);
    }
  }

  async function quickJoin(sessionId: string) {
    setError(null);
    setSessionIdInput(sessionId);
    try {
      setBusy(true);
      ensureIdentity();
      const joined = await joinSessionApi(sessionId);
      rememberSession(joined.sessionId, joined.name);
      refreshRecent();
      navigate(`/room/${joined.sessionId}`);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Could not join session';
      setError(msg);
    } finally {
      setBusy(false);
    }
  }

  function dismissRecent(id: string, ev: MouseEvent<HTMLButtonElement>) {
    ev.stopPropagation();
    removeRecentSession(id);
    refreshRecent();
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-br from-slate-100 via-white to-blue-50 px-4 py-12 font-sans">
      <div className="w-full max-w-md rounded-2xl border border-slate-200/80 bg-white p-8 shadow-card">
        <div className="mb-8">
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            CollabSpace
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            Shared notes + chat. Open a room or paste an invite id.
          </p>
        </div>

        <div className="mb-6 flex gap-1 rounded-xl bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => setTab('create')}
            className={`flex-1 rounded-lg px-3 py-2.5 text-sm font-semibold transition-all ${
              tab === 'create'
                ? 'bg-white text-slate-900 shadow-soft'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            Create
          </button>
          <button
            type="button"
            onClick={() => setTab('join')}
            className={`flex-1 rounded-lg px-3 py-2.5 text-sm font-semibold transition-all ${
              tab === 'join'
                ? 'bg-white text-slate-900 shadow-soft'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            Join
          </button>
        </div>

        {tab === 'create' ? (
          <form className="space-y-4" onSubmit={(e) => void handleCreate(e)}>
            <div>
              <label
                htmlFor="session-name"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500"
              >
                Session name
              </label>
              <input
                id="session-name"
                value={sessionName}
                onChange={(e) => setSessionName(e.target.value)}
                placeholder="e.g. Sprint planning"
                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-900 placeholder:text-slate-400 shadow-sm outline-none ring-slate-200 transition focus:border-blue-500 focus:ring-4 focus:ring-blue-500/15"
              />
            </div>
            {error ? (
              <p className="text-sm text-red-600" role="alert">
                {error}
              </p>
            ) : null}
            <button
              type="submit"
              disabled={busy}
              className="w-full rounded-xl bg-blue-600 py-3 text-sm font-bold text-white shadow-soft transition hover:bg-blue-700 focus:outline-none focus:ring-4 focus:ring-blue-500/30 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {busy ? 'Creating…' : 'Create & enter'}
            </button>
          </form>
        ) : (
          <div className="space-y-5">
            {recent.length > 0 ? (
              <div>
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Quick join
                </p>
                <ul className="flex max-h-44 flex-col gap-2 overflow-y-auto pr-0.5">
                  {recent.map((s) => (
                    <li key={s.id}>
                      <div className="flex items-stretch gap-1 rounded-xl border border-slate-200 bg-slate-50/80 transition hover:border-slate-300 hover:bg-slate-50">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void quickJoin(s.id)}
                          className="min-w-0 flex-1 px-3 py-2.5 text-left text-sm outline-none focus-visible:ring-2 focus-visible:ring-blue-500 disabled:opacity-50"
                          title={s.id}
                        >
                          <span className="block truncate font-medium text-slate-900">
                            {s.name}
                          </span>
                          <span className="mt-0.5 block truncate font-mono text-[11px] text-slate-500">
                            {s.id.length > 22
                              ? `${s.id.slice(0, 12)}…${s.id.slice(-8)}`
                              : s.id}
                          </span>
                        </button>
                        <button
                          type="button"
                          aria-label="Remove from recent"
                          disabled={busy}
                          onClick={(e) => dismissRecent(s.id, e)}
                          className="shrink-0 px-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                        >
                          ×
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}

            <form className="space-y-4" onSubmit={(e) => void handleJoin(e)}>
              <div>
                <label
                  htmlFor="session-id"
                  className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500"
                >
                  Session ID
                </label>
                <input
                  id="session-id"
                  value={sessionIdInput}
                  onChange={(e) => setSessionIdInput(e.target.value)}
                  placeholder="Paste session id"
                  className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 font-mono text-sm text-slate-900 placeholder:text-slate-400 shadow-sm outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-500/15"
                />
              </div>
              {error ? (
                <p className="text-sm text-red-600" role="alert">
                  {error}
                </p>
              ) : null}
              <button
                type="submit"
                disabled={busy}
                className="w-full rounded-xl bg-blue-600 py-3 text-sm font-bold text-white shadow-soft transition hover:bg-blue-700 focus:outline-none focus:ring-4 focus:ring-blue-500/30 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {busy ? 'Joining…' : 'Join session'}
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
