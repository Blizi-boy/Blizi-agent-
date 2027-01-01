import { useState, useMemo } from 'react';
import { Check, Copy, Download, FileCode2, Terminal } from 'lucide-react';
import { PATCHED_FILES, ZIP_META, type PatchedFile } from './data/patches';

type ViewMode = 'diff' | 'full';
type Section = 'changes' | 'setup';

interface TermuxStep {
  id: string;
  title: string;
  note: string;
  command: string;
}

const TERMUX_STEPS: TermuxStep[] = [
  {
    id: 'unzip',
    title: 'Extract the patched files into ~/blizi',
    note: 'Your existing .env and auth_info folder are not inside blizi-fixed.zip, so they stay untouched.',
    command: `unzip -o blizi-fixed.zip -d ~/blizi`,
  },
  {
    id: 'check',
    title: 'Run syntax check and start Blizi',
    note: 'You will see clear logs in the terminal if any message is ignored or if an AI call fails.',
    command: `cd ~/blizi\nnpm run check\nnode index.js`,
  },
];

const CHECKLIST_ITEMS = [
  {
    key: 'unzip',
    label: 'Extracted patched files into ~/blizi',
    detail: 'Your current .env and WhatsApp session in auth_info stay as they are.',
  },
  {
    key: 'check',
    label: 'Syntax check passes',
    detail: 'Run npm run check to confirm all 116 files parse cleanly.',
  },
  {
    key: 'autonomy',
    label: 'Guest DMs and groups default to OFF',
    detail: 'If you want Blizi to reply to other chats, turn auto-reply on from your owner chat after testing.',
  },
];

function copyText(text: string, onDone: () => void) {
  if (navigator.clipboard && window.isSecureContext) {
    navigator.clipboard.writeText(text).then(onDone).catch(() => fallbackCopy(text, onDone));
    return;
  }
  fallbackCopy(text, onDone);
}

function fallbackCopy(text: string, onDone: () => void) {
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.style.position = 'fixed';
  ta.style.left = '-9999px';
  document.body.appendChild(ta);
  ta.focus();
  ta.select();
  try {
    document.execCommand('copy');
    onDone();
  } finally {
    document.body.removeChild(ta);
  }
}

function downloadSingleFile(file: PatchedFile) {
  const blob = new Blob([file.content], { type: 'text/javascript;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = file.path.split('/').pop() || file.path;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export default function App() {
  const [section, setSection] = useState<Section>('changes');
  const [selectedPath, setSelectedPath] = useState<string>(PATCHED_FILES[0]?.path || '');
  const [viewMode, setViewMode] = useState<ViewMode>('diff');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [checked, setChecked] = useState<Record<string, boolean>>({});

  const selectedFile = useMemo(
    () => PATCHED_FILES.find((f) => f.path === selectedPath) || PATCHED_FILES[0],
    [selectedPath]
  );

  const totals = useMemo(() => {
    return PATCHED_FILES.reduce(
      (acc, f) => ({ added: acc.added + f.added, removed: acc.removed + f.removed }),
      { added: 0, removed: 0 }
    );
  }, []);

  function markCopied(id: string) {
    setCopiedId(id);
    window.setTimeout(() => {
      setCopiedId((prev) => (prev === id ? null : prev));
    }, 1800);
  }

  function toggleCheck(key: string) {
    setChecked((prev) => ({ ...prev, [key]: !prev[key] }));
  }

  const diffLines = useMemo(() => selectedFile.diff.split('\n'), [selectedFile]);
  const fullLines = useMemo(() => selectedFile.content.split('\n'), [selectedFile]);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-8 px-6 py-4">
          <a
            href="#changes"
            onClick={(e) => {
              e.preventDefault();
              setSection('changes');
            }}
            className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            Blizi Patch
          </a>

          <nav className="flex items-center gap-6 text-sm font-medium">
            <button
              type="button"
              onClick={() => setSection('changes')}
              className={`whitespace-nowrap shrink-0 border-b-2 py-1 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 ${
                section === 'changes'
                  ? 'border-slate-900 text-slate-900'
                  : 'border-transparent text-slate-500 hover:text-slate-900'
              }`}
            >
              Patched files
            </button>
            <button
              type="button"
              onClick={() => setSection('setup')}
              className={`whitespace-nowrap shrink-0 border-b-2 py-1 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 ${
                section === 'setup'
                  ? 'border-slate-900 text-slate-900'
                  : 'border-transparent text-slate-500 hover:text-slate-900'
              }`}
            >
              Termux setup
            </button>
          </nav>

          <a
            href={ZIP_META.href}
            download={ZIP_META.filename}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-slate-800 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-2"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>Download zip</span>
          </a>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6 py-8">
        <div className="mb-8 flex flex-col justify-between gap-4 border-b border-slate-200 pb-6 md:flex-row md:items-end">
          <div className="max-w-2xl">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl" style={{ textWrap: 'balance' }}>
              Fixes for Blizi silent replies
            </h1>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              All 12 patched files are packaged in <code className="font-mono text-slate-900">{ZIP_META.filename}</code>. Your existing <code className="font-mono text-slate-900">.env</code> and WhatsApp session stay untouched when you unzip. Syntax verified across all 116 source files.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 tabular-nums shrink-0">
            <span>{PATCHED_FILES.length} files changed</span>
            <span aria-hidden="true">·</span>
            <span className="font-mono text-emerald-700">+{totals.added}</span>
            <span className="font-mono text-rose-700">−{totals.removed}</span>
            <span aria-hidden="true">·</span>
            <span>{ZIP_META.fileCount} files in zip</span>
            <span aria-hidden="true">·</span>
            <span>{ZIP_META.sizeKb} KB</span>
          </div>
        </div>

        {section === 'changes' ? (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-[280px_minmax(0,1fr)]">
            <aside aria-label="Patched files" className="self-start rounded-lg border border-slate-200 bg-white">
              <div className="border-b border-slate-200 px-4 py-3">
                <h2 className="text-xs font-semibold text-slate-500">Changed files</h2>
              </div>
              <div className="divide-y divide-slate-100">
                {PATCHED_FILES.map((file) => {
                  const active = file.path === selectedFile.path;
                  return (
                    <button
                      key={file.path}
                      type="button"
                      onClick={() => setSelectedPath(file.path)}
                      className={`w-full px-4 py-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-slate-400 ${
                        active ? 'bg-slate-100 text-slate-900' : 'bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate font-mono text-xs font-medium">{file.path}</span>
                        <span className="flex shrink-0 items-center gap-1 font-mono text-[11px] tabular-nums">
                          <span className="text-emerald-700">+{file.added}</span>
                          <span className="text-rose-700">−{file.removed}</span>
                        </span>
                      </div>
                      <p className="mt-1 truncate text-xs text-slate-500">{file.title}</p>
                    </button>
                  );
                })}
              </div>
            </aside>

            <section className="min-w-0 rounded-lg border border-slate-200 bg-white">
              <div className="flex flex-col justify-between gap-4 border-b border-slate-200 px-5 py-4 sm:flex-row sm:items-start">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <FileCode2 className="h-4 w-4 shrink-0 text-slate-500" aria-hidden="true" />
                    <h2 className="truncate font-mono text-sm font-semibold text-slate-900">{selectedFile.path}</h2>
                  </div>
                  <p className="mt-1.5 text-sm leading-5 text-slate-600">{selectedFile.summary}</p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
                    <button
                      type="button"
                      onClick={() => setViewMode('diff')}
                      className={`whitespace-nowrap shrink-0 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                        viewMode === 'diff'
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Diff
                    </button>
                    <button
                      type="button"
                      onClick={() => setViewMode('full')}
                      className={`whitespace-nowrap shrink-0 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                        viewMode === 'full'
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Full file
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => copyText(viewMode === 'diff' ? selectedFile.diff : selectedFile.content, () => markCopied(selectedFile.path + ':' + viewMode))}
                    className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
                  >
                    {copiedId === selectedFile.path + ':' + viewMode ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => downloadSingleFile(selectedFile)}
                    className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Save file</span>
                  </button>
                </div>
              </div>

              <div className="max-h-[620px] overflow-auto bg-slate-950 text-xs leading-6 text-slate-100">
                {viewMode === 'diff' ? (
                  <pre className="py-3">
                    <code>
                      {diffLines.map((line, idx) => {
                        const isAdd = line.startsWith('+') && !line.startsWith('+++');
                        const isDel = line.startsWith('-') && !line.startsWith('---');
                        const isHunk = line.startsWith('@@');
                        const isMeta = line.startsWith('+++') || line.startsWith('---');
                        let rowClass = 'text-slate-300';
                        if (isAdd) rowClass = 'bg-emerald-950/60 text-emerald-200';
                        else if (isDel) rowClass = 'bg-rose-950/60 text-rose-200';
                        else if (isHunk) rowClass = 'bg-slate-900 text-sky-300';
                        else if (isMeta) rowClass = 'text-slate-400';

                        return (
                          <div key={idx} className={`flex px-4 ${rowClass}`}>
                            <span className="mr-4 w-8 shrink-0 select-none text-right text-slate-600 tabular-nums">
                              {idx + 1}
                            </span>
                            <span className="whitespace-pre">{line || ' '}</span>
                          </div>
                        );
                      })}
                    </code>
                  </pre>
                ) : (
                  <pre className="py-3">
                    <code>
                      {fullLines.map((line, idx) => (
                        <div key={idx} className="flex px-4 text-slate-200 hover:bg-slate-900/70">
                          <span className="mr-4 w-10 shrink-0 select-none text-right text-slate-600 tabular-nums">
                            {idx + 1}
                          </span>
                          <span className="whitespace-pre">{line || ' '}</span>
                        </div>
                      ))}
                    </code>
                  </pre>
                )}
              </div>
            </section>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
            <section className="space-y-4">
              {TERMUX_STEPS.map((step, index) => (
                <div key={step.id} className="rounded-lg border border-slate-200 bg-white">
                  <div className="flex items-start justify-between gap-4 px-5 py-4">
                    <div>
                      <h2 className="text-sm font-semibold text-slate-900">
                        {index + 1}. {step.title}
                      </h2>
                      <p className="mt-1 text-sm text-slate-600">{step.note}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => copyText(step.command, () => markCopied('step:' + step.id))}
                      className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
                    >
                      {copiedId === 'step:' + step.id ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                  </div>
                  <div className="overflow-x-auto rounded-b-lg border-t border-slate-200 bg-slate-950 px-5 py-3.5">
                    <pre className="font-mono text-xs leading-6 text-slate-100">{step.command}</pre>
                  </div>
                </div>
              ))}
            </section>

            <aside className="self-start rounded-lg border border-slate-200 bg-white p-5">
              <div className="flex items-center gap-2">
                <Terminal className="h-4 w-4 text-slate-500" aria-hidden="true" />
                <h2 className="text-sm font-semibold text-slate-900">Quick checklist</h2>
              </div>
              <p className="mt-1 text-xs leading-5 text-slate-500">
                Check these before testing your first message on WhatsApp.
              </p>

              <div className="mt-4 divide-y divide-slate-100">
                {CHECKLIST_ITEMS.map((item) => {
                  const isDone = Boolean(checked[item.key]);
                  return (
                    <label
                      key={item.key}
                      className="flex cursor-pointer items-start gap-3 py-3 first:pt-0 last:pb-0"
                    >
                      <input
                        type="checkbox"
                        checked={isDone}
                        onChange={() => toggleCheck(item.key)}
                        className="mt-0.5 h-4 w-4 rounded border-slate-300 text-slate-900 focus:ring-slate-400"
                      />
                      <div>
                        <div className={`text-xs font-medium ${isDone ? 'text-slate-400 line-through' : 'text-slate-900'}`}>
                          {item.label}
                        </div>
                        <p className="mt-0.5 text-xs leading-5 text-slate-500">{item.detail}</p>
                      </div>
                    </label>
                  );
                })}
              </div>
            </aside>
          </div>
        )}
      </main>
    </div>
  );
}
