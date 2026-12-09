"use client";

import { useCallback, useDeferredValue, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Filter,
  Loader2,
  RefreshCw,
  Search,
  ShieldCheck,
  X,
} from "lucide-react";
import { JobList } from "@/components/jobs/job-list";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { fetchJobs, type Job, type JobStatus } from "@/lib/api";
import { getToolBySlug } from "@/lib/tools";
import { cn } from "@/lib/utils";

type FilterValue = "all" | JobStatus;

const filters: { value: FilterValue; label: string }[] = [
  { value: "all", label: "All" },
  { value: "completed", label: "Completed" },
  { value: "processing", label: "Processing" },
  { value: "failed", label: "Failed" },
  { value: "expired", label: "Expired" },
];

export function HistoryView() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<FilterValue>("all");
  const [query, setQuery] = useState("");
  const deferredQuery = useDeferredValue(query);

  const load = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError(null);
    try {
      setJobs(await fetchJobs(100));
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "Could not load conversion history.",
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const filtered = useMemo(() => {
    const normalized = deferredQuery.trim().toLowerCase();
    return jobs.filter((job) => {
      if (filter !== "all" && job.status !== filter) return false;
      if (!normalized) return true;
      const tool = getToolBySlug(job.tool);
      return [
        job.tool,
        tool?.name ?? "",
        job.id,
        ...job.input_files.map((file) => file.name),
        job.output?.filename ?? "",
      ]
        .join(" ")
        .toLowerCase()
        .includes(normalized);
    });
  }, [jobs, filter, deferredQuery]);

  const counts = useMemo(
    () => ({
      all: jobs.length,
      completed: jobs.filter((job) => job.status === "completed").length,
      processing: jobs.filter(
        (job) => job.status === "queued" || job.status === "processing",
      ).length,
      failed: jobs.filter((job) => job.status === "failed").length,
      expired: jobs.filter((job) => job.status === "expired").length,
    }),
    [jobs],
  );

  return (
    <>
      <section className="border-b border-line bg-surface/45">
        <div className="container-page py-9 sm:py-11">
          <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
            <div>
              <Badge tone="neutral">
                <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                Retention-aware
              </Badge>
              <h1 className="mt-3 font-display text-[32px] font-semibold leading-[1.08] tracking-[-0.035em] text-foreground sm:text-[38px]">
                Conversion history
              </h1>
              <p className="mt-2 max-w-2xl text-[13.5px] leading-relaxed text-muted">
                Every job created from this browser. Download links are signed
                and expire with the job; delete a job to remove its files
                immediately.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                variant="outline"
                onClick={() => void load(true)}
                disabled={refreshing}
              >
                {refreshing ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <RefreshCw className="h-4 w-4" />
                )}
                Refresh
              </Button>
              <Link href="/tools" className="inline-flex">
                <Button>
                  New conversion
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="py-8 sm:py-10">
        <div className="container-page">
          <div className="rounded-2xl border border-line bg-surface p-4 shadow-card">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
              <div className="relative flex-1">
                <Search
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
                  aria-hidden="true"
                />
                <Input
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search by file name, tool or job ID…"
                  className="pl-10"
                  aria-label="Search conversion history"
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
              <div className="flex flex-wrap gap-1.5">
                {filters.map((entry) => (
                  <button
                    key={entry.value}
                    type="button"
                    onClick={() => setFilter(entry.value)}
                    className={cn(
                      "rounded-full border px-3 py-1.5 text-[11.5px] font-medium transition-colors",
                      filter === entry.value
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-line bg-surface text-muted hover:border-line-strong hover:text-foreground",
                    )}
                  >
                    {entry.label}
                    <span className="ml-1.5 text-[10px] opacity-70">
                      {counts[entry.value as keyof typeof counts] ?? 0}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="mt-6 flex items-center justify-between">
            <p className="inline-flex items-center gap-1.5 text-[11.5px] text-muted">
              <Filter className="h-3.5 w-3.5" />
              Showing {filtered.length} of {jobs.length} jobs
            </p>
            <Link
              href="/privacy"
              className="text-[11.5px] font-medium text-accent-strong hover:underline"
            >
              Retention policy
            </Link>
          </div>

          <div className="mt-3">
            {loading ? (
              <div className="space-y-3">
                {Array.from({ length: 5 }).map((_, index) => (
                  <div
                    key={index}
                    className="h-24 animate-pulse rounded-xl border border-line bg-surface"
                  />
                ))}
              </div>
            ) : error ? (
              <div className="rounded-2xl border border-danger/25 bg-danger-soft/60 p-6">
                <p className="text-[13px] font-semibold text-danger">
                  History could not be loaded.
                </p>
                <p className="mt-1 text-[12px] text-danger/80">{error}</p>
                <button
                  type="button"
                  onClick={() => void load()}
                  className="mt-3 text-[12px] font-semibold text-danger hover:underline"
                >
                  Try again
                </button>
              </div>
            ) : (
              <JobList jobs={filtered} onChanged={() => void load(true)} />
            )}
          </div>
        </div>
      </section>
    </>
  );
}
