// lib/chunker.ts
// Splits raw document text into overlapping chunks suitable for RAG retrieval.

export interface TextChunk {
  index: number;
  text: string;
}

const DEFAULT_CHUNK_SIZE = 1500;   // characters per chunk
const DEFAULT_OVERLAP    = 200;    // overlap between consecutive chunks

/**
 * Split text into overlapping chunks.
 *
 * Strategy:
 *   1. Split by double-newline (paragraph boundaries) first.
 *   2. Accumulate paragraphs into a chunk until we hit CHUNK_SIZE.
 *   3. On overflow, start a new chunk with OVERLAP characters carried over.
 */
export function chunkText(
  text: string,
  chunkSize: number = DEFAULT_CHUNK_SIZE,
  overlap: number = DEFAULT_OVERLAP
): TextChunk[] {
  // Normalise whitespace
  const normalised = text.replace(/\r\n/g, "\n").replace(/\n{3,}/g, "\n\n").trim();

  if (normalised.length === 0) return [];

  // If the whole text is short enough, return as a single chunk
  if (normalised.length <= chunkSize) {
    return [{ index: 0, text: normalised }];
  }

  const paragraphs = normalised.split(/\n\n+/);
  const chunks: TextChunk[] = [];
  let current = "";
  let index = 0;

  for (const paragraph of paragraphs) {
    const candidate = current ? `${current}\n\n${paragraph}` : paragraph;

    if (candidate.length <= chunkSize) {
      current = candidate;
    } else {
      // Flush current chunk
      if (current) {
        chunks.push({ index: index++, text: current.trim() });
        // Carry over the tail for overlap
        current = current.slice(Math.max(0, current.length - overlap)) + "\n\n" + paragraph;
      } else {
        // Single paragraph larger than chunkSize — hard-split it
        const sub = hardSplit(paragraph, chunkSize, overlap);
        for (const s of sub) {
          chunks.push({ index: index++, text: s });
        }
        current = "";
      }
    }
  }

  if (current.trim()) {
    chunks.push({ index: index++, text: current.trim() });
  }

  return chunks;
}

/** Character-level hard split for very long paragraphs */
function hardSplit(text: string, size: number, overlap: number): string[] {
  const parts: string[] = [];
  let start = 0;
  while (start < text.length) {
    const end = Math.min(start + size, text.length);
    parts.push(text.slice(start, end));
    start = end - overlap;
  }
  return parts;
}
