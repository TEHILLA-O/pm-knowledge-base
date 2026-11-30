import type { Metadata } from "next";
import { LoginForm } from "@/components/login-form";
import { currentAccess } from "@/lib/access";
import { copy } from "@/lib/copy";
import { one } from "@/lib/query";

export const metadata: Metadata = { title: copy.signInTitle };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const next = one(params.next) || "/add";
  const access = await currentAccess();
  return (
    <div className="page space-y-4">
      <header>
        <p className="text-sm font-medium text-[var(--gold)]">{copy.studio}</p>
        <h1 className="mt-1 font-display text-4xl">{copy.signInTitle}</h1>
        <p className="mt-2 max-w-xl text-[var(--ink-soft)]">{access === "demo" ? copy.signInClosed : copy.signInLede}</p>
      </header>
      {access === "demo" ? null : <LoginForm next={next} signedIn={access === "admin"} />}
    </div>
  );
}
