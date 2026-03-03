"use client";

import { useState, useCallback } from "react";
import Sidebar from "@/components/Sidebar";
import Header from "@/components/Header";
import UploadArea from "@/components/UploadArea";
import ChatInterface from "@/components/ChatInterface";
import Footer from "@/components/Footer";
import type { DocumentRecord, MessageRecord } from "@/types";
import { fetchDocument } from "@/lib/api-client";

export default function Home() {
  const [activeDoc, setActiveDoc] = useState<DocumentRecord | null>(null);
  const [chatHistory, setChatHistory] = useState<MessageRecord[]>([]);
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  const handleDocSelect = useCallback(async (doc: DocumentRecord) => {
    setActiveDoc(doc);
    // Load existing message history for this document
    try {
      const detail = await fetchDocument(doc.id);
      setChatHistory(detail.messages);
      // Also update doc record with latest status
      setActiveDoc(detail.document);
    } catch {
      setChatHistory([]);
    }
  }, []);

  const handleUploadComplete = useCallback((doc: DocumentRecord) => {
    setActiveDoc(doc);
    setChatHistory([]);
    // Refresh the sidebar list
    setRefreshTrigger((n) => n + 1);
  }, []);

  const handleNewChat = useCallback(() => {
    setActiveDoc(null);
    setChatHistory([]);
  }, []);

  return (
    <div className="flex h-screen overflow-hidden">
      <Sidebar
        activeDocId={activeDoc?.id ?? null}
        onDocSelect={handleDocSelect}
        onNewChat={handleNewChat}
        refreshTrigger={refreshTrigger}
      />

      <main className="flex-1 flex flex-col bg-background-light dark:bg-background-dark relative overflow-hidden">
        <Header documentName={activeDoc?.name ?? null} documentStatus={activeDoc?.status ?? null} />

        {activeDoc ? (
          <ChatInterface
            documentId={activeDoc.id}
            documentName={activeDoc.name}
            initialMessages={chatHistory}
          />
        ) : (
          <UploadArea onUploadComplete={handleUploadComplete} />
        )}

        <Footer />
      </main>
    </div>
  );
}
