"use client";

import { useState, useEffect, useCallback } from "react";
import { fetchDocuments, deleteDocument } from "@/lib/api-client";
import type { DocumentRecord } from "@/types";

interface SidebarProps {
  activeDocId: string | null;
  onDocSelect: (doc: DocumentRecord) => void;
  onNewChat: () => void;
  refreshTrigger?: number;
}

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

function StatusDot({ status }: { status: string }) {
  if (status === "ready")
    return <span className="size-1.5 rounded-full bg-green-500 shrink-0" />;
  if (status === "processing")
    return <span className="size-1.5 rounded-full bg-yellow-400 animate-pulse shrink-0" />;
  return <span className="size-1.5 rounded-full bg-red-500 shrink-0" />;
}

export default function Sidebar({
  activeDocId,
  onDocSelect,
  onNewChat,
  refreshTrigger = 0,
}: SidebarProps) {
  const [documents, setDocuments] = useState<DocumentRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const loadDocs = useCallback(async () => {
    try {
      const docs = await fetchDocuments();
      setDocuments(docs);
    } catch {
      // silently fail
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDocs();
  }, [loadDocs, refreshTrigger]);

  // Poll every 3 seconds while any doc is processing
  useEffect(() => {
    const hasProcessing = documents.some((d) => d.status === "processing");
    if (!hasProcessing) return;
    const id = setInterval(loadDocs, 3000);
    return () => clearInterval(id);
  }, [documents, loadDocs]);

  const handleDelete = async (e: React.MouseEvent, doc: DocumentRecord) => {
    e.stopPropagation();
    if (!confirm(`Delete "${doc.name}"?`)) return;
    setDeletingId(doc.id);
    try {
      await deleteDocument(doc.id);
      setDocuments((prev) => prev.filter((d) => d.id !== doc.id));
      if (doc.id === activeDocId) onNewChat();
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <aside className="w-72 bg-sidebar-dark border-r border-slate-800 flex flex-col shrink-0">
      <div className="p-4 flex flex-col gap-6">
        <div className="flex items-center gap-3 px-2">
          <div className="bg-primary p-2 rounded-lg flex items-center justify-center">
            <span className="material-symbols-outlined text-white text-2xl">description</span>
          </div>
          <div>
            <h1 className="text-white text-lg font-bold leading-none font-display">Insight AI</h1>
            <p className="text-slate-500 text-xs mt-1">v1.0.4</p>
          </div>
        </div>
        <button
          onClick={onNewChat}
          className="flex w-full items-center justify-center gap-2 rounded-lg h-11 bg-primary hover:bg-primary/90 active:scale-95 text-white text-sm font-semibold transition-all shadow-lg shadow-primary/20 group"
        >
          <span className="material-symbols-outlined text-sm group-hover:rotate-90 transition-transform duration-300">add</span>
          <span>New PDF Chat</span>
        </button>
      </div>

      <div className="flex-1 overflow-y-auto custom-scrollbar px-3 space-y-1">
        <h3 className="text-slate-500 text-[10px] font-bold uppercase tracking-wider px-3 mb-2 mt-4">
          Recent Documents
        </h3>

        {loading && (
          <div className="flex flex-col gap-2 px-3 mt-2">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-10 rounded-lg bg-slate-800/50 animate-pulse" />
            ))}
          </div>
        )}

        {!loading && documents.length === 0 && (
          <p className="text-slate-600 text-xs px-3 py-4 text-center">
            No documents yet. Upload a PDF to get started.
          </p>
        )}

        {documents.map((doc, index) => {
          const isActive = doc.id === activeDocId;
          return (
            <button
              key={doc.id}
              onClick={() => onDocSelect(doc)}
              style={{ animationDelay: `${index * 40}ms` }}
              className={`group w-full flex items-center gap-3 px-3 py-2.5 rounded-lg cursor-pointer transition-all duration-200
                ${isActive
                  ? "bg-primary/10 border border-primary/20"
                  : "hover:bg-slate-800/50 border border-transparent"
                }`}
            >
              <StatusDot status={doc.status} />
              <span
                className={`material-symbols-outlined text-[18px] transition-colors shrink-0 ${
                  isActive ? "text-primary" : "text-slate-500 group-hover:text-slate-300"
                }`}
              >
                {isActive ? "draft" : "description"}
              </span>
              <div className="flex-1 min-w-0 text-left">
                <p className={`text-sm font-medium truncate transition-colors ${
                  isActive ? "text-slate-100" : "text-slate-400 group-hover:text-slate-200"
                }`}>
                  {doc.name}
                </p>
                <p className="text-[10px] text-slate-600 truncate">
                  {formatSize(doc.size)}
                  {doc.pageCount ? ` · ${doc.pageCount}p` : ""}
                  {doc.status === "processing" ? " · indexing…" : ""}
                </p>
              </div>
              <button
                onClick={(e) => handleDelete(e, doc)}
                disabled={deletingId === doc.id}
                className="opacity-0 group-hover:opacity-100 transition-opacity p-1 rounded text-slate-600 hover:text-red-400 hover:bg-red-400/10"
                title="Delete"
              >
                <span className="material-symbols-outlined text-[14px]">
                  {deletingId === doc.id ? "hourglass_empty" : "delete"}
                </span>
              </button>
            </button>
          );
        })}
      </div>

      <div className="p-4 border-t border-slate-800 flex flex-col gap-1">
        {[
          { icon: "settings", label: "Settings" },
          { icon: "help", label: "Help Center" },
        ].map(({ icon, label }) => (
          <button
            key={label}
            className="flex items-center gap-3 px-3 py-2.5 rounded-lg hover:bg-slate-800/50 text-slate-400 hover:text-slate-200 cursor-pointer transition-colors w-full"
          >
            <span className="material-symbols-outlined text-[22px]">{icon}</span>
            <p className="text-sm font-medium">{label}</p>
          </button>
        ))}
        <div className="mt-2 pt-2 flex items-center gap-3 px-3 py-2 border-t border-slate-800/50">
          <div className="size-8 rounded-full bg-gradient-to-br from-primary/80 to-primary/40 flex items-center justify-center shrink-0">
            <span className="text-white text-xs font-bold">AH</span>
          </div>
          <div className="flex-1 overflow-hidden">
            <p className="text-white text-xs font-semibold truncate">Alex Henderson</p>
            <p className="text-slate-500 text-[10px] truncate">Pro Plan</p>
          </div>
          <button className="text-slate-500 hover:text-slate-300 transition-colors">
            <span className="material-symbols-outlined text-sm">more_vert</span>
          </button>
        </div>
      </div>
    </aside>
  );
}
