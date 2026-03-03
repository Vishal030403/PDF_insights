// app/api/documents/route.ts
// GET /api/documents
//
// Returns all documents ordered by createdAt desc.
// Response: { documents: DocumentRecord[] }

import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

export async function GET(): Promise<NextResponse> {
  const documents = await prisma.document.findMany({
    orderBy: { createdAt: "desc" },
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

  return NextResponse.json({
    documents: documents.map((d) => ({
      ...d,
      createdAt: d.createdAt.toISOString(),
      updatedAt: d.updatedAt.toISOString(),
    })),
  });
}
