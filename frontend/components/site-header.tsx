"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ChevronDown, LayoutDashboard, Menu, Settings, X } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { CategoryIcon } from "@/components/category-icon";
import { buttonVariants } from "@/components/ui/button";
import { categories } from "@/lib/tools";
import { cn } from "@/lib/utils";

const primaryNav = [
  { href: "/", label: "Home" },
  { href: "/tools", label: "All Tools" },
  { href: "/tools/pdf", label: "PDF Tools" },
  { href: "/tools/image", label: "Image Tools" },
];

const otherCategories = categories.filter(
  (category) => category.slug !== "pdf" && category.slug !== "image",
);

export function SiteHeader() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [otherOpen, setOtherOpen] = useState(false);
  const otherRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMobileOpen(false);
    setOtherOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!otherOpen) return;
    function onPointerDown(event: MouseEvent) {
      const target = event.target as Node;
      if (otherRef.current && !otherRef.current.contains(target)) {
        setOtherOpen(false);
      }
    }
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, [otherOpen]);

  function isActive(href: string) {
    if (href === "/") return pathname === "/";
    return pathname === href || pathname.startsWith(`${href}/`);
  }

  return (
    <header className="sticky top-0 z-50 border-b border-line/80 bg-background/88 backdrop-blur-xl">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:z-50 focus:rounded-lg focus:bg-primary focus:px-3 focus:py-2 focus:text-sm focus:text-primary-foreground"
      >
        Skip to content
      </a>
      <div className="container-page flex h-[72px] items-center gap-3">
        <Link
          href="/"
          className="rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-4 focus-visible:ring-offset-background"
          aria-label="CUBE Nexus home"
        >
          <Logo />
        </Link>

        <nav
          className="ml-4 hidden items-center gap-0.5 lg:flex"
          aria-label="Primary"
        >
          {primaryNav.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              aria-current={isActive(item.href) ? "page" : undefined}
              className={cn(
                "rounded-lg px-3 py-2 text-[13.5px] font-medium transition-colors",
                isActive(item.href)
                  ? "bg-surface-2 text-foreground"
                  : "text-muted hover:bg-surface-2 hover:text-foreground",
              )}
            >
              {item.label}
            </Link>
          ))}

          <div className="relative" ref={otherRef}>
            <button
              type="button"
              onClick={() => setOtherOpen((open) => !open)}
              aria-expanded={otherOpen}
              aria-haspopup="true"
              className={cn(
                "inline-flex items-center gap-1 rounded-lg px-3 py-2 text-[13.5px] font-medium transition-colors",
                otherOpen
                  ? "bg-surface-2 text-foreground"
                  : "text-muted hover:bg-surface-2 hover:text-foreground",
              )}
            >
              Other Tools
              <ChevronDown
                className={cn(
                  "h-3.5 w-3.5 transition-transform",
                  otherOpen && "rotate-180",
                )}
                aria-hidden="true"
              />
            </button>

            {otherOpen && (
              <div className="animate-menu absolute left-0 top-[calc(100%+10px)] w-[620px] overflow-hidden rounded-2xl border border-line bg-surface p-2 shadow-pop">
                <div className="grid grid-cols-2 gap-0.5">
                  {otherCategories.map((category) => (
                    <Link
                      key={category.slug}
                      href={`/tools/${category.slug}`}
                      className="group flex items-start gap-3 rounded-xl px-3 py-2.5 transition-colors hover:bg-surface-2"
                    >
                      <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-surface-2 text-secondary group-hover:bg-accent-soft group-hover:text-accent-strong">
                        <CategoryIcon name={category.icon} className="h-4 w-4" />
                      </span>
                      <span className="min-w-0">
                        <span className="block text-[13px] font-semibold text-foreground">
                          {category.name}
                        </span>
                        <span className="mt-0.5 block truncate text-[11.5px] text-muted">
                          {category.formats}
                        </span>
                      </span>
                    </Link>
                  ))}
                </div>
                <div className="mt-1 flex items-center justify-between border-t border-line px-3 py-2.5">
                  <span className="text-[11.5px] text-muted">
                    {categories.length} categories · one workspace
                  </span>
                  <Link
                    href="/tools"
                    className="text-[12px] font-semibold text-accent-strong hover:underline"
                  >
                    Browse all tools →
                  </Link>
                </div>
              </div>
            )}
          </div>

        </nav>

        <div className="ml-auto flex items-center gap-2">
          <ThemeToggle />

          <Link
            href="/dashboard"
            className={cn(
              buttonVariants({ variant: "primary", size: "sm" }),
              "hidden sm:inline-flex",
            )}
          >
            <LayoutDashboard className="h-3.5 w-3.5" aria-hidden="true" />
            Dashboard
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen((open) => !open)}
            aria-expanded={mobileOpen}
            aria-controls="mobile-navigation"
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-line bg-surface text-foreground lg:hidden"
          >
            {mobileOpen ? (
              <X className="h-5 w-5" />
            ) : (
              <Menu className="h-5 w-5" />
            )}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div
          id="mobile-navigation"
          className="animate-menu border-t border-line bg-background lg:hidden"
        >
          <div className="container-page max-h-[calc(100vh-72px)] overflow-y-auto py-4">
            <nav className="grid gap-0.5" aria-label="Mobile primary">
              {primaryNav.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "rounded-lg px-3 py-2.5 text-sm font-medium",
                    isActive(item.href)
                      ? "bg-surface-2 text-foreground"
                      : "text-muted",
                  )}
                >
                  {item.label}
                </Link>
              ))}
              <Link
                href="/dashboard"
                className="rounded-lg px-3 py-2.5 text-sm font-medium text-muted"
              >
                Dashboard
              </Link>
            </nav>

            <div className="mt-4 border-t border-line pt-4">
              <p className="px-3 text-[10.5px] font-semibold uppercase tracking-[0.14em] text-muted">
                More categories
              </p>
              <div className="mt-2 grid grid-cols-2 gap-1">
                {otherCategories.map((category) => (
                  <Link
                    key={category.slug}
                    href={`/tools/${category.slug}`}
                    className="flex items-center gap-2 rounded-lg px-3 py-2 text-[13px] text-foreground hover:bg-surface-2"
                  >
                    <CategoryIcon
                      name={category.icon}
                      className="h-4 w-4 text-secondary"
                    />
                    {category.shortName}
                  </Link>
                ))}
              </div>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2 border-t border-line pt-4">
              <Link
                href="/dashboard"
                className={buttonVariants({ variant: "outline", size: "md" })}
              >
                <LayoutDashboard className="h-4 w-4" />
                Dashboard
              </Link>
              <Link
                href="/settings"
                className={buttonVariants({ variant: "subtle", size: "md" })}
              >
                <Settings className="h-4 w-4" />
                Settings
              </Link>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
