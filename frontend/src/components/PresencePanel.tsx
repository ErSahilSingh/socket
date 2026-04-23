import type { SessionUser } from '../types/index.js';

type PresencePanelProps = {
  users: SessionUser[];
  currentUserId: string;
};

function initials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 0) return '?';
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return `${parts[0][0] ?? ''}${parts[1][0] ?? ''}`.toUpperCase();
}

function hueFromString(input: string): number {
  let hash = 0;
  for (let i = 0; i < input.length; i += 1) {
    hash = input.charCodeAt(i) + ((hash << 5) - hash);
  }
  return Math.abs(hash) % 360;
}

export function PresencePanel({ users, currentUserId }: PresencePanelProps) {
  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-card">
      <div className="shrink-0 border-b border-slate-100 bg-slate-50/80 px-4 py-3">
        <h2 className="text-sm font-semibold text-slate-700">People</h2>
      </div>
      <div className="flex flex-1 flex-col gap-3 overflow-y-auto overscroll-contain p-4">
        {users.length === 0 ? (
          <p className="text-center text-xs text-slate-400">Waiting for people…</p>
        ) : (
          users.map((u) => {
            const hue = hueFromString(u.userId || u.username);
            const you = u.userId === currentUserId;
            return (
              <div key={u.socketId} className="flex items-center gap-3">
                <div
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white shadow-sm"
                  style={{
                    background: `hsl(${hue} 58% 46%)`,
                  }}
                >
                  {initials(u.username)}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="truncate text-sm font-semibold text-slate-900">
                      {u.username}
                    </span>
                    {you ? (
                      <span className="shrink-0 text-xs text-slate-400">you</span>
                    ) : null}
                  </div>
                  <div className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-500">
                    <span
                      className={`h-2 w-2 rounded-full ${
                        u.status === 'online' ? 'bg-emerald-500' : 'bg-slate-300'
                      }`}
                    />
                    {u.status === 'online' ? 'Online' : 'Away'}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
