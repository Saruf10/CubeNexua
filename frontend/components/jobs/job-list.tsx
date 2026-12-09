"use client";

import { useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  CheckCircle2,
  Clock3,
  Download,
  FileText,
  Loader2,
  Trash2,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import {
  deleteJob,
  downloadJobFile,
  type Job,
  type JobStatus,
} from "@/lib/api";
import { getToolBySlug } from "@/lib/tools";
import { cn, formatBytes, formatRelative } from "@/lib/utils";

const statusTone: Record<
  JobStatus,
  "success" | "danger" | "warning" | "accent" | "outline"
> = {
  completed: "success",
  failed: "danger",
  expired: "warning",
  queued: "outline",
  processing: "accent",
};

export function JobList({
  jobs,
  onChanged,
  compact = false,
}: {
  jobs: Job[];
  onChanged?: () => void;
  compact?: boolean;
}) {
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleDownload(job: Job) {
    setDownloadingId(job.id);
    setError(null);
    try {
      await downloadJobFile(job);
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "The download could not be completed.",
      );
    } finally {
      setDownloadingId(null);
    }
  }

  async function handleDelete(job: Job) {
    setDeletingId(job.id);
    setError(null);
    try {
      await deleteJob(job.id);
      setConfirmId(null);
      onChanged?.();
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "The job could not be deleted.",
      );
    } finally {
      setDeletingId(null);
    }
  }

  if (!jobs.length) {
    return (
      <div className="rounded-2xl border border-dashed border-line-strong bg-surface p-10 text-center">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-surface-2 text-secondary">
          <FileText className="h-6 w-6" aria-hidden="true" />
        </span>
        <p className="mt-4 font-display text-lg font-semibold text-foreground">
          No conversions yet.
        </p>
        <p className="mx-auto mt-1.5 max-w-sm text-[12.5px] leading-relaxed text-muted">
          Your completed jobs, statuses and download links will appear here.
          Start with a live tool from the directory.
        </p>
        <Link
          href="/tools"
          className="mt-4 inline-flex text-[12.5px] font-semibold text-accent-strong hover:underline"
        >
          Browse live tools →
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {error && (
        <p
          role="alert"
          className="rounded-lg border border-danger/25 bg-danger-soft px-3 py-2 text-[12px] text-danger"
        >
          {error}
        </p>
      )}

      {jobs.map((job) => {
        const tool = getToolBySlug(job.tool);
        const isDownloading = downloadingId === job.id;
        const isDeleting = deletingId === job.id;
        return (
          <div
            key={job.id}
            className="rounded-xl border border-line bg-surface p-4 transition-colors hover:border-line-strong"
          >
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
              <span
                className={cn(
                  "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl",
                  job.status === "completed"
                    ? "bg-success-soft text-success"
                    : job.status === "failed"
                      ? "bg-danger-soft text-danger"
                      : "bg-surface-2 text-secondary",
                )}
              >
                {job.status === "completed" ? (
                  <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
                ) : job.status === "failed" ? (
                  <AlertTriangle className="h-5 w-5" aria-hidden="true" />
                ) : job.status === "processing" || job.status === "queued" ? (
                  <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
                ) : (
                  <Clock3 className="h-5 w-5" aria-hidden="true" />
                )}
              </span>

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-[13px] font-semibold text-foreground">
                    {tool?.name ?? job.tool}
                  </p>
                  <Badge tone={statusTone[job.status]}>{job.status}</Badge>
                  {job.status === "expired" && (
                    <span className="text-[10.5px] text-muted">
                      deleted after retention window
                    </span>
                  )}
                </div>
                <p className="mt-1 truncate text-[11.5px] text-muted">
                  {job.input_files.map((file) => file.name).join(", ") || "—"}
                  {job.output ? ` → ${job.output.filename}` : ""}
                </p>
                <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10.5px] text-muted">
                  <span>{formatRelative(job.created_at)}</span>
                  {job.output && <span>{formatBytes(job.output.size)}</span>}
                  <span className="font-mono">{job.id.slice(0, 8)}</span>
                  {job.status === "processing" && (
                    <span>{Math.round(job.progress)}%</span>
                  )}
                </div>
                {job.status === "processing" && (
                  <Progress value={job.progress} className="mt-2 h-1.5 max-w-sm" />
                )}
                {job.status === "failed" && job.error?.message && (
                  <p className="mt-1.5 line-clamp-2 text-[11px] text-danger">
                    {job.error.message}
                  </p>
                )}
              </div>

              <div className="flex shrink-0 items-center gap-1.5">
                {job.status === "completed" && job.output && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => void handleDownload(job)}
                    disabled={isDownloading}
                  >
                    {isDownloading ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Download className="h-3.5 w-3.5" />
                    )}
                    {compact ? "Get" : "Download"}
                  </Button>
                )}
                {confirmId === job.id ? (
                  <>
                    <Button
                      variant="danger"
                      size="sm"
                      onClick={() => void handleDelete(job)}
                      disabled={isDeleting}
                    >
                      {isDeleting ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Trash2 className="h-3.5 w-3.5" />
                      )}
                      Delete
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setConfirmId(null)}
                    >
                      Cancel
                    </Button>
                  </>
                ) : (
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label="Delete conversion"
                    onClick={() => setConfirmId(job.id)}
                  >
                    <Trash2 className="h-4 w-4 text-muted" />
                  </Button>
                )}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
