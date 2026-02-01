"use client";

import { useState, useCallback, useEffect, useRef } from "react";
import { MessageList } from "./MessageList";
import { ChatInput } from "./ChatInput";

interface Message {
  id: string;
  role: string;
  content: string;
  created_at?: string;
}

interface ChatPanelProps {
  conversationId: string | null;
  initialMessages?: Message[];
}

const STORAGE_KEY = "ai-friend-messages";

export function ChatPanel({ conversationId, initialMessages = [] }: ChatPanelProps) {
  const [messages, setMessages] = useState<Message[]>(initialMessages);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);
  const [streamingContent, setStreamingContent] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [convId, setConvId] = useState<string | null>(conversationId);
  const abortControllerRef = useRef<AbortController | null>(null);
  const lastSendTimeRef = useRef<number>(0);
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);
  const isMounted = useRef(false);

  useEffect(() => {
    isMounted.current = true;
    setMounted(true);
    return () => {
      isMounted.current = false;
    };
  }, []);

  // Persist messages to localStorage
  useEffect(() => {
    if (messages.length > 0) {
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(messages)); } catch { }
    }
  }, [messages]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  const loadMessages = useCallback(async (cid: string) => {
    try {
      const res = await fetch(`/api/conversations/${cid}/messages`);
      if (res.ok) {
        const data = await res.json();
        setMessages(data);
      }
    } catch {
      // Ignore load errors, fall back to empty
    }
  }, []);

  useEffect(() => {
    if (!mounted) return;

    if (conversationId) {
      setConvId(conversationId);
      loadMessages(conversationId);
    } else {
      setConvId(null);
      try {
        const stored = localStorage.getItem(STORAGE_KEY);
        if (stored) {
          setMessages(JSON.parse(stored));
        } else {
          // If no stored messages and no conversationId, default to empty (or initial)
          if (initialMessages.length === 0) setMessages([]);
        }
      } catch {
        setMessages([]);
      }
    }
  }, [conversationId, loadMessages, mounted, initialMessages]);

  const stopGeneration = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
    setLoading(false);
    setStreamingContent(null);
    // Don't show error on intentional stop
    setError(null);
  }, []);

  const sendMessage = useCallback(
    async (content: string) => {
      // Rate limit: prevent double clicks (500ms cooldown)
      const now = Date.now();
      if (now - lastSendTimeRef.current < 500) {
        return;
      }
      lastSendTimeRef.current = now;

      setLoading(true);
      setError(null);
      setStreamingContent("");
      const userMsg: Message = {
        id: crypto.randomUUID(),
        role: "user",
        content,
        created_at: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, userMsg]);

      // Create abort controller
      abortControllerRef.current = new AbortController();

      // Auto-cancel after 60s
      timeoutRef.current = setTimeout(() => {
        if (abortControllerRef.current) {
          abortControllerRef.current.abort();
        }
      }, 60000);

      try {
        const res = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ message: content, conversationId: convId }),
          signal: abortControllerRef.current.signal,
        });

        if (timeoutRef.current) clearTimeout(timeoutRef.current);

        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          throw new Error(data.error ?? "Failed to send");
        }
        const reader = res.body?.getReader();
        const decoder = new TextDecoder();
        let full = "";
        if (reader) {
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            const chunk = decoder.decode(value, { stream: true });
            full += chunk;
            setStreamingContent(full);
          }
        }
        setMessages((prev) => [
          ...prev,
          {
            id: crypto.randomUUID(),
            role: "assistant",
            content: full,
            created_at: new Date().toISOString(),
          },
        ]);
        setStreamingContent(null);
        const newConvId = res.headers.get("X-Conversation-Id");
        if (newConvId) setConvId(newConvId);
      } catch (e) {
        if (e instanceof Error && e.name === "AbortError") {
          // User cancelled - don't show error
          return;
        }
        setError(e instanceof Error ? e.message : "Something went wrong");
        // Remove the user message on error so they can try again
        setMessages((prev) => prev.filter((m) => m.id !== userMsg.id));
      } finally {
        if (isMounted.current) {
          setLoading(false);
          setStreamingContent(null);
        }
        abortControllerRef.current = null;
        if (timeoutRef.current) {
          clearTimeout(timeoutRef.current);
          timeoutRef.current = null;
        }
      }
    },
    [convId]
  );

  return (
    <div className="flex h-full flex-col">
      <div className="flex-1 overflow-y-auto px-4">
        <MessageList messages={messages} streamingContent={streamingContent} />
      </div>
      {error && (
        <p className="px-4 py-2 text-sm text-red-600" role="alert">
          {error}
        </p>
      )}
      <div className="border-t border-border bg-surface p-4">
        <ChatInput
          onSend={sendMessage}
          onStop={stopGeneration}
          disabled={loading}
          isGenerating={loading}
          placeholder="Message…"
        />
      </div>
    </div>
  );
}
