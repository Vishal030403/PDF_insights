import { GoogleGenerativeAI } from "@google/generative-ai";
import { prisma } from "./prisma";

// 1. Initialize Gemini with your API Key
const genAI = new GoogleGenerativeAI(process.env.GOOGLE_GENERATIVE_AI_API_KEY!);

// Gemini's state-of-the-art embedding model
const EMBEDDING_MODEL = "models/text-embedding-004";

/**
 * Generate an embedding vector using Google Gemini.
 */
export async function embedText(text: string): Promise<number[]> {
  const model = genAI.getGenerativeModel({ model: EMBEDDING_MODEL });
  const result = await model.embedContent(text);

  // result.embedding.values is the array of floats
  return result.embedding.values;
}

/**
 * Serialise a float array to a string for SQLite storage.
 */
export function serializeEmbedding(vec: number[]): string {
  return vec.join("|");
}

/**
 * Deserialise a stored embedding string back to a float array.
 */
export function deserializeEmbedding(stored: string): number[] {
  return stored.split("|").map(Number);
}

/** * Math: Cosine similarity in [−1, 1] 
 * Measures the angle between two vectors to determine content similarity.
 */
function cosineSimilarity(a: number[], b: number[]): number {
  let dot = 0;
  let magA = 0;
  let magB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    magA += a[i] * a[i];
    magB += b[i] * b[i];
  }
  if (magA === 0 || magB === 0) return 0;
  return dot / (Math.sqrt(magA) * Math.sqrt(magB));
}

/**
 * Takes a chunk from the DB, generates its vector, and saves it.
 */
export async function embedAndStoreChunk(chunkId: string, text: string): Promise<void> {
  try {
    const vector = await embedText(text);
    const serialized = serializeEmbedding(vector);

    await prisma.chunk.update({
      where: { id: chunkId },
      data: { embedding: serialized },
    });
  } catch (err) {
    console.error(`[Gemini VectorStore] Failed to embed chunk ${chunkId}:`, err);
  }
}

/**
 * RAG Core: Retrieves the most relevant text chunks from a document based on a user query.
 */
export async function retrieveRelevantChunks(
  documentId: string,
  query: string,
  topK: number = 5
): Promise<string[]> {
  // 1. Fetch all chunks for this document
  const chunks = await prisma.chunk.findMany({
    where: { documentId },
    select: { id: true, text: true, embedding: true, index: true },
    orderBy: { index: "asc" },
  });

  if (chunks.length === 0) return [];

  const chunksWithEmbeddings = chunks.filter((c) => c.embedding);

  if (chunksWithEmbeddings.length > 0) {
    let queryVec: number[];
    try {
      // 2. Turn the user's question into a vector
      queryVec = await embedText(query);
    } catch (err) {
      console.error("[Gemini VectorStore] Query embedding failed, falling back to keywords:", err);
      return keywordRank(chunks, query, topK);
    }

    // 3. Compare the question vector against all document chunk vectors
    const scored = chunksWithEmbeddings.map((chunk) => ({
      text: chunk.text,
      score: cosineSimilarity(queryVec, deserializeEmbedding(chunk.embedding!)),
    }));

    // 4. Return the top matches
    return scored
      .sort((a, b) => b.score - a.score)
      .slice(0, topK)
      .map((c) => c.text);
  }

  // Fallback if no embeddings exist yet
  return keywordRank(chunks, query, topK);
}

/**
 * Simple keyword search fallback if AI embedding fails.
 */
function keywordRank(
  chunks: { text: string }[],
  query: string,
  topK: number
): string[] {
  const keywords = query.toLowerCase().split(/\s+/).filter((w) => w.length > 2);
  const scored = chunks.map((chunk) => {
    const lower = chunk.text.toLowerCase();
    const score = keywords.reduce((acc, kw) => acc + (lower.includes(kw) ? 1 : 0), 0);
    return { text: chunk.text, score };
  });

  return scored
    .sort((a, b) => b.score - a.score)
    .slice(0, topK)
    .map((c) => c.text);
}