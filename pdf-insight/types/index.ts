// types/index.ts

export type DocumentStatus = "processing" | "ready" | "error";

export interface DocumentRecord {
  id: string;
  name: string;
  size: number;
  mimeType: string;
  pageCount: number | null;
  status: DocumentStatus;
  errorMsg: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ChunkRecord {
  id: string;
  documentId: string;
  index: number;
  text: string;
}

export interface MessageRecord {
  id: string;
  documentId: string;
  role: "user" | "assistant";
  content: string;
  createdAt: string;
}

// ── API response shapes ───────────────────────────────────────────────────────

export interface UploadResponse {
  document: DocumentRecord;
}

export interface DocumentsListResponse {
  documents: DocumentRecord[];
}

export interface DocumentDetailResponse {
  document: DocumentRecord;
  messages: MessageRecord[];
}

export interface ChatRequestBody {
  documentId: string;
  message: string;
}

export interface ApiError {
  error: string;
  details?: string;
}
