"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowRight,
  CheckCircle2,
  Clock3,
  Download,
  Loader2,
  RefreshCw,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { JobList } from "@/components/jobs/job-list";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { fetchJobs, type Job } from "@/lib/api";
import { popularTools } from "@/lib/tools";
import { formatBytes } from "@/lib/utils";

export function DashboardView() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    setError(null);
    try {
      const response = await fetchJobs(50);
      setJobs(response);
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "Could not load your conversion workspace.",
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const stats = useMemo(() => {
    const completed = jobs.filter((job) => job.status === "completed");
    const failed = jobs.filter((job) => job.status === "failed");
    const active = jobs.filter(
      (job) => job.status === "queued" || job.status === "processing",
    );
    const outputBytes = completed.reduce(
      (total, job) => total + (job.output?.size ?? 0),
      0,
    );
    const successRate =
      completed.length + failed.length > 0
        ? Math.round(
            (completed.length / (completed.length + failed.length)) * 100,
          )
        : null;
    return { completed, failed, active, outputBytes, successRate };
  }, [jobs]);

  return (
    <>
      <section className="border-b border-line bg-surface/45">
        <div className="container-page py-9 sm:py-11">
          <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
            <div>
              <div className="flex items-center gap-2">
                <Badge tone="accent">
                  <Activity className="h-3 w-3" aria-hidden="true" />
                  Workspace
                </Badge>
                <Badge tone="outline">Browser history</Badge>
              </div>
              <h1 className="mt-3 font-display text-[32px] font-semibold leading-[1.08] tracking-[-0.035em] text-foreground sm:text-[38px]">
                Conversion dashboard
              </h1>
              <p className="mt-2 max-w-xl text-[13.5px] leading-relaxed text-muted">
                History is scoped to this browser&rsquo;s client ID and can be
                lost if local storage is cleared. No account is required.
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
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                label: "Total jobs",
                value: jobs.length.toString(),
                icon: Clock3,
                detail: "last 50",
              },
              {
                label: "Completed",
                value: stats.completed.length.toString(),
                icon: CheckCircle2,
                detail: `${formatBytes(stats.outputBytes)} delivered`,
              },
              {
                label: "In progress",
                value: stats.active.length.toString(),
                icon: Activity,
                detail: "queued or processing",
              },
              {
                label: "Success rate",
                value:
                  stats.successRate === null ? "—" : `${stats.successRate}%`,
                icon: ShieldCheck,
                detail: `${stats.failed.length} failed`,
              },
            ].map((stat) => (
              <div
                key={stat.label}
                className="rounded-2xl border border-line bg-surface p-4 shadow-card"
              >
                <div className="flex items-center justify-between">
                  <p className="text-[11px] font-medium text-muted">{stat.label}</p>
                  <stat.icon className="h-4 w-4 text-muted" aria-hidden="true" />
                </div>
                <p className="mt-2 font-display text-2xl font-semibold tracking-[-0.02em] text-foreground">
                  {stat.value}
                </p>
                <p className="mt-0.5 text-[10.5px] text-muted">{stat.detail}</p>
              </div>
            ))}
          </div>

          <div className="mt-8 grid gap-6 lg:grid-cols-[1.45fr_0.55fr]">
            <div>
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-lg font-semibold text-foreground">
                    Recent conversions
                  </h2>
                  <p className="mt-0.5 text-[11.5px] text-muted">
                    Download links expire automatically. Delete a job to remove
                    its files immediately.
                  </p>
                </div>
                <Link
                  href="/history"
                  className="shrink-0 text-[11.5px] font-semibold text-accent-strong hover:underline"
                >
                  View all →
                </Link>
              </div>

              <div className="mt-4">
                {loading ? (
                  <div className="space-y-3">
                    {Array.from({ length: 3 }).map((_, index) => (
                      <div
                        key={index}
                        className="h-24 animate-pulse rounded-xl border border-line bg-surface"
                      />
                    ))}
                  </div>
                ) : error ? (
                  <div className="rounded-2xl border border-danger/25 bg-danger-soft/60 p-5">
                    <div className="flex items-start gap-3">
                      <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-danger" />
                      <div>
                        <p className="text-[12.5px] font-semibold text-danger">
                          The workspace could not be loaded.
                        </p>
                        <p className="mt-1 text-[11.5px] text-danger/80">
                          {error}
                        </p>
                        <button
                          type="button"
                          onClick={() => void load()}
                          className="mt-2 text-[11.5px] font-semibold text-danger hover:underline"
                        >
                          Try again
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <JobList
                    jobs={jobs.slice(0, 6)}
                    compact
                    onChanged={() => void load(true)}
                  />
                )}
              </div>
            </div>

            <aside className="space-y-4">
              <div className="rounded-2xl border border-line bg-surface p-5">
                <div className="flex items-center gap-2">
                  <Download className="h-4 w-4 text-muted" />
                  <p className="text-[12px] font-semibold text-foreground">
                    Quick conversions
                  </p>
                </div>
                <div className="mt-3 space-y-1.5">
                  {popularTools.slice(0, 5).map((tool) => (
                    <Link
                      key={tool.slug}
                      href={`/tools/${tool.category}/${tool.slug}`}
                      className="flex items-center justify-between rounded-lg px-2.5 py-2 text-[12px] text-foreground/80 transition-colors hover:bg-surface-2 hover:text-foreground"
                    >
                      {tool.name}
                      <ArrowRight className="h-3.5 w-3.5 text-muted" />
                    </Link>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl border border-line bg-surface p-5">
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
                  Retention
                </p>
                <p className="mt-2 text-[12px] leading-relaxed text-muted">
                  Uploads and outputs expire 60 minutes after job creation by
                  default. Deleting a job removes its files immediately. Expired
                  jobs remain in history without a download link.
                </p>
                <Link
                  href="/privacy"
                  className="mt-3 inline-flex text-[11.5px] font-semibold text-accent-strong hover:underline"
                >
                  Privacy details
                </Link>
              </div>
            </aside>
          </div>
        </div>
      </section>
    </>
  );
}
