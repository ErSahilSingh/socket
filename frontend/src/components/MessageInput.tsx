import { useState } from 'react';
import { socket } from '../services/socket.js';

type MessageInputProps = {
  sessionId: string;
  userId: string;
  username: string;
};

export function MessageInput({
  sessionId,
  userId,
  username,
}: MessageInputProps) {
  const [value, setValue] = useState('');

  function emitTypingStop() {
    socket.emit('typing_stop', { sessionId, username });
  }

  function handleSend() {
    const trimmed = value.trim();
    if (!trimmed) {
      return;
    }
    emitTypingStop();
    socket.emit('send_message', {
      sessionId,
      content: trimmed,
      userId,
      username,
    });
    setValue('');
  }

  return (
    <div className="flex gap-2">
      <input
        type="text"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onFocus={() => {
          socket.emit('typing_start', { sessionId, username });
        }}
        onBlur={() => {
          emitTypingStop();
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            handleSend();
          }
        }}
        placeholder="Message the room…"
        className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 outline-none transition focus:border-blue-400 focus:bg-white focus:ring-4 focus:ring-blue-500/15"
      />
      <button
        type="button"
        onClick={() => handleSend()}
        className="shrink-0 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
      >
        Send
      </button>
    </div>
  );
}
