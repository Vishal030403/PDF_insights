"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { sendChatMessage } from "@/lib/api-client";
import type { MessageRecord } from "@/types";

interface ChatInterfaceProps {
  documentId: string;
  documentName: string;
  initialMessages?: MessageRecord[];
}

function formatContent(content: string): string {
  return content
    .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
    .replace(/\*(.*?)\*/g, "<em>$1</em>")
    .replace(/`(.*?)`/g, '<code class="bg-slate-200 dark:bg-slate-700 px-1 rounded text-xs font-mono">$1</code>')
    .replace(/\n/g, "<br/>");
}

export default function ChatInterface({
  documentId,
  documentName,
  initialMessages = [],
}: ChatInterfaceProps) {
  const [messages, setMessages] = useState<MessageRecord[]>([
    {
      id: "welcome",
      documentId,
      role: "assistant",
      content: `I've analyzed **${documentName}**. Ask me anything — key findings, specific data points, summaries, or comparisons.`,
      createdAt: new Date().toISOString(),
    },
    ...initialMessages,
  ]);
  const [input, setInput] = useState("");
  const [isStreaming, setIsStreaming] = useState(false);
  const [streamingContent, setStreamingContent] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<(() => void) | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, streamingContent]);

  const sendMessage = useCallback(() => {
    if (!input.trim() || isStreaming) return;
    const userText = input.trim();
    setInput("");

    // Reset textarea height
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
    }

    // Append user message optimistically
    const userMsg: MessageRecord = {
      id: `user-${Date.now()}`,
      documentId,
      role: "user",
      content: userText,
      createdAt: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, userMsg]);
    setIsStreaming(true);
    setStreamingContent("");

    abortRef.current = sendChatMessage(documentId, userText, {
      onDelta: (delta) => setStreamingContent((prev) => prev + delta),
      onDone: () => {
        setIsStreaming(false);
        setStreamingContent((current) => {
          const assistantMsg: MessageRecord = {
            id: `ai-${Date.now()}`,
            documentId,
            role: "assistant",
            content: current,
            createdAt: new Date().toISOString(),
          };
          setMessages((prev) => [...prev, assistantMsg]);
          return "";
        });
      },
      onError: (err) => {
        setIsStreaming(false);
        setStreamingContent("");
        const errMsg: MessageRecord = {
          id: `err-${Date.now()}`,
          documentId,
          role: "assistant",
          content: `⚠️ ${err}`,
          createdAt: new Date().toISOString(),
        };
        setMessages((prev) => [...prev, errMsg]);
      },
    });
  }, [input, isStreaming, documentId]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const stopStreaming = () => {
    abortRef.current?.();
    setIsStreaming(false);
    if (streamingContent) {
      const msg: MessageRecord = {
        id: `ai-${Date.now()}`,
        documentId,
        role: "assistant",
        content: streamingContent + " *(stopped)*",
        createdAt: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, msg]);
      setStreamingContent("");
    }
  };

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      {/* Messages */}
      <div className="flex-1 overflow-y-auto custom-scrollbar p-6 space-y-6">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex gap-4 ${msg.role === "user" ? "flex-row-reverse" : ""}`}
          >
            <div className="shrink-0">
              {msg.role === "assistant" ? (
                <div className="size-9 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center">
                  <span className="material-symbols-outlined text-primary text-lg">robot_2</span>
                </div>
              ) : (
                <div className="size-9 rounded-xl bg-gradient-to-br from-primary/80 to-primary/40 flex items-center justify-center">
                  <span className="text-white text-xs font-bold">AH</span>
                </div>
              )}
            </div>
            <div
              className={`max-w-[75%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                msg.role === "assistant"
                  ? "bg-slate-100 dark:bg-slate-800/60 text-slate-700 dark:text-slate-200 rounded-tl-sm border border-slate-200 dark:border-slate-700/50"
                  : "bg-primary text-white rounded-tr-sm"
              }`}
              dangerouslySetInnerHTML={{ __html: formatContent(msg.content) }}
            />
          </div>
        ))}

        {/* Live streaming bubble */}
        {isStreaming && (
          <div className="flex gap-4">
            <div className="size-9 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-primary text-lg">robot_2</span>
            </div>
            <div className="max-w-[75%] rounded-2xl rounded-tl-sm px-4 py-3 text-sm leading-relaxed bg-slate-100 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/50 text-slate-700 dark:text-slate-200">
              {streamingContent ? (
                <span dangerouslySetInnerHTML={{ __html: formatContent(streamingContent) }} />
              ) : (
                <span className="flex items-center gap-1">
                  {[0, 1, 2].map((i) => (
                    <span
                      key={i}
                      style={{ animationDelay: `${i * 150}ms` }}
                      className="size-2 rounded-full bg-slate-400 dark:bg-slate-500 animate-bounce inline-block"
                    />
                  ))}
                </span>
              )}
              <span className="inline-block w-0.5 h-4 bg-primary ml-0.5 animate-pulse align-middle" />
            </div>
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* Input area */}
      <div className="p-4 border-t border-slate-200 dark:border-slate-800">
        <div className="flex gap-3 items-end max-w-4xl mx-auto">
          <div className="flex-1 relative">
            <textarea
              ref={textareaRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ask anything about your document..."
              rows={1}
              disabled={isStreaming}
              className="w-full resize-none rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/50 px-4 py-3 pr-12 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/40 focus:border-primary/40 transition-all custom-scrollbar disabled:opacity-60"
              style={{ maxHeight: "160px" }}
              onInput={(e) => {
                const el = e.currentTarget;
                el.style.height = "auto";
                el.style.height = Math.min(el.scrollHeight, 160) + "px";
              }}
            />
            {isStreaming ? (
              <button
                onClick={stopStreaming}
                className="absolute right-2 bottom-2 size-9 rounded-lg bg-red-500 hover:bg-red-600 flex items-center justify-center transition-all"
                title="Stop generating"
              >
                <span className="material-symbols-outlined text-white text-lg">stop</span>
              </button>
            ) : (
              <button
                onClick={sendMessage}
                disabled={!input.trim()}
                className="absolute right-2 bottom-2 size-9 rounded-lg bg-primary hover:bg-primary/90 disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center transition-all active:scale-95"
              >
                <span className="material-symbols-outlined text-white text-lg">send</span>
              </button>
            )}
          </div>
        </div>
        <p className="text-center text-xs text-slate-400 mt-2">
          Press{" "}
          <kbd className="px-1 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-500 text-[10px] font-mono">Enter</kbd>{" "}
          to send,{" "}
          <kbd className="px-1 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-500 text-[10px] font-mono">Shift+Enter</kbd>{" "}
          for new line
        </p>
      </div>
    </div>
  );
}
