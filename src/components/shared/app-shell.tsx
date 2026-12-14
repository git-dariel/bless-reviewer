"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, Clock3, Home, Library, Settings } from "lucide-react";
import { cn } from "@/lib/utils";

const creationRoutes = [
  "/import",
  "/reviewers/new",
  "/reviewers/generating",
  "/reviewers/prompt-builder",
  "/reviewers/import-preview",
];

const navigation = [
  {
    href: "/",
    label: "Home",
    icon: Home,
    matches: (pathname: string) =>
      pathname === "/" || creationRoutes.some((route) => pathname.startsWith(route)),
  },
  {
    href: "/library",
    label: "Library",
    icon: Library,
    matches: (pathname: string) =>
      pathname.startsWith("/library") ||
      pathname.startsWith("/modules/") ||
      (pathname.startsWith("/reviewers/") &&
        !creationRoutes.some((route) => pathname.startsWith(route))),
  },
  {
    href: "/history",
    label: "History",
    icon: Clock3,
    matches: (pathname: string) =>
      pathname.startsWith("/history") || pathname.startsWith("/results/"),
  },
  {
    href: "/settings",
    label: "Settings",
    icon: Settings,
    matches: (pathname: string) => pathname.startsWith("/settings"),
  },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  if (pathname.startsWith("/quiz/")) return <main className="min-h-svh">{children}</main>;
  return (
    <div className="min-h-svh md:grid md:grid-cols-[220px_1fr] xl:grid-cols-[248px_1fr]">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[220px] border-r bg-sidebar px-4 py-6 md:flex md:flex-col xl:w-[248px]">
        <Link
          href="/"
          className="mb-9 flex min-h-11 items-center gap-3 rounded-xl px-3 text-pink-ink"
        >
          <span className="grid size-10 place-items-center rounded-xl bg-primary text-primary-foreground">
            <BookOpen className="size-5" />
          </span>
          <span>
            <span className="block font-heading text-lg font-bold">Study Bloom</span>
            <span className="block text-xs text-muted-foreground">Offline study companion</span>
          </span>
        </Link>
        <nav aria-label="Primary navigation" className="space-y-2">
          {navigation.map((item) => {
            const Icon = item.icon;
            const active = item.matches(pathname);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-semibold transition-colors",
                  active
                    ? "bg-sidebar-accent text-sidebar-accent-foreground"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground",
                )}
              >
                <Icon className="size-5" />
                {item.label}
              </Link>
            );
          })}
        </nav>
      </aside>
      <div className="md:col-start-2">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b bg-background/95 px-5 backdrop-blur md:hidden">
          <Link
            href="/"
            className="flex min-h-11 items-center gap-2 font-heading font-bold text-pink-ink"
          >
            <span className="grid size-9 place-items-center rounded-xl bg-primary">
              <BookOpen className="size-4" />
            </span>
            Study Bloom
          </Link>
        </header>
        <main className="mx-auto min-h-[calc(100svh-4rem)] w-full max-w-[1240px] px-4 py-6 pb-28 sm:px-6 md:min-h-svh md:px-8 md:py-8 md:pb-10 xl:px-10">
          {children}
        </main>
      </div>
      <nav
        aria-label="Mobile navigation"
        className="safe-bottom fixed inset-x-0 bottom-0 z-40 grid grid-cols-4 border-t bg-card/98 px-2 pt-2 shadow-[0_-8px_30px_rgb(97_43_68/0.08)] backdrop-blur md:hidden"
      >
        {navigation.map((item) => {
          const Icon = item.icon;
          const active = item.matches(pathname);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex min-h-14 flex-col items-center justify-center gap-1 rounded-xl text-[11px] font-bold",
                active ? "bg-blush text-pink-ink" : "text-muted-foreground",
              )}
            >
              <Icon className="size-5" />
              {item.label}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
