import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { retrieveRelevantChunks } from "@/lib/vectorStore";
import { buildSystemPrompt, chat, chatStream } from "@/lib/ai";
import { chatBodySchema, apiError } from "@/lib/validation";

export const runtime = "nodejs";
export const maxDuration = 60; // Adjust based on model latency

export async function POST(req: NextRequest): Promise<NextResponse | Response> {
  // 1. Parse and Validate Request Body
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return apiError("Request body must be valid JSON", 400);
  }

  const parsed = chatBodySchema.safeParse(body);
  if (!parsed.success) {
    const details = parsed.error.issues.map((i) => i.message).join("; ");
    return apiError("Invalid request body", 400, details);
  }

  const { documentId, message } = parsed.data;

  // 2. Load Document and Validate Status
  const document = await prisma.document.findUnique({
    where: { id: documentId },
    select: { id: true, name: true, status: true },
  });

  if (!document) return apiError("Document not found", 404);
  if (document.status === "processing") {
    return apiError("Document is still being indexed. Please wait.", 202);
  }
  if (document.status === "error") {
    return apiError("Document processing failed. Please re-upload.", 422);
  }

  // 3. Fetch Chat History (Last 10 turns)
  const history = await prisma.message.findMany({
    where: { documentId },
    orderBy: { createdAt: "asc" },
    take: 20, 
    select: { role: true, content: true },
  });

  // 4. RAG: Retrieve Context
  const relevantChunks = await retrieveRelevantChunks(documentId, message, 5);
  const context = relevantChunks.join("\n\n---\n\n");

  if (!context) {
    return apiError("No relevant context found. Indexing may be incomplete.", 422);
  }

  // 5. Build System Prompt and Prepare Message Chain
  const systemPrompt = buildSystemPrompt(document.name, context);
  const fullMessageHistory = [
    ...history.map(m => ({ role: m.role as "user" | "assistant", content: m.content })),
    { role: "user" as const, content: message },
  ];

  // 6. Save User Message to Database
  await prisma.message.create({
    data: { documentId, role: "user", content: message },
  });

  // 7. Decide Streaming vs. Non-Streaming
  const acceptHeader = req.headers.get("accept") ?? "";
  const wantsJson = acceptHeader.includes("application/json");

  if (wantsJson) {
    const responseText = await chat(systemPrompt, fullMessageHistory);
    await prisma.message.create({
      data: { documentId, role: "assistant", content: responseText },
    });
    return NextResponse.json({ message: responseText });
  }

  // 8. Handle Streaming Response (SSE)
  const encoder = new TextEncoder();
  let accumulatedResponse = "";

  const stream = new ReadableStream({
    async start(controller) {
      try {
        for await (const delta of chatStream(systemPrompt, fullMessageHistory)) {
          accumulatedResponse += delta;
          // Format as Server-Sent Event: data: {"delta":"..."}\n\n
          const sseFrame = `data: ${JSON.stringify({ delta })}\n\n`;
          controller.enqueue(encoder.encode(sseFrame));
        }

        // Finalize: Save assistant response and send [DONE]
        await prisma.message.create({
          data: { documentId, role: "assistant", content: accumulatedResponse },
        });

        controller.enqueue(encoder.encode("data: [DONE]\n\n"));
      } catch (err) {
        const errorMsg = err instanceof Error ? err.message : "Internal Stream Error";
        controller.enqueue(encoder.encode(`data: ${JSON.stringify({ error: errorMsg })}\n\n`));
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      "Connection": "keep-alive",
    },
  });
}