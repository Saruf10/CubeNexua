"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Database,
  HardDrive,
  KeyRound,
  Loader2,
  LogOut,
  RefreshCw,
  Server,
  ShieldCheck,
  Timer,
  XCircle,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import {
  ApiError,
  fetchAdminJobs,
  fetchAdminStats,
  type AdminStats,
  type Job,
} from "@/lib/api";
import { getToolBySlug } from "@/lib/tools";
import { formatBytes, formatDate } from "@/lib/utils";

const STORAGE_KEY = "cube-nexus-admin-key";

export function AdminView() {
  const [key, setKey] = useState("");
  const [connected, setConnected] = useState(false);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [failedOnly, setFailedOnly] = useState(false);

  const load = useCallback(
    async (adminKey: string, isRefresh = false) => {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      setError(null);
      try {
        const [nextStats, nextJobs] = await Promise.all([
          fetchAdminStats(adminKey),
          fetchAdminJobs(adminKey, 100),
        ]);
        setStats(nextStats);
        setJobs(nextJobs);
        setConnected(true);
        window.sessionStorage.setItem(STORAGE_KEY, adminKey);
      } catch (caught) {
        setConnected(false);
        if (caught instanceof ApiError && caught.status === 401) {
          setError("That admin key was rejected. Check ADMIN_API_KEY on the backend.");
        } else {
          setError(
            caught instanceof Error
              ? caught.message
              : "The admin console could not reach the backend.",
          );
        }
        window.sessionStorage.removeItem(STORAGE_KEY);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [],
  );

  useEffect(() => {
    const stored = window.sessionStorage.getItem(STORAGE_KEY);
    if (stored) {
      setKey(stored);
      void load(stored);
    }
  }, [load]);

  useEffect(() => {
    if (!connected || !key) return;
    const interval = window.setInterval(() => {
      void load(key, true);
    }, 15_000);
    return () => window.clearInterval(interval);
  }, [connected, key, load]);

  function disconnect() {
    setConnected(false);
    setStats(null);
    setJobs([]);
    setKey("");
    setError(null);
    window.sessionStorage.removeItem(STORAGE_KEY);
  }

  const visibleJobs = failedOnly
    ? jobs.filter((job) => job.status === "failed")
    : jobs;

  if (!connected) {
    return (
      <section className="relative overflow-hidden">
        <div className="blueprint-grid pointer-events-none absolute inset-0 opacity-50" />
        <div className="container-page relative flex min-h-[calc(100vh-72px)] items-center justify-center py-12">
          <div className="w-full max-w-md rounded-3xl border border-line bg-surface p-6 shadow-card sm:p-8">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-surface-2 text-secondary">
              <KeyRound className="h-6 w-6" />
            </span>
            <h1 className="mt-5 font-display text-[26px] font-semibold tracking-[-0.03em] text-foreground">
              Admin console
            </h1>
            <p className="mt-2 text-[13px] leading-relaxed text-muted">
              This area is protected by a server-side admin key. It is not part of
              the public navigation.
            </p>

            <form
              className="mt-6 space-y-4"
              onSubmit={(event) => {
                event.preventDefault();
                if (key.trim()) void load(key.trim());
              }}
            >
              <div>
                <Label htmlFor="admin-key">Admin API key</Label>
                <Input
                  id="admin-key"
                  type="password"
                  value={key}
                  onChange={(event) => setKey(event.target.value)}
                  placeholder="Paste the ADMIN_API_KEY value"
                  autoComplete="off"
                  required
                />
                <p className="mt-1.5 text-[10.5px] leading-relaxed text-muted">
                  The key is held in session storage for this tab only. It is
                  sent in the <code>X-Admin-Key</code> header and is never placed
                  in the frontend build.
                </p>
              </div>

              {error && (
                <div className="rounded-xl border border-danger/25 bg-danger-soft px-3.5 py-2.5 text-[11.5px] text-danger">
                  {error}
                </div>
              )}

              <Button type="submit" size="lg" className="w-full" disabled={loading}>
                {loading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <ShieldCheck className="h-4 w-4" />
                )}
                Connect to admin API
              </Button>
            </form>

            <p className="mt-5 border-t border-line pt-4 text-[10.5px] leading-relaxed text-muted">
              For production, set <code>ADMIN_API_KEY</code> to a long random
              value on the backend. The console authenticates with that key; no
              user account is involved.
            </p>
          </div>
        </div>
      </section>
    );
  }

  return (
    <>
      <section className="border-b border-line bg-surface/45">
        <div className="container-page py-8 sm:py-10">
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
            <div>
              <div className="flex items-center gap-2">
                <Badge tone="accent">
                  <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                  Administrator
                </Badge>
                <Badge tone="outline">Auto-refresh 15s</Badge>
              </div>
              <h1 className="mt-3 font-display text-[30px] font-semibold leading-[1.08] tracking-[-0.035em] text-foreground sm:text-[36px]">
                Platform operations
              </h1>
              <p className="mt-2 text-[13px] text-muted">
                Conversion statistics, job monitoring, worker health and failure
                review.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                variant="outline"
                onClick={() => void load(key, true)}
                disabled={refreshing}
              >
                {refreshing ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <RefreshCw className="h-4 w-4" />
                )}
                Refresh
              </Button>
              <Button variant="ghost" onClick={disconnect}>
                <LogOut className="h-4 w-4" />
                Disconnect
              </Button>
            </div>
          </div>
        </div>
      </section>

      <section className="py-8 sm:py-10">
        <div className="container-page space-y-6">
          {error && (
            <div className="rounded-xl border border-danger/25 bg-danger-soft px-4 py-3 text-[12px] text-danger">
              {error}
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                label: "Total jobs",
                value: stats?.total_jobs ?? 0,
                icon: Database,
                detail: `${stats?.by_status.completed ?? 0} completed`,
              },
              {
                label: "Completed today",
                value: stats?.completed_today ?? 0,
                icon: CheckCircle2,
                detail: `${stats?.failed_today ?? 0} failed today`,
              },
              {
                label: "Storage in use",
                value: formatBytes(stats?.storage_bytes ?? 0),
                icon: HardDrive,
                detail: stats?.workers.disk_free_bytes
                  ? `${formatBytes(stats.workers.disk_free_bytes)} free`
                  : "disk free unavailable",
              },
              {
                label: "Avg processing",
                value:
                  stats?.average_processing_seconds == null
                    ? "—"
                    : `${stats.average_processing_seconds.toFixed(1)}s`,
                icon: Timer,
                detail: `${stats?.workers.active ?? 0} active jobs`,
              },
            ].map((stat) => (
              <div
                key={stat.label}
                className="rounded-2xl border border-line bg-surface p-4 shadow-card"
              >
                <div className="flex items-center justify-between">
                  <p className="text-[11px] font-medium text-muted">{stat.label}</p>
                  <stat.icon className="h-4 w-4 text-muted" />
                </div>
                <p className="mt-2 font-display text-2xl font-semibold text-foreground">
                  {stat.value}
                </p>
                <p className="mt-0.5 text-[10.5px] text-muted">{stat.detail}</p>
              </div>
            ))}
          </div>

          <div className="grid gap-4 lg:grid-cols-[0.62fr_0.38fr]">
            <div className="rounded-2xl border border-line bg-surface p-5">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-display text-lg font-semibold text-foreground">
                    Recent jobs
                  </h2>
                  <p className="mt-0.5 text-[11.5px] text-muted">
                    Latest 100 jobs across all users and anonymous clients.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setFailedOnly((value) => !value)}
                  className={`rounded-full border px-3 py-1.5 text-[11px] font-medium transition-colors ${
                    failedOnly
                      ? "border-danger/40 bg-danger-soft text-danger"
                      : "border-line text-muted hover:text-foreground"
                  }`}
                >
                  Failed only
                </button>
              </div>

              <div className="mt-4 overflow-x-auto">
                <table className="w-full min-w-[640px] border-collapse text-left">
                  <thead>
                    <tr className="border-b border-line text-[10px] uppercase tracking-wider text-muted">
                      <th className="pb-2 pr-3 font-semibold">Job</th>
                      <th className="pb-2 pr-3 font-semibold">Tool</th>
                      <th className="pb-2 pr-3 font-semibold">Status</th>
                      <th className="pb-2 pr-3 font-semibold">Created</th>
                      <th className="pb-2 text-right font-semibold">Output</th>
                    </tr>
                  </thead>
                  <tbody>
                    {visibleJobs.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="py-8 text-center text-[12px] text-muted">
                          No jobs match this view.
                        </td>
                      </tr>
                    ) : (
                      visibleJobs.map((job) => (
                        <tr key={job.id} className="border-b border-line/70 text-[11.5px]">
                          <td className="py-2.5 pr-3 font-mono text-[10.5px] text-muted">
                            {job.id.slice(0, 8)}
                          </td>
                          <td className="py-2.5 pr-3 font-medium text-foreground">
                            {getToolBySlug(job.tool)?.name ?? job.tool}
                          </td>
                          <td className="py-2.5 pr-3">
                            <span
                              className={
                                job.status === "completed"
                                  ? "text-success"
                                  : job.status === "failed"
                                    ? "text-danger"
                                    : job.status === "processing" || job.status === "queued"
                                      ? "text-accent-strong"
                                      : "text-muted"
                              }
                            >
                              {job.status}
                            </span>
                          </td>
                          <td className="py-2.5 pr-3 text-muted">
                            {formatDate(job.created_at)}
                          </td>
                          <td className="py-2.5 text-right text-muted">
                            {job.output ? formatBytes(job.output.size) : "—"}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              <div className="mt-4 flex flex-wrap gap-2 border-t border-line pt-4">
                {Object.entries(stats?.by_status ?? {}).map(([status, count]) => (
                  <Badge key={status} tone="outline">
                    {status}: {count}
                  </Badge>
                ))}
              </div>
            </div>

            <div className="space-y-4">
              <div className="rounded-2xl border border-line bg-surface p-5">
                <div className="flex items-center gap-2">
                  <Server className="h-4 w-4 text-muted" />
                  <h2 className="font-display text-[15px] font-semibold text-foreground">
                    Worker health
                  </h2>
                </div>
                <dl className="mt-4 space-y-3 text-[11.5px]">
                  <div className="flex items-center justify-between">
                    <dt className="text-muted">Queue mode</dt>
                    <dd className="font-mono text-foreground">
                      {stats?.workers.queue_mode ?? "—"}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between">
                    <dt className="text-muted">Active jobs</dt>
                    <dd className="font-medium text-foreground">
                      {stats?.workers.active ?? 0}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between">
                    <dt className="text-muted">LibreOffice</dt>
                    <dd>
                      {stats?.workers.libreoffice ? (
                        <span className="inline-flex items-center gap-1 text-success">
                          <CheckCircle2 className="h-3.5 w-3.5" /> ready
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-warning">
                          <AlertTriangle className="h-3.5 w-3.5" /> missing
                        </span>
                      )}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between">
                    <dt className="text-muted">Tesseract</dt>
                    <dd>
                      {stats?.workers.tesseract ? (
                        <span className="inline-flex items-center gap-1 text-success">
                          <CheckCircle2 className="h-3.5 w-3.5" /> ready
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-warning">
                          <AlertTriangle className="h-3.5 w-3.5" /> missing
                        </span>
                      )}
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="rounded-2xl border border-line bg-surface p-5">
                <div className="flex items-center gap-2">
                  <Activity className="h-4 w-4 text-muted" />
                  <h2 className="font-display text-[15px] font-semibold text-foreground">
                    Top tools
                  </h2>
                </div>
                <div className="mt-3 space-y-2">
                  {(stats?.top_tools ?? []).length === 0 ? (
                    <p className="text-[11.5px] text-muted">No job data yet.</p>
                  ) : (
                    stats?.top_tools.map((entry) => (
                      <div
                        key={entry.tool}
                        className="flex items-center justify-between text-[11.5px]"
                      >
                        <span className="text-foreground">
                          {getToolBySlug(entry.tool)?.name ?? entry.tool}
                        </span>
                        <span className="font-mono text-muted">{entry.count}</span>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div className="rounded-2xl border border-warning/20 bg-warning-soft/40 p-5">
                <div className="flex items-center gap-2">
                  <XCircle className="h-4 w-4 text-warning" />
                  <p className="text-[12px] font-semibold text-foreground">
                    Failure review
                  </p>
                </div>
                <p className="mt-2 text-[11.5px] leading-relaxed text-muted">
                  Failed jobs are retained as metadata without downloadable
                  outputs. Use the failed-only filter to review error patterns,
                  then inspect worker logs for engine-specific causes.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
