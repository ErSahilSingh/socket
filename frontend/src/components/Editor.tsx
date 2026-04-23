import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { EditorUpdate } from '../types/index.js';
import { useDebounce } from '../hooks/useDebounce.js';
import { socket } from '../services/socket.js';

type EditorProps = {
  sessionId: string;
  userId: string;
  seedContent: string;
  isConnected: boolean;
};

const MAX_IMPORT_BYTES = 512 * 1024;

const ACCEPT_EXTENSIONS = new Set([
  'txt',
  'md',
  'markdown',
  'json',
  'csv',
  'log',
  'ts',
  'tsx',
  'js',
  'jsx',
  'css',
  'html',
  'yml',
  'yaml',
]);

function extensionOf(name: string): string {
  const i = name.lastIndexOf('.');
  return i >= 0 ? name.slice(i + 1).toLowerCase() : '';
}

async function readTextFile(
  file: File,
): Promise<{ ok: true; text: string } | { ok: false; error: string }> {
  if (file.size > MAX_IMPORT_BYTES) {
    return {
      ok: false,
      error: `File too large (max ${Math.round(MAX_IMPORT_BYTES / 1024)} KB).`,
    };
  }

  const ext = extensionOf(file.name);
  if (/^(image|video|audio)\//.test(file.type)) {
    return {
      ok: false,
      error:
        "That looks like media – need a text file (.txt, .md, code, etc.).",
    };
  }

  const looksText =
    file.type.startsWith('text/') ||
    file.type === 'application/json' ||
    file.type === 'application/javascript' ||
    ACCEPT_EXTENSIONS.has(ext) ||
    file.type === '' ||
    file.type === 'application/octet-stream';

  if (!looksText) {
    return {
      ok: false,
      error:
        'Please upload a plain text file (.txt, .md, .json, code, etc.).',
    };
  }

  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result;
      if (typeof result !== 'string') {
        resolve({ ok: false, error: 'Could not read file as text.' });
        return;
      }
      resolve({ ok: true, text: result });
    };
    reader.onerror = () => {
      resolve({ ok: false, error: 'Failed to read file.' });
    };
    reader.readAsText(file);
  });
}

export function Editor({
  sessionId,
  userId,
  seedContent,
  isConnected,
}: EditorProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [localContent, setLocalContent] = useState('');
  const debouncedContent = useDebounce(localContent, 300);
  const [importHint, setImportHint] = useState<string | null>(null);
  const [dragActive, setDragActive] = useState(false);

  const stats = useMemo(() => {
    const lines =
      localContent.length === 0 ? 0 : localContent.split(/\r?\n/).length;
    const chars = [...localContent].length;
    return { lines, chars };
  }, [localContent]);

  useEffect(() => {
    setLocalContent(seedContent);
  }, [seedContent]);

  useEffect(() => {
    function onEditorSynced(data: EditorUpdate) {
      if (data.sessionId !== sessionId) {
        return;
      }
      if (data.userId === userId) {
        return;
      }
      setLocalContent(data.content);
    }

    socket.on('editor_synced', onEditorSynced);
    return () => {
      socket.off('editor_synced', onEditorSynced);
    };
  }, [sessionId, userId]);

  useEffect(() => {
    if (!isConnected || !sessionId) {
      return;
    }
    socket.emit('editor_update', {
      sessionId,
      content: debouncedContent,
      userId,
      timestamp: Date.now(),
    });
  }, [debouncedContent, sessionId, userId, isConnected]);

  const applyImportedText = useCallback((text: string, label: string) => {
    setLocalContent(text);
    setImportHint(`OK — dropped in ${label}, will sync like any other edit.`);
    window.setTimeout(() => setImportHint(null), 4000);
  }, []);

  const handleFiles = useCallback(
    async (files: FileList | File[]) => {
      const file = Array.from(files)[0];
      if (!file) return;
      const result = await readTextFile(file);
      if (!result.ok) {
        setImportHint(result.error);
        window.setTimeout(() => setImportHint(null), 5000);
        return;
      }
      applyImportedText(result.text, file.name);
    },
    [applyImportedText],
  );

  const onExport = useCallback(() => {
    const blob = new Blob([localContent], {
      type: 'text/plain;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `collab-${sessionId.slice(0, 8)}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  }, [localContent, sessionId]);

  const textareaRing = dragActive
    ? 'border-blue-400 bg-blue-50/80 ring-2 ring-blue-200'
    : 'border-slate-200 bg-slate-50 focus:border-blue-400 focus:ring-4 focus:ring-blue-500/15';

  return (
    <div className="flex h-full min-h-0 w-full flex-col overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-card">
      <input
        ref={fileInputRef}
        type="file"
        accept=".txt,.md,.markdown,.json,.csv,.log,.ts,.tsx,.js,.jsx,.css,.html,.yml,.yaml,text/plain"
        className="hidden"
        onChange={(e) => {
          const list = e.target.files;
          if (list && list.length > 0) {
            void handleFiles(list);
          }
          e.target.value = '';
        }}
      />

      <div className="shrink-0 border-b border-slate-100 bg-gradient-to-b from-slate-50 to-white px-4 py-3 sm:px-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0 flex-1">
            <h2 className="text-base font-bold tracking-tight text-slate-900">
              Document
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-500">
              Everyone edits the same buffer. Drag a file in if you want.
            </p>
            {importHint ? (
              <p
                className={`mt-2 text-xs font-medium ${
                  importHint.startsWith('OK') ? 'text-emerald-700' : 'text-red-600'
                }`}
              >
                {importHint}
              </p>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:justify-end">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={!isConnected}
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800 shadow-sm transition hover:border-slate-300 hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Import
            </button>
            <button
              type="button"
              onClick={onExport}
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800 shadow-sm transition hover:border-slate-300 hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
            >
              Export .txt
            </button>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold ${
                isConnected
                  ? 'bg-emerald-50 text-emerald-800'
                  : 'bg-red-50 text-red-800'
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  isConnected ? 'bg-emerald-500' : 'bg-red-500'
                }`}
              />
              {isConnected ? 'Syncing' : 'Offline'}
            </span>
          </div>
        </div>
      </div>

      <div
        className="flex min-h-0 flex-1 flex-col p-3 sm:p-4"
        onDragEnter={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setDragActive(true);
        }}
        onDragLeave={(e) => {
          e.preventDefault();
          e.stopPropagation();
          if (e.currentTarget === e.target) setDragActive(false);
        }}
        onDragOver={(e) => {
          e.preventDefault();
          e.stopPropagation();
        }}
        onDrop={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setDragActive(false);
          if (e.dataTransfer.files?.length) {
            void handleFiles(e.dataTransfer.files);
          }
        }}
      >
        <textarea
          value={localContent}
          onChange={(e) => setLocalContent(e.target.value)}
          spellCheck={false}
          placeholder="Type here, or import / drop a text file..."
          aria-label="Shared session document"
          className={`min-h-[200px] flex-1 resize-none rounded-xl border px-4 py-3 font-mono text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 outline-none transition ${textareaRing}`}
        />
      </div>

      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-slate-100 bg-slate-50/90 px-4 py-2 text-[11px] text-slate-500">
        <span>
          <strong className="font-semibold text-slate-700">{stats.chars}</strong>{' '}
          chars ·{' '}
          <strong className="font-semibold text-slate-700">{stats.lines}</strong>{' '}
          lines
        </span>
        <span className="font-mono text-[10px] text-slate-600">
          ID:{' '}
          <span className="text-slate-800" title={sessionId}>
            {sessionId.length > 14 ? `${sessionId.slice(0, 10)}…` : sessionId}
          </span>
        </span>
      </div>
    </div>
  );
}
