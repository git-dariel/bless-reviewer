"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Library, Settings } from "lucide-react";
import { cn } from "@/lib/utils";

const creationRoutes = ["/import", "/reviewers/prompt-builder", "/reviewers/import-preview"];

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
      pathname.startsWith("/results/") ||
      (pathname.startsWith("/reviewers/") &&
        !creationRoutes.some((route) => pathname.startsWith(route))),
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
    <div className="min-h-svh bg-background">
      <main className="pb-nav-safe mx-auto min-h-svh w-full max-w-[1200px] px-4 pt-6 sm:px-6 md:px-8 md:pt-8">
        {children}
      </main>

      <nav
        aria-label="Primary navigation"
        className="safe-bottom fixed inset-x-0 bottom-0 z-40 border-t border-border/80 bg-card/95 px-3 pt-2 shadow-[0_-8px_30px_rgb(97_43_68/0.08)] backdrop-blur-md md:inset-x-auto md:bottom-5 md:left-1/2 md:w-auto md:-translate-x-1/2 md:rounded-2xl md:border md:p-1.5 md:shadow-[0_12px_36px_rgb(97_43_68/0.12)]"
      >
        <div className="mx-auto grid max-w-md grid-cols-3 gap-1 md:flex md:max-w-none md:items-center md:gap-1.5">
          {navigation.map((item) => {
            const Icon = item.icon;
            const active = item.matches(pathname);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex min-h-12 flex-col items-center justify-center gap-1 rounded-xl px-4 py-1.5 text-[11px] font-bold transition-colors md:min-h-11 md:min-w-[116px] md:flex-row md:gap-2.5 md:px-5 md:text-sm",
                  active
                    ? "bg-blush text-pink-ink"
                    : "text-muted-foreground hover:bg-muted/70 hover:text-foreground",
                )}
              >
                <Icon className="size-5 md:size-[18px]" aria-hidden="true" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
