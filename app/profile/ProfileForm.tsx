"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { updateProfile } from "@/app/actions/profile";

interface ProfileFormProps {
  defaultTone: string;
  defaultDisplayName: string;
}

export function ProfileForm({ defaultTone, defaultDisplayName }: ProfileFormProps) {
  const [tone, setTone] = useState(defaultTone);
  const [displayName, setDisplayName] = useState(defaultDisplayName);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<"success" | "error" | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setMessage(null);
    const formData = new FormData();
    formData.set("tone", tone);
    formData.set("display_name", displayName);
    const { error } = await updateProfile(formData);
    setLoading(false);
    setMessage(error ? "error" : "success");
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <label className="text-sm font-medium text-zinc-700">
        Display name (how you’d like to be called)
      </label>
      <Input
        value={displayName}
        onChange={(e) => setDisplayName(e.target.value)}
        placeholder="e.g. Alex"
      />
      <label className="text-sm font-medium text-zinc-700">
        Tone preference
      </label>
      <Input
        value={tone}
        onChange={(e) => setTone(e.target.value)}
        placeholder="e.g. warm and calm"
      />
      <Button type="submit" loading={loading}>
        Save
      </Button>
      {message === "success" && (
        <p className="text-sm text-green-600">Saved.</p>
      )}
      {message === "error" && (
        <p className="text-sm text-red-600">Failed to save. Try again.</p>
      )}
    </form>
  );
}
