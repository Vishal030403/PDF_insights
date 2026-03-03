// app/api/upload/route.ts
import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import os from "os";
import path from "path";

import { prisma } from "@/lib/prisma";
import { parseFile } from "@/lib/parser";
import { chunkText } from "@/lib/chunker";
import { embedAndStoreChunk } from "@/lib/vectorStore";
import { apiError, ALLOWED_EXTENSIONS, MAX_FILE_SIZE } from "@/lib/validation";

export const runtime = "nodejs";

export async function POST(req: NextRequest): Promise<NextResponse> {
  // 1. Parse Multipart Form
  let formData: FormData;
  try {
    formData = await req.formData();
  } catch {
    return apiError("Invalid request — expected multipart/form-data", 400);
  }

  const file = formData.get("file") as File;
  if (!file || typeof file === "string") {
    return apiError("No file provided.", 400);
  }

  // 2. Validate File
  const originalName = file.name;
  const ext = path.extname(originalName).toLowerCase();

  if (!ALLOWED_EXTENSIONS.has(ext)) {
    return apiError(`File type '${ext}' not supported.`, 415);
  }

  if (file.size > MAX_FILE_SIZE) {
    return apiError("File is too large.", 413);
  }

  // 3. Save to Temporary Disk
  const tmpDir = path.join(os.tmpdir(), "pdf-insight-uploads");
  if (!fs.existsSync(tmpDir)) fs.mkdirSync(tmpDir, { recursive: true });

  const tmpPath = path.join(tmpDir, `${Date.now()}-${originalName.replace(/[^a-z0-9._-]/gi, "_")}`);
  const buffer = Buffer.from(await file.arrayBuffer());
  fs.writeFileSync(tmpPath, buffer);

  // 4. Create Database Record
  const doc = await prisma.document.create({
    data: {
      name: originalName,
      size: file.size,
      mimeType: file.type || "application/octet-stream",
      status: "processing",
    },
  });

  // 5. Start Background Processing
  processDocument(doc.id, tmpPath, file.type).catch((err) => {
    console.error(`[Upload Error] Document ${doc.id}:`, err);
  });

  return NextResponse.json({
    document: {
      ...doc,
      createdAt: doc.createdAt.toISOString(),
      updatedAt: doc.updatedAt.toISOString()
    }
  }, { status: 201 });
}

/**
 * Background Pipeline: Parse -> Chunk -> Embed
 */
async function processDocument(docId: string, tmpPath: string, mimeType: string) {
  try {
    // A. Extract Text
    const { text, pageCount } = await parseFile(tmpPath, mimeType);
    if (!text?.trim()) throw new Error("Document appears to be empty.");

    // B. Chunking
    const chunks = chunkText(text);

    // C. Save Chunks to DB
    await prisma.chunk.createMany({
      data: chunks.map((c) => ({
        documentId: docId,
        index: c.index,
        text: c.text,
      })),
    });

    // D. Update Status to Ready
    await prisma.document.update({
      where: { id: docId },
      data: { status: "ready", pageCount: pageCount ?? null },
    });

    // E. Sequential Embedding (Updated for Gemini)
    const savedChunks = await prisma.chunk.findMany({
      where: { documentId: docId },
      select: { id: true, text: true },
    });

    console.log(`[Gemini] Starting embeddings for ${savedChunks.length} chunks...`);

    for (const chunk of savedChunks) {
      try {
        await embedAndStoreChunk(chunk.id, chunk.text);

        // 💡 ADDED: Small delay (150ms) to respect Google API rate limits
        await new Promise((resolve) => setTimeout(resolve, 150));

      } catch (e) {
        console.error(`[Gemini Error] Failed to embed chunk ${chunk.id}:`, e);
      }
    }

    console.log(`[Gemini] Embedding process finished for ${docId}`);

  } catch (err: any) {
    await prisma.document.update({
      where: { id: docId },
      data: { status: "error", errorMsg: err.message },
    });
  } finally {
    if (fs.existsSync(tmpPath)) fs.unlinkSync(tmpPath);
  }
}