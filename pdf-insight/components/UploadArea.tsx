"use client";

import { useState, useRef, useCallback } from "react";
import { uploadDocument } from "@/lib/api-client";
import type { DocumentRecord } from "@/types";

interface UploadAreaProps {
  onUploadComplete: (doc: DocumentRecord) => void;
}

const features = [
  { icon: "bolt", title: "Fast Summary", description: "Key takeaways in seconds" },
  { icon: "psychology", title: "Deep Context", description: "Complex reasoning" },
  { icon: "verified", title: "Fact Checked", description: "Cite sources automatically" },
];

type UploadState = "idle" | "uploading" | "processing" | "error";

export default function UploadArea({ onUploadComplete }: UploadAreaProps) {
  const [isDragOver, setIsDragOver] = useState(false);
  const [uploadState, setUploadState] = useState<UploadState>("idle");
  const [errorMsg, setErrorMsg] = useState("");
  const [uploadedFileName, setUploadedFileName] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFile = useCallback(async (file: File) => {
    setErrorMsg("");
    setUploadedFileName(file.name);
    setUploadState("uploading");

    try {
      const doc = await uploadDocument(file);
      setUploadState("processing");
      // Give UI a moment to show "processing" state, then hand off
      setTimeout(() => onUploadComplete(doc), 600);
    } catch (err: unknown) {
      setUploadState("error");
      setErrorMsg(err instanceof Error ? err.message : "Upload failed. Please try again.");
    }
  }, [onUploadComplete]);

  const handleDragOver = (e: React.DragEvent) => { e.preventDefault(); setIsDragOver(true); };
  const handleDragLeave = () => setIsDragOver(false);
  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  };
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
  };

  const isLoading = uploadState === "uploading" || uploadState === "processing";

  return (
    <div className="flex-1 flex flex-col items-center justify-center p-6 text-center mesh-gradient overflow-auto">
      <div className="max-w-xl w-full flex flex-col items-center">
        <div className="relative mb-10 animate-float">
          <div className="absolute inset-0 bg-primary/20 blur-[80px] rounded-full pointer-events-none" />
          <div className="relative bg-slate-100 dark:bg-slate-800/40 p-8 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl">
            <span className="material-symbols-outlined text-[100px] text-primary/80 leading-none">robot_2</span>
          </div>
          <div className="absolute -bottom-4 -right-4 bg-white dark:bg-slate-900 p-3 rounded-2xl shadow-xl border border-slate-100 dark:border-slate-800 animate-pulse">
            <span className="material-symbols-outlined text-primary text-3xl">picture_as_pdf</span>
          </div>
        </div>

        <h3 className="text-slate-900 dark:text-white text-3xl font-bold tracking-tight mb-4 font-display">
          Upload a PDF to start chatting
        </h3>
        <p className="text-slate-500 dark:text-slate-400 text-lg max-w-md mb-10 leading-relaxed">
          Get summaries, insights, and answers instantly from your documents with our advanced AI.
        </p>

        <div className={`w-full max-w-md p-px rounded-xl transition-all duration-300 ${
          isDragOver
            ? "bg-gradient-to-br from-primary to-primary/50 shadow-lg shadow-primary/20"
            : "bg-gradient-to-br from-primary/50 to-transparent"
        }`}>
          <div
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            className={`bg-white dark:bg-slate-900/50 backdrop-blur-xl border-2 border-dashed rounded-lg p-10 flex flex-col items-center gap-6 transition-all duration-300 ${
              isDragOver ? "border-primary/60 bg-primary/5" : "border-slate-200 dark:border-slate-700/50"
            }`}
          >
            {isLoading ? (
              <div className="flex flex-col items-center gap-4">
                <div className="size-14 rounded-full bg-primary/10 flex items-center justify-center">
                  <span className="material-symbols-outlined text-3xl text-primary animate-spin">autorenew</span>
                </div>
                <div>
                  <p className="text-slate-700 dark:text-slate-300 font-semibold text-sm">
                    {uploadState === "uploading" ? "Uploading…" : "Parsing & indexing…"}
                  </p>
                  <p className="text-slate-400 text-xs mt-1 truncate max-w-[200px]">{uploadedFileName}</p>
                </div>
                <div className="w-48 h-1.5 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                  <div className="h-full bg-primary rounded-full animate-pulse w-2/3" />
                </div>
              </div>
            ) : uploadState === "error" ? (
              <div className="flex flex-col items-center gap-4">
                <div className="size-14 rounded-full bg-red-500/10 flex items-center justify-center">
                  <span className="material-symbols-outlined text-3xl text-red-500">error</span>
                </div>
                <div>
                  <p className="text-red-500 font-semibold text-sm">{errorMsg}</p>
                </div>
                <button
                  onClick={() => { setUploadState("idle"); setErrorMsg(""); }}
                  className="px-6 py-2.5 bg-primary hover:bg-primary/90 text-white font-semibold rounded-lg transition-all text-sm"
                >
                  Try Again
                </button>
              </div>
            ) : (
              <>
                <div className={`size-14 rounded-full flex items-center justify-center transition-all duration-300 ${isDragOver ? "bg-primary/20 scale-110" : "bg-primary/10"}`}>
                  <span className="material-symbols-outlined text-3xl text-primary">cloud_upload</span>
                </div>
                <div className="space-y-2">
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    className="px-8 py-3 bg-primary hover:bg-primary/90 active:scale-95 text-white font-semibold rounded-lg transition-all shadow-xl shadow-primary/20"
                  >
                    Select Document
                  </button>
                  <p className="text-slate-400 text-sm">
                    {isDragOver ? "Drop your file here!" : "or drag and drop your file here"}
                  </p>
                </div>
              </>
            )}

            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.docx,.txt"
              onChange={handleFileChange}
              className="hidden"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-16 w-full">
          {features.map(({ icon, title, description }) => (
            <div
              key={title}
              className="flex flex-col items-center gap-3 p-4 rounded-xl bg-slate-50 dark:bg-slate-800/30 border border-transparent hover:border-slate-200 dark:hover:border-slate-700 transition-all cursor-default group"
            >
              <div className="size-10 rounded-full bg-primary/10 flex items-center justify-center group-hover:bg-primary/20 transition-colors">
                <span className="material-symbols-outlined text-primary text-xl">{icon}</span>
              </div>
              <div>
                <h4 className="text-sm font-bold text-slate-900 dark:text-white">{title}</h4>
                <p className="text-xs text-slate-500 mt-1">{description}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
