import { GoogleGenerativeAI } from "@google/generative-ai";

const genAI = new GoogleGenerativeAI(process.env.GOOGLE_GENERATIVE_AI_API_KEY!);
export const AI_MODEL = "models/gemini-1.5-flash";

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

/**
 * Constructs the system prompt with document context.
 */
export function buildSystemPrompt(documentName: string, context: string): string {
  return `You are a helpful assistant specialized in the document: "${documentName}".
  
  CONTEXT:
  ${context}
  
  RULES:
  1. Answer questions ONLY using the context above.
  2. If the answer is not in the context, say: "I'm sorry, I don't see that information in the document."
  3. Use Markdown for formatting.`;
}

/**
 * Standard Chat Completion
 */
export async function chat(systemPrompt: string, history: ChatMessage[]): Promise<string> {
const model = genAI.getGenerativeModel({ 
  model: "models/gemini-1.5-flash" 
});

  // Map roles: 'assistant' -> 'model'
  const geminiHistory = history.slice(0, -1).map(msg => ({
    role: msg.role === "assistant" ? "model" : "user",
    parts: [{ text: msg.content }],
  }));

  const chatSession = model.startChat({ history: geminiHistory });
  const lastUserMessage = history[history.length - 1].content;
  
  const result = await chatSession.sendMessage(lastUserMessage);
  return result.response.text();
}

/**
 * Streaming Chat Completion (SSE compatible)
 */
export async function* chatStream(systemPrompt: string, history: ChatMessage[]): AsyncGenerator<string> {
  const model = genAI.getGenerativeModel({ 
    model: "models/gemini-1.5-flash", 
    systemInstruction: systemPrompt 
  });

  const geminiHistory = history.slice(0, -1).map(msg => ({
    role: msg.role === "assistant" ? "model" : "user",
    parts: [{ text: msg.content }],
  }));

  const chatSession = model.startChat({ history: geminiHistory });
  const lastUserMessage = history[history.length - 1].content;
  
  const result = await chatSession.sendMessageStream(lastUserMessage);

  for await (const chunk of result.stream) {
    const text = chunk.text();
    if (text) yield text;
  }
}

/**
 * Automatic Summary Generation
 */
export async function generateSummary(documentName: string, textSample: string): Promise<string> {
  const model = genAI.getGenerativeModel({ model: AI_MODEL });
  
  const prompt = `Summarize the following document accurately in 3-5 sentences.
  Document Name: ${documentName}
  Content: ${textSample.slice(0, 8000)}`;

  const result = await model.generateContent(prompt);
  return result.response.text();
}