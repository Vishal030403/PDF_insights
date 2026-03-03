// lib/parser.ts
// Extracts plain text from PDF, DOCX, and TXT files.

import fs from "fs";
import path from "path";

export interface ParseResult {
  text: string;
  pageCount?: number;
}

/**
 * Parse a file from disk and return its text content.
 * Supports: .pdf, .docx, .txt
 */
export async function parseFile(filePath: string, mimeType: string): Promise<ParseResult> {
  const ext = path.extname(filePath).toLowerCase();

  if (ext === ".pdf" || mimeType === "application/pdf") {
    return parsePdf(filePath);
  }

  if (
    ext === ".docx" ||
    mimeType === "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
  ) {
    return parseDocx(filePath);
  }

  if (ext === ".txt" || mimeType === "text/plain") {
    return parseTxt(filePath);
  }

  throw new Error(`Unsupported file type: ${ext} (${mimeType})`);
}

async function parsePdf(filePath: string): Promise<ParseResult> {
  // Dynamically import to avoid issues in edge environments
  const pdfParse = (await import("pdf-parse")).default;
  const buffer = fs.readFileSync(filePath);
  const data = await pdfParse(buffer);
  return {
    text: data.text,
    pageCount: data.numpages,
  };
}

async function parseDocx(filePath: string): Promise<ParseResult> {
  const mammoth = await import("mammoth");
  const buffer = fs.readFileSync(filePath);
  const result = await mammoth.extractRawText({ buffer });
  return { text: result.value };
}

async function parseTxt(filePath: string): Promise<ParseResult> {
  const text = fs.readFileSync(filePath, "utf-8");
  return { text };
}
