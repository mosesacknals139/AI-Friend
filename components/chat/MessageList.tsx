"use client";

import { useEffect, useRef } from "react";
import ReactMarkdown from "react-markdown";

interface Message {
  id: string;
  role: string;
  content: string;
  created_at?: string;
}

interface MessageListProps {
  messages: Message[];
  streamingContent: string | null;
}

export function MessageList({ messages, streamingContent }: MessageListProps) {
  const endRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to newest message
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, streamingContent]);

  if (messages.length === 0 && !streamingContent) {
    return (
      <div className="flex h-full items-center justify-center">
        <p className="text-sm text-muted">Start a conversation.</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4 pb-4">
      {messages.map((m) => (
        <div
          key={m.id}
          className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}
        >
          <div
            data-testid={`message-bubble-${m.role}`}
            className={`max-w-[85%] rounded-2xl px-4 py-2.5 ${m.role === "user"
              ? "bg-zinc-900 text-white"
              : "bg-zinc-100 text-zinc-800"
              }`}
          >
            {m.role === "assistant" ? (
              <div className="prose prose-sm prose-zinc max-w-none">
                <ReactMarkdown>{m.content}</ReactMarkdown>
              </div>
            ) : (
              <p className="whitespace-pre-wrap text-sm">{m.content}</p>
            )}
          </div>
        </div>
      ))}
      {streamingContent && (
        <div className="flex justify-start">
          <div className="max-w-[85%] rounded-2xl bg-zinc-100 px-4 py-2.5 text-zinc-800">
            <div className="prose prose-sm prose-zinc max-w-none">
              <ReactMarkdown>{streamingContent}</ReactMarkdown>
            </div>
            <span className="inline-block h-4 w-0.5 animate-pulse bg-zinc-500" />
          </div>
        </div>
      )}
      <div ref={endRef} />
    </div>
  );
}
