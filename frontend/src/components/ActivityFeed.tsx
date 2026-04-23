import { useEffect, useRef } from 'react';
import type { Message } from '../types/index.js';
import { MessageInput } from './MessageInput.js';

type ActivityFeedProps = {
  sessionId: string;
  userId: string;
  username: string;
  messages: Message[];
  typingUsers: string[];
};

export function ActivityFeed({
  sessionId,
  userId,
  username,
  messages,
  typingUsers,
}: ActivityFeedProps) {
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, typingUsers]);

  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-card">
      <div className="shrink-0 border-b border-slate-100 bg-slate-50/80 px-4 py-3">
        <h2 className="text-sm font-semibold text-slate-700">Messages</h2>
      </div>

      <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto overscroll-contain px-3 py-4 sm:px-4">
        {messages.map((m) => {
          if (m.type === 'system') {
            return (
              <div key={m.id} className="flex justify-center px-2">
                <p className="max-w-[95%] text-center text-xs italic text-slate-500">
                  {m.content}
                </p>
              </div>
            );
          }

          const isMine = m.userId === userId;

          return (
            <div
              key={m.id}
              className={`flex w-full ${isMine ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`flex max-w-[min(85%,18rem)] flex-col gap-0.5 ${isMine ? 'items-end' : 'items-start'}`}
              >
                <span
                  className={`px-1 text-[11px] font-medium ${
                    isMine ? 'text-blue-600/90' : 'text-slate-500'
                  }`}
                >
                  {isMine ? 'You' : m.username}
                </span>
                <div
                  className={`inline-block rounded-2xl px-3.5 py-2 text-sm leading-snug shadow-sm ${
                    isMine
                      ? 'rounded-br-md bg-blue-600 text-white'
                      : 'rounded-bl-md bg-slate-100 text-slate-900 ring-1 ring-slate-200/80'
                  }`}
                >
                  <span className="break-words">{m.content}</span>
                </div>
              </div>
            </div>
          );
        })}
        {typingUsers.length > 0 ? (
          <p className="px-1 text-xs italic text-slate-500">
            {typingUsers.length === 1
              ? `${typingUsers[0]} is typing…`
              : `${typingUsers.slice(0, -1).join(', ')} and ${typingUsers[typingUsers.length - 1]} are typing…`}
          </p>
        ) : null}
        <div ref={bottomRef} className="h-px shrink-0" />
      </div>

      <div className="shrink-0 border-t border-slate-100 bg-white p-3 sm:p-4">
        <MessageInput
          sessionId={sessionId}
          userId={userId}
          username={username}
        />
      </div>
    </div>
  );
}
