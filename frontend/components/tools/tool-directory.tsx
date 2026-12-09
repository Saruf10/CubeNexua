"use client";

import { useDeferredValue, useMemo, useState } from "react";
import Link from "next/link";
import { Filter, Search, X } from "lucide-react";
import { ToolCard } from "@/components/tools/tool-card";
import { Badge } from "@/components/ui/badge";
import { Input, Select } from "@/components/ui/input";
import { categories, tools, type CategorySlug } from "@/lib/tools";
import { cn } from "@/lib/utils";

type Availability = "all" | "available" | "planned";

export function ToolDirectory({ initialQuery = "" }: { initialQuery?: string }) {
  const [query, setQuery] = useState(initialQuery);
  const [category, setCategory] = useState<CategorySlug | "all">("all");
  const [availability, setAvailability] = useState<Availability>("all");
  const deferredQuery = useDeferredValue(query);

  const filtered = useMemo(() => {
    const normalized = deferredQuery.trim().toLowerCase();
    return tools.filter((tool) => {
      if (category !== "all" && tool.category !== category) return false;
      if (availability === "available" && !tool.available) return false;
      if (availability === "planned" && tool.available) return false;
      if (!normalized) return true;
      const haystack = [
        tool.name,
        tool.description,
        tool.from.join(" "),
        tool.to,
        tool.category,
        ...(tool.keywords ?? []),
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(normalized);
    });
  }, [deferredQuery, category, availability]);

  const liveCount = filtered.filter((tool) => tool.available).length;

  return (
    <div>
      <div className="rounded-2xl border border-line bg-surface p-4 shadow-card sm:p-5">
        <div className="flex flex-col gap-3 lg:flex-row">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
              aria-hidden="true"
            />
            <Input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search by tool, source format or target format…"
              className="pl-10"
              aria-label="Search tools"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-muted hover:bg-surface-2 hover:text-foreground"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2 sm:flex">
            <div className="flex items-center gap-2">
              <Filter className="hidden h-4 w-4 text-muted sm:block" aria-hidden="true" />
              <Select
                value={category}
                onChange={(event) =>
                  setCategory(event.target.value as CategorySlug | "all")
                }
                aria-label="Filter by category"
                className="min-w-[170px]"
              >
                <option value="all">All categories</option>
                {categories.map((entry) => (
                  <option key={entry.slug} value={entry.slug}>
                    {entry.name}
                  </option>
                ))}
              </Select>
            </div>
            <Select
              value={availability}
              onChange={(event) =>
                setAvailability(event.target.value as Availability)
              }
              aria-label="Filter by availability"
              className="min-w-[150px]"
            >
              <option value="all">All statuses</option>
              <option value="available">Available now</option>
              <option value="planned">Planned</option>
            </Select>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setCategory("all")}
            className={cn(
              "rounded-full border px-3 py-1.5 text-[11.5px] font-medium transition-colors",
              category === "all"
                ? "border-primary bg-primary text-primary-foreground"
                : "border-line bg-surface text-muted hover:border-line-strong hover:text-foreground",
            )}
          >
            All
          </button>
          {categories.map((entry) => (
            <button
              key={entry.slug}
              type="button"
              onClick={() => setCategory(entry.slug)}
              className={cn(
                "rounded-full border px-3 py-1.5 text-[11.5px] font-medium transition-colors",
                category === entry.slug
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-line bg-surface text-muted hover:border-line-strong hover:text-foreground",
              )}
            >
              {entry.shortName}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <p className="text-[12.5px] text-muted">
            <span className="font-semibold text-foreground">{filtered.length}</span>{" "}
            {filtered.length === 1 ? "tool" : "tools"}
            {liveCount > 0 && (
              <span className="text-muted"> · {liveCount} available now</span>
            )}
          </p>
        </div>
        {(query || category !== "all" || availability !== "all") && (
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setCategory("all");
              setAvailability("all");
            }}
            className="inline-flex items-center gap-1 text-[11.5px] font-medium text-accent-strong hover:underline"
          >
            <X className="h-3 w-3" />
            Clear filters
          </button>
        )}
      </div>

      {filtered.length > 0 ? (
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filtered.map((tool) => (
            <ToolCard key={tool.slug} tool={tool} />
          ))}
        </div>
      ) : (
        <div className="mt-6 rounded-2xl border border-dashed border-line-strong bg-surface p-12 text-center">
          <p className="font-display text-lg font-semibold text-foreground">
            No tools match those filters.
          </p>
          <p className="mt-2 text-sm text-muted">
            Try a broader search such as “PDF”, “image” or “excel”.
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setCategory("all");
              setAvailability("all");
            }}
            className="mt-4 text-[12.5px] font-semibold text-accent-strong hover:underline"
          >
            Reset the directory
          </button>
        </div>
      )}

      <div className="mt-10 flex flex-col items-start justify-between gap-3 rounded-2xl border border-line bg-surface p-5 sm:flex-row sm:items-center">
        <div>
          <p className="text-[13px] font-semibold text-foreground">
            Looking for a category instead?
          </p>
          <p className="mt-1 text-[12px] text-muted">
            Category pages group live and planned tools with format guidance.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/tools/pdf"
            className="rounded-full border border-line px-3 py-1.5 text-[11.5px] font-medium text-muted hover:border-accent/40 hover:text-accent-strong"
          >
            PDF
          </Link>
          <Link
            href="/tools/image"
            className="rounded-full border border-line px-3 py-1.5 text-[11.5px] font-medium text-muted hover:border-accent/40 hover:text-accent-strong"
          >
            Images
          </Link>
          <Link
            href="/tools/document"
            className="rounded-full border border-line px-3 py-1.5 text-[11.5px] font-medium text-muted hover:border-accent/40 hover:text-accent-strong"
          >
            Documents
          </Link>
          <Link
            href="/tools/spreadsheet"
            className="rounded-full border border-line px-3 py-1.5 text-[11.5px] font-medium text-muted hover:border-accent/40 hover:text-accent-strong"
          >
            Sheets
          </Link>
        </div>
      </div>
    </div>
  );
}
