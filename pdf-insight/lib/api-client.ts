// lib/api-client.ts
// Typed client-side API helpers used by React components.

import type {
  DocumentRecord,
  DocumentsListResponse,
  DocumentDetailResponse,
  UploadResponse,
} from "@/types";

const BASE = process.env.NEXT_PUBLIC_APP_URL || "";

// ── Documents ─────────────────────────────────────────────────────────────────

export async function fetchDocuments(): Promise<DocumentRecord[]> {
  const res = await fetch(`${BASE}/api/documents`, { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to fetch documents");
  const data: DocumentsListResponse = await res.json();
  return data.documents;
}

export async function fetchDocument(
  id: string
): Promise<DocumentDetailResponse> {
  const res = await fetch(`${BASE}/api/documents/${id}`, { cache: "no-store" });
  if (!res.ok) throw new Error("Failed to fetch document");
  return res.json();
}

export async function deleteDocument(id: string): Promise<void> {
  const res = await fetch(`${BASE}/api/documents/${id}`, { method: "DELETE" });
  if (!res.ok) throw new Error("Failed to delete document");
}

// ── Upload ────────────────────────────────────────────────────────────────────

export async function uploadDocument(file: File): Promise<DocumentRecord> {
  const form = new FormData();
  form.append("file", file);

  const res = await fetch(`${BASE}/api/upload`, { method: "POST", body: form });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error((err as { error?: string }).error ?? "Upload failed");
  }

  const data: UploadResponse = await res.json();
  return data.document;
}

// ── Chat (streaming) ──────────────────────────────────────────────────────────

export interface StreamCallbacks {
  onDelta: (text: string) => void;
  onDone: () => void;
  onError: (err: string) => void;
}

/**
 * Send a chat message and consume the SSE stream.
 * Returns a cleanup function that aborts the request.
 */
export function sendChatMessage(
  documentId: string,
  message: string,
  callbacks: StreamCallbacks
): () => void {
  const controller = new AbortController();

  (async () => {
    let res: Response;
    try {
      res = await fetch(`${BASE}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ documentId, message }),
        signal: controller.signal,
      });
    } catch (err: unknown) {
      if ((err as Error).name !== "AbortError") {
        callbacks.onError("Network error — could not reach the server.");
      }
      return;
    }

    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      callbacks.onError(
        (errData as { error?: string }).error ?? `Server error (${res.status})`
      );
      return;
    }

    const reader = res.body?.getReader();
    if (!reader) {
      callbacks.onError("No response stream available.");
      return;
    }

    const decoder = new TextDecoder();
    let buffer = "";

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() ?? "";

      for (const line of lines) {
        if (!line.startsWith("data: ")) continue;
        const payload = line.slice(6).trim();
        if (payload === "[DONE]") {
          callbacks.onDone();
          return;
        }
        try {
          const json = JSON.parse(payload);
          if (json.delta) callbacks.onDelta(json.delta);
          if (json.error) callbacks.onError(json.error);
        } catch {}
      }
    }

    callbacks.onDone();
  })();

  return () => controller.abort();
}
