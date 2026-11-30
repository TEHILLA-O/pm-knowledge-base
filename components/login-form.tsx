"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { copy } from "@/lib/copy";

export function LoginForm({ next, signedIn }: { next: string; signedIn: boolean }) {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setPending(true);
    setError("");
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(data.error || copy.wrongPassword);
      router.push(next.startsWith("/") ? next : "/");
      router.refresh();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : copy.wrongPassword);
    } finally {
      setPending(false);
    }
  }

  async function signOut() {
    setPending(true);
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
    router.refresh();
  }

  if (signedIn) {
    return (
      <button className="btn btn-primary" type="button" onClick={() => void signOut()} disabled={pending}>
        {copy.signOut}
      </button>
    );
  }

  return (
    <form className="card max-w-md space-y-3 p-4" onSubmit={(event) => void submit(event)}>
      <label className="block text-sm" htmlFor="admin-password">
        {copy.password}
        <input
          id="admin-password"
          className="field mt-1"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          required
          minLength={8}
        />
      </label>
      {error ? (
        <p className="text-sm text-[#8b3d32]" role="alert">
          {error}
        </p>
      ) : null}
      <button className="btn btn-primary" type="submit" disabled={pending}>
        {copy.signIn}
      </button>
    </form>
  );
}
