# PDF Insight AI — Full-Stack Next.js App

A production-ready PDF AI chat application built with **Next.js 14 App Router**, **TypeScript**, **Tailwind CSS**, **Prisma (SQLite)**, and **Ollama**.

---

## Architecture Overview

```
┌──────────────┐     multipart/form-data     ┌─────────────────────┐
│   Browser    │ ──────────────────────────► │  POST /api/upload   │
│              │                             │  • Validate file    │
│  UploadArea  │ ◄── { document } (201) ───  │  • Parse text       │
│              │                             │  • Chunk & store    │
│  Sidebar     │ ──── GET /api/documents ──► │  GET /api/documents │
│              │                             │                     │
│  ChatInterface│── POST /api/chat (SSE) ──► │  POST /api/chat     │
│              │                             │  • RAG retrieval    │
│              │ ◄── text/event-stream ───   │  • Ollama API       │
└──────────────┘                             └─────────────────────┘
                                                        │
                                              ┌─────────▼────────┐
                                              │  Prisma (SQLite)  │
                                              │  • documents      │
                                              │  • chunks         │
                                              │  • messages       │
                                              └──────────────────┘
```

### RAG Pipeline

1. **Upload** → File saved to /tmp, text extracted (pdf-parse / mammoth)
2. **Chunk** → Text split into ~1500-char overlapping segments
3. **Store** → Chunks saved to SQLite via Prisma
4. **Embed** → Each chunk embedded with `mxbai-embed-large` (background, non-blocking via Ollama)
5. **Retrieve** → On chat: embed user query, cosine-rank chunks, top-5 as context
6. **Generate** → Ollama builds answer from context, streams SSE back

---

## Quick Start

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment

```bash
cp .env.example .env.local
```

Edit `.env.local`:

```env
DATABASE_URL="file:./prisma/dev.db"   # SQLite (zero-config)
```

> [!NOTE]
> Ensure Ollama is running locally with the `llama3.2` and `mxbai-embed-large` models.

### 3. Initialise the database

```bash
npx prisma db push       # Creates dev.db
npx prisma generate      # Generates Prisma Client
```

### 4. Run the dev server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

---

## Project Structure

```
pdf-insight-ai/
├── app/
│   ├── layout.tsx                  Root layout (dark mode, fonts)
│   ├── page.tsx                    Main page (state orchestration)
│   ├── globals.css                 Tailwind + custom styles
│   └── api/
│       ├── upload/route.ts         POST /api/upload
│       ├── chat/route.ts           POST /api/chat  (SSE streaming)
│       └── documents/
│           ├── route.ts            GET  /api/documents
│           └── [id]/route.ts       GET | DELETE /api/documents/:id
│
├── components/
│   ├── Sidebar.tsx                 Document list (live-fetched, polling)
│   ├── Header.tsx                  Top bar with document status badge
│   ├── UploadArea.tsx              Drag-and-drop upload with progress
│   ├── ChatInterface.tsx           Streaming chat (SSE consumer)
│   └── Footer.tsx                  Status bar
│
├── lib/
│   ├── prisma.ts                   Prisma singleton (hot-reload safe)
│   ├── parser.ts                   PDF / DOCX / TXT text extraction
│   ├── chunker.ts                  Paragraph-aware text chunking
│   ├── vectorStore.ts              Embeddings + cosine similarity search (Ollama)
│   ├── ai.ts                       Ollama SDK wrapper (stream + non-stream)
│   ├── validation.ts               Zod schemas + API error helpers
│   └── api-client.ts               Typed client-side fetch helpers
│
├── types/index.ts                  Shared TypeScript interfaces
├── prisma/schema.prisma            DB schema (Document, Chunk, Message)
├── .env.example                    Environment variable template
├── tailwind.config.ts
└── next.config.js
```

---

## API Reference

### `POST /api/upload`
- **Body**: `multipart/form-data` with field `file`
- **Accepts**: `.pdf`, `.docx`, `.txt` (max 50 MB)
- **Returns**: `{ document: DocumentRecord }` (201)
- Processing (parse → chunk → embed) runs in the background.

### `GET /api/documents`
- **Returns**: `{ documents: DocumentRecord[] }`

### `GET /api/documents/:id`
- **Returns**: `{ document: DocumentRecord, messages: MessageRecord[] }`

### `DELETE /api/documents/:id`
- **Returns**: `{ success: true, deletedId: string }`

### `POST /api/chat`
- **Body**: `{ documentId: string, message: string }`
- **Default**: Streams `text/event-stream` with SSE events:
  - `data: {"delta":"..."}` — text chunk
  - `data: [DONE]` — end of stream
  - `data: {"error":"..."}` — error
- **Alt**: Send `Accept: application/json` for a single JSON response.

---

## Production Checklist

| Item | Notes |
|---|---|
| **Swap SQLite → PostgreSQL** | Set `DATABASE_URL` to a Postgres URL; update `datasource db` in `schema.prisma` to `provider = "postgresql"` |
| **Add pgvector** | Replace `embedding String?` with `pgvector` column for real ANN search |
| **File storage** | Replace `/tmp` with S3/R2 — store `storageKey` on `Document` model |
| **Auth** | Add NextAuth.js; scope documents to `userId` |
| **Rate limiting** | Add `@upstash/ratelimit` on `/api/chat` |
| **Error monitoring** | Add Sentry to API routes |
| **Deployment** | Vercel (set `maxDuration = 60` on chat route), Railway, or Fly.io |

---

## Tech Stack

| Layer | Library |
|---|---|
| Framework | Next.js 14 (App Router) |
| Language | TypeScript |
| Styling | Tailwind CSS |
| Database | Prisma + SQLite (dev) / PostgreSQL (prod) |
| AI | Ollama (`llama3.2`) |
| Embeddings | Ollama (`mxbai-embed-large`) |
| PDF Parsing | `pdf-parse` |
| DOCX Parsing | `mammoth` |
| Validation | Zod |
| Streaming | Native Web Streams API (SSE) |
