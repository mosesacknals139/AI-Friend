"use client";

export function Nav() {
  return (
    <nav className="flex items-center justify-between border-b border-border bg-white px-6 py-4">
      <h1 className="font-medium text-zinc-900">AI Friend</h1>
      <form action="/api/auth/signout" method="POST">
        <button
          type="submit"
          className="text-sm text-muted hover:text-zinc-800"
          aria-label="Sign out"
        >
          Sign out
        </button>
      </form>
    </nav>
  );
}
