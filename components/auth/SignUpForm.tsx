"use client";

import { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { signUpWithEmail } from "@/app/actions/auth";

export function SignUpForm() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const { error: err } = await signUpWithEmail(email, password);
    setLoading(false);
    if (err) {
      setError(err);
      return;
    }
    setDone(true);
  }

  if (done) {
    return (
      <div className="flex w-full max-w-sm flex-col gap-4">
        <h1 className="text-lg font-medium text-zinc-900">Check your email</h1>
        <p className="text-sm text-zinc-600">
          We sent a confirmation link to {email}. Click it to sign in.
        </p>
        <Link href="/login" className="text-sm text-zinc-900 underline">
          Back to sign in
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="flex w-full max-w-sm flex-col gap-4">
      <h1 className="text-lg font-medium text-zinc-900">Create account</h1>
      {error && (
        <p className="text-sm text-red-600" role="alert">
          {error}
        </p>
      )}
      <Input
        type="email"
        placeholder="Email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        required
        aria-label="Email"
      />
      <Input
        type="password"
        placeholder="Password (min 6 characters)"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        minLength={6}
        required
        aria-label="Password"
      />
      <Button type="submit" loading={loading}>
        Sign up
      </Button>
      <p className="text-sm text-zinc-600">
        Already have an account?{" "}
        <Link href="/login" className="text-zinc-900 underline">
          Sign in
        </Link>
      </p>
    </form>
  );
}
