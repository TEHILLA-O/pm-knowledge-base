"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import * as Tooltip from "@radix-ui/react-tooltip";
import {
  FolderKanban,
  LayoutDashboard,
  Library,
  Lightbulb,
  MessageCircle,
  Plus,
  Scale,
} from "lucide-react";
import { copy } from "@/lib/copy";
import { cn } from "@/lib/cn";

const NAV = [
  { href: "/", label: copy.nav.overview, icon: LayoutDashboard },
  { href: "/knowledge", label: copy.nav.knowledge, icon: Library },
  { href: "/projects", label: copy.nav.projects, icon: FolderKanban },
  { href: "/lessons", label: copy.nav.lessons, icon: Lightbulb },
  { href: "/decisions", label: copy.nav.decisions, icon: Scale },
  { href: "/ask", label: copy.nav.ask, icon: MessageCircle },
  { href: "/add", label: copy.nav.add, icon: Plus },
];

const MOBILE = [
  { href: "/", label: "Home", icon: LayoutDashboard },
  { href: "/knowledge", label: "Library", icon: Library },
  { href: "/decisions", label: "Decisions", icon: Scale },
  { href: "/lessons", label: "Lessons", icon: Lightbulb },
  { href: "/ask", label: "Ask", icon: MessageCircle },
];

function isActive(href: string, pathname: string) {
  if (href === "/") return pathname === "/";
  if (href === "/knowledge") return pathname.startsWith("/knowledge") || pathname.startsWith("/documents");
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function Shell({ children, access }: { children: React.ReactNode; access: "demo" | "signedOut" | "admin" }) {
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "/" || event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable)) return;
      event.preventDefault();
      const field = document.getElementById("library-search");
      if (field instanceof HTMLInputElement) field.focus();
      else router.push("/knowledge");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [router]);

  return (
    <Tooltip.Provider delayDuration={350} skipDelayDuration={400}>
      <div className="shell">
        <aside className="sidebar">
          <Link href="/" className="flex items-center gap-3 px-2 py-1 text-[var(--sidebar-text)] no-underline">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#e4b15a] font-display text-lg text-[#1c1915]">M</span>
            <span>
              <span className="block font-display text-lg leading-none">{copy.studio.split(" ")[0]}</span>
              <span className="mt-1 block text-xs text-[rgba(246,241,232,0.62)]">{copy.studioLine}</span>
            </span>
          </Link>
          <nav className="mt-2 flex flex-col gap-1" aria-label={copy.product}>
            {NAV.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.href, pathname);
              return (
                <Link key={item.href} href={item.href} className={cn("nav-link", active && "is-active")} aria-current={active ? "page" : undefined}>
                  <Icon size={18} strokeWidth={1.75} aria-hidden />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
          <div className="mt-auto">
            <div className="rounded-2xl bg-[rgba(246,241,232,0.06)] p-3">
              <p className="font-display text-lg leading-tight">{copy.assistantTitle}</p>
              <p className="mt-1 text-sm leading-5 text-[rgba(246,241,232,0.7)]">{copy.assistantBody}</p>
              <Link href="/ask" className="btn btn-gold mt-3 w-full">
                {copy.askNow}
              </Link>
              <Link href="/drafts" className="mt-2 block px-2 text-center text-sm text-[rgba(246,241,232,0.7)] no-underline">
                {copy.nav.outbox}
              </Link>
            </div>
            <p className="mt-3 px-3 text-xs text-[rgba(246,241,232,0.45)]">{copy.fictional}</p>
          </div>
        </aside>
        <div className="content" id="content">
          <div className="mobilebar">
            <Link href="/" className="font-display text-lg text-[var(--sidebar-text)] no-underline">
              {copy.studio.split(" ")[0]}
            </Link>
            <Link href="/add" className="btn btn-gold" aria-label={copy.nav.add}>
              <Plus size={16} aria-hidden />
              {copy.nav.add}
            </Link>
          </div>
          {access === "demo" ? (
            <p className="mb-4 rounded-2xl bg-[#f6f1e6] px-4 py-3 text-sm leading-6">{copy.readOnlyBanner}</p>
          ) : null}
          {access === "signedOut" ? (
            <p className="mb-4 rounded-2xl bg-[#f6f1e6] px-4 py-3 text-sm leading-6">
              {copy.signInBanner}{" "}
              <Link href="/login" className="font-medium">
                {copy.signIn}
              </Link>
            </p>
          ) : null}
          {access === "admin" ? (
            <p className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-[#e7f6ee] px-4 py-3 text-sm">
              <span>{copy.signedInBanner}</span>
              <Link href="/login" className="font-medium">
                {copy.signOut}
              </Link>
            </p>
          ) : null}
          {children}
        </div>
        <nav className="bottomnav" aria-label={copy.product}>
          {MOBILE.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href, pathname);
            return (
              <Link key={item.href} href={item.href} className={cn(active && "is-active")} aria-current={active ? "page" : undefined} aria-label={item.href === "/lessons" ? copy.nav.lessons : item.label}>
                <Icon size={18} strokeWidth={1.75} aria-hidden />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>
    </Tooltip.Provider>
  );
}
