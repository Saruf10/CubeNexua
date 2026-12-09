"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  Search,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { FileDropzone } from "@/components/tools/file-dropzone";
import { Badge, StatusDot } from "@/components/ui/badge";
import { setPendingFile, routeForFile } from "@/lib/handoff";
import {
  availableCount,
  availableTools,
  searchTools,
  tools,
} from "@/lib/tools";
import { cn } from "@/lib/utils";

const quickLinks = [
  { label: "PDF to Word", href: "/tools/pdf/pdf-to-word" },
  { label: "Image to PDF", href: "/tools/image/image-to-pdf" },
  { label: "Word to PDF", href: "/tools/pdf/word-to-pdf" },
  { label: "Excel to PDF", href: "/tools/pdf/excel-to-pdf" },
];

export function Hero() {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const searchRef = useRef<HTMLDivElement>(null);

  const results = useMemo(() => {
    const found = searchTools(query).filter((tool) => tool.available);
    return found.slice(0, 6);
  }, [query]);

  function handleFile(file: File) {
    setError(null);
    const route = routeForFile(file);
    if (!route) {
      setPendingFile(file);
      router.push("/tools");
      return;
    }
    setPendingFile(file);
    router.push(route.href);
  }

  function submitSearch() {
    if (!query.trim()) return;
    const first = results[0];
    if (first) {
      router.push(`/tools/${first.category}/${first.slug}`);
      return;
    }
    router.push(`/tools?q=${encodeURIComponent(query.trim())}`);
  }

  return (
    <section className="relative overflow-hidden border-b border-line">
      <div
        className="blueprint-grid pointer-events-none absolute inset-0 opacity-80"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -right-24 top-10 hidden h-[420px] w-[420px] opacity-[0.045] lg:block dark:opacity-[0.06]"
        aria-hidden="true"
      >
        <svg viewBox="0 0 40 40" fill="none" className="h-full w-full">
          <path
            d="M20 3.6 35 11.4 20 19.2 5 11.4 20 3.6Z"
            stroke="currentColor"
            strokeWidth=".8"
          />
          <path
            d="M5 11.4v16.4L20 36.4V19.2L5 11.4Z"
            stroke="currentColor"
            strokeWidth=".8"
          />
          <path
            d="M35 11.4v16.4L20 36.4V19.2l15-7.8Z"
            stroke="currentColor"
            strokeWidth=".8"
          />
        </svg>
      </div>

      <div className="container-page relative grid items-center gap-12 py-14 lg:grid-cols-[1.02fr_0.98fr] lg:gap-16 lg:py-20">
        <div className="animate-rise">
          <div className="inline-flex items-center gap-2 rounded-full border border-line bg-surface/80 px-3 py-1.5 text-[11.5px] font-medium text-muted backdrop-blur">
            <StatusDot tone="success" />
            CUBE Nexus · universal file workspace
          </div>

          <h1 className="mt-6 max-w-2xl font-display text-[40px] font-semibold leading-[1.04] tracking-[-0.035em] text-foreground sm:text-[52px] lg:text-[58px]">
            Every File.
            <br />
            Every Format.
            <br />
            <span className="text-secondary dark:text-accent">
              One Intelligent Platform.
            </span>
          </h1>

          <p className="mt-6 max-w-xl text-[15px] leading-relaxed text-muted sm:text-base">
            Convert, compress, process and manage your digital files seamlessly
            with CUBE Nexus. A unified platform designed to simplify everyday
            document and file workflows.
          </p>

          <div className="mt-7 max-w-xl" ref={searchRef}>
            <label htmlFor="hero-tool-search" className="sr-only">
              Search conversion tools
            </label>
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
                aria-hidden="true"
              />
              <input
                id="hero-tool-search"
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value);
                  setSearchOpen(true);
                }}
                onFocus={() => setSearchOpen(true)}
                onBlur={() =>
                  window.setTimeout(() => setSearchOpen(false), 120)
                }
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault();
                    submitSearch();
                  }
                  if (event.key === "Escape") setSearchOpen(false);
                }}
                placeholder="Search a conversion — PDF to Word, HEIC to JPG…"
                className="h-13 w-full rounded-2xl border border-line-strong bg-surface pl-11 pr-24 text-sm text-foreground shadow-card outline-none transition-colors placeholder:text-muted/75 focus:border-accent focus:ring-2 focus:ring-accent/20"
                style={{ height: 52 }}
                autoComplete="off"
                aria-expanded={searchOpen && query.length > 0}
                aria-controls="hero-search-results"
              />
              <kbd className="pointer-events-none absolute right-3 top-1/2 hidden -translate-y-1/2 rounded-md border border-line bg-surface-2 px-2 py-1 font-mono text-[10px] text-muted sm:block">
                Enter
              </kbd>
              {searchOpen && query.trim().length > 0 && (
                <div
                  id="hero-search-results"
                  className="animate-menu absolute left-0 right-0 top-[calc(100%+8px)] z-30 overflow-hidden rounded-xl border border-line bg-surface p-1.5 shadow-pop"
                >
                  {results.length > 0 ? (
                    results.map((tool) => (
                      <Link
                        key={tool.slug}
                        href={`/tools/${tool.category}/${tool.slug}`}
                        className="flex items-center justify-between gap-3 rounded-lg px-3 py-2.5 hover:bg-surface-2"
                      >
                        <span className="min-w-0">
                          <span className="block truncate text-[13px] font-medium text-foreground">
                            {tool.name}
                          </span>
                          <span className="mt-0.5 block truncate text-[11px] text-muted">
                            {tool.description}
                          </span>
                        </span>
                        <ArrowUpRight className="h-3.5 w-3.5 shrink-0 text-muted" />
                      </Link>
                    ))
                  ) : (
                    <div className="px-3 py-4 text-center text-[12px] text-muted">
                      No live tool matches “{query}”.{" "}
                      <Link href="/tools" className="text-accent-strong hover:underline">
                        Browse all tools
                      </Link>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2">
            <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">
              Popular
            </span>
            {quickLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="group inline-flex items-center gap-1 text-[12.5px] font-medium text-foreground/80 transition-colors hover:text-accent-strong"
              >
                {link.label}
                <ArrowRight className="h-3 w-3 text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-accent-strong" />
              </Link>
            ))}
          </div>

          <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2 text-[11.5px] text-muted">
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5 text-success" />
              No account needed to convert
            </span>
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-success" />
              Files auto-delete in 60 minutes
            </span>
          </div>
        </div>

        <div className="animate-rise [animation-delay:80ms]">
          <div className="relative mx-auto max-w-[540px]">
            <div
              className="absolute -inset-2 rounded-[30px] border border-line/70 bg-surface/30"
              aria-hidden="true"
            />
            <div className="relative rounded-3xl border border-line bg-surface p-4 shadow-pop sm:p-5">
              <div className="mb-4 flex items-center justify-between gap-3">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
                    New conversion
                  </p>
                  <p className="mt-1 font-display text-[15px] font-semibold text-foreground">
                    Drop a file. We&apos;ll pick the right tool.
                  </p>
                </div>
                <Badge tone="accent">
                  <Sparkles className="h-3 w-3" aria-hidden="true" />
                  Smart route
                </Badge>
              </div>

              <FileDropzone
                variant="hero"
                onFiles={(files) => files[0] && handleFile(files[0])}
                onError={setError}
                maxSizeMb={50}
                title="Drop your file to begin"
                subtitle="or browse from your device · max 50 MB"
              />

              {error && (
                <p
                  role="alert"
                  className="mt-3 rounded-lg border border-danger/25 bg-danger-soft px-3 py-2 text-[12px] text-danger"
                >
                  {error}
                </p>
              )}

              <div className="mt-4 grid grid-cols-2 gap-2">
                {quickLinks.slice(0, 2).map((link) => (
                  <Link
                    key={link.href}
                    href={link.href}
                    className={cn(
                      "flex items-center justify-between rounded-xl border border-line bg-surface-2/60 px-3.5 py-2.5 text-[12.5px] font-medium text-foreground transition-colors hover:border-accent/40 hover:bg-accent-soft/50",
                    )}
                  >
                    {link.label}
                    <ArrowUpRight className="h-3.5 w-3.5 text-muted" />
                  </Link>
                ))}
              </div>

              <div className="mt-4 flex items-center justify-between gap-3 border-t border-line pt-3.5 text-[11px] text-muted">
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="h-3.5 w-3.5 text-success" />
                  Private temporary storage
                </span>
                <span>{availableCount} live conversions</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="relative border-t border-line/70 bg-surface/45 backdrop-blur-sm">
        <div className="container-page grid grid-cols-2 divide-x divide-line/70 md:grid-cols-4">
          {[
            { value: `${availableCount}`, label: "tested conversions" },
            { value: "12", label: "tool categories" },
            { value: "60 min", label: "automatic deletion" },
            { value: `${tools.length}`, label: "tools mapped" },
          ].map((stat, index) => (
            <div
              key={stat.label}
              className={cn(
                "py-5 md:py-6",
                index === 0 ? "pr-4" : "px-4 md:px-6",
                index === 1 && "md:border-l-0",
              )}
            >
              <p className="font-display text-xl font-semibold tracking-[-0.02em] text-foreground md:text-2xl">
                {stat.value}
              </p>
              <p className="mt-0.5 text-[11.5px] text-muted">{stat.label}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
