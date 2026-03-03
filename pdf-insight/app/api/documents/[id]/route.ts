// app/api/documents/[id]/route.ts
// GET    /api/documents/:id  → document detail + message history
// DELETE /api/documents/:id  → delete document and all related data

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { apiError } from "@/lib/validation";

export const runtime = "nodejs";

interface RouteParams {
  params: { id: string };
}

// ── GET ───────────────────────────────────────────────────────────────────────

export async function GET(
  _req: NextRequest,
  { params }: RouteParams
): Promise<NextResponse> {
  const { id } = params;

  const document = await prisma.document.findUnique({
    where: { id },
    select: {
      id: true,
      name: true,
      size: true,
      mimeType: true,
      pageCount: true,
      status: true,
      errorMsg: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  if (!document) {
    return apiError("Document not found", 404);
  }

  const messages = await prisma.message.findMany({
    where: { documentId: id },
    orderBy: { createdAt: "asc" },
    select: {
      id: true,
      documentId: true,
      role: true,
      content: true,
      createdAt: true,
    },
  });

  return NextResponse.json({
    document: {
      ...document,
      createdAt: document.createdAt.toISOString(),
      updatedAt: document.updatedAt.toISOString(),
    },
    messages: messages.map((m) => ({
      ...m,
      createdAt: m.createdAt.toISOString(),
    })),
  });
}

// ── DELETE ────────────────────────────────────────────────────────────────────

export async function DELETE(
  _req: NextRequest,
  { params }: RouteParams
): Promise<NextResponse> {
  const { id } = params;

  const existing = await prisma.document.findUnique({ where: { id } });
  if (!existing) {
    return apiError("Document not found", 404);
  }

  // Cascade delete (chunks + messages) is handled by Prisma schema relations
  await prisma.document.delete({ where: { id } });

  return NextResponse.json({ success: true, deletedId: id });
}
