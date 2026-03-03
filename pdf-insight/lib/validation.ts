// lib/validation.ts
// Reusable Zod schemas and validation helpers for API routes.

import { z } from "zod";
import { NextResponse } from "next/server";
import type { ApiError } from "@/types";

// ── Schemas ───────────────────────────────────────────────────────────────────

export const chatBodySchema = z.object({
  documentId: z.string().min(1, "documentId is required"),
  message: z
    .string()
    .min(1, "message cannot be empty")
    .max(4000, "message too long (max 4000 chars)"),
});

export const documentIdParamSchema = z.object({
  id: z.string().min(1, "document id is required"),
});

// ── Helpers ───────────────────────────────────────────────────────────────────

export function apiError(
  message: string,
  status: number = 400,
  details?: string
): NextResponse<ApiError> {
  return NextResponse.json(
    { error: message, ...(details ? { details } : {}) },
    { status }
  );
}

export const ALLOWED_MIME_TYPES = new Set([
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "text/plain",
]);

export const ALLOWED_EXTENSIONS = new Set([".pdf", ".docx", ".txt"]);

export const MAX_FILE_SIZE =
  Number(process.env.MAX_FILE_SIZE_BYTES) || 50 * 1024 * 1024; // 50 MB
