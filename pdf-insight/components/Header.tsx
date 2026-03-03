"use client";

interface HeaderProps {
  documentName: string | null;
  documentStatus: string | null;
}

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, { label: string; color: string }> = {
    ready:      { label: "Ready",      color: "bg-green-500/10 text-green-500" },
    processing: { label: "Indexing…",  color: "bg-yellow-400/10 text-yellow-400" },
    error:      { label: "Error",      color: "bg-red-500/10 text-red-500"     },
  };
  const cfg = map[status] ?? map.processing;
  return (
    <span className={`hidden sm:flex items-center gap-1 text-xs px-2 py-0.5 rounded-full font-medium ${cfg.color}`}>
      <span className="size-1.5 rounded-full bg-current" />
      {cfg.label}
    </span>
  );
}

export default function Header({ documentName, documentStatus }: HeaderProps) {
  return (
    <header className="h-14 flex items-center justify-between px-6 border-b border-slate-200 dark:border-slate-800 shrink-0 bg-white/50 dark:bg-background-dark/50 backdrop-blur-sm">
      <div className="flex items-center gap-3 text-slate-500 dark:text-slate-400">
        <span className="material-symbols-outlined text-[20px]">insert_drive_file</span>
        <h2 className="text-sm font-medium tracking-tight truncate max-w-xs">
          {documentName || "No Document Selected"}
        </h2>
        {documentStatus && <StatusBadge status={documentStatus} />}
      </div>

      <div className="flex items-center gap-1">
        {documentName && (
          <>
            <button className="p-2 text-slate-500 hover:text-slate-900 dark:hover:text-white transition-colors rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800" title="Search in document">
              <span className="material-symbols-outlined text-[20px]">search</span>
            </button>
            <button className="p-2 text-slate-500 hover:text-slate-900 dark:hover:text-white transition-colors rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800" title="Export chat">
              <span className="material-symbols-outlined text-[20px]">download</span>
            </button>
            <div className="h-4 w-px bg-slate-200 dark:bg-slate-800 mx-1" />
          </>
        )}
        <button className="p-2 text-slate-500 hover:text-slate-900 dark:hover:text-white transition-colors rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800" title="Fullscreen">
          <span className="material-symbols-outlined text-[20px]">fullscreen</span>
        </button>
        <button className="p-2 text-slate-500 hover:text-slate-900 dark:hover:text-white transition-colors rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800" title="Toggle sidebar">
          <span className="material-symbols-outlined text-[20px]">view_sidebar</span>
        </button>
      </div>
    </header>
  );
}
