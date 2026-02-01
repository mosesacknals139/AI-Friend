"use client";

import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/Button";

const MAX_MESSAGE_LENGTH = 2000;

interface ChatInputProps {
  onSend: (message: string) => void;
  onStop?: () => void;
  disabled?: boolean;
  isGenerating?: boolean;
  placeholder?: string;
}

export function ChatInput({
  onSend,
  onStop,
  disabled,
  isGenerating,
  placeholder = "Message…",
}: ChatInputProps) {
  const [value, setValue] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Auto-focus on mount
  useEffect(() => {
    textareaRef.current?.focus();
  }, []);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
  }, [value]);

  const handleSubmit = () => {
    const trimmed = value.trim();
    if (!trimmed || disabled) return;
    if (trimmed.length > MAX_MESSAGE_LENGTH) return;
    onSend(trimmed);
    setValue("");
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const newValue = e.target.value;
    if (newValue.length <= MAX_MESSAGE_LENGTH) {
      setValue(newValue);
    }
  };

  const charsRemaining = MAX_MESSAGE_LENGTH - value.length;
  const showWarning = charsRemaining < 100;

  return (
    <div className="flex flex-col gap-2">
      <div className="flex gap-2 rounded-xl border border-border bg-white p-2 shadow-soft">
        <textarea
          ref={textareaRef}
          value={value}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          disabled={disabled}
          rows={1}
          aria-label="Message input"
          aria-describedby={showWarning ? "char-count" : undefined}
          className="min-h-[44px] max-h-40 flex-1 resize-none rounded-lg border-0 bg-transparent px-3 py-2.5 text-sm outline-none placeholder:text-muted"
        />
        {isGenerating && onStop ? (
          <Button
            type="button"
            onClick={onStop}
            variant="secondary"
            className="self-end"
            aria-label="Stop generation"
          >
            Stop
          </Button>
        ) : (
          <Button
            type="button"
            onClick={handleSubmit}
            disabled={disabled || !value.trim() || value.length > MAX_MESSAGE_LENGTH}
            className="self-end"
            aria-label="Send message"
          >
            Send
          </Button>
        )}
      </div>
      {showWarning && (
        <p id="char-count" className="text-xs text-muted text-right">
          {charsRemaining} characters remaining
        </p>
      )}
    </div>
  );
}
