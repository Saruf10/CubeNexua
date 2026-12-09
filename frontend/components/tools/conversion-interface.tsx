"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Clock3,
  Copy,
  Download,
  FileText,
  Info,
  Loader2,
  Lock,
  RotateCcw,
  Settings2,
  ShieldCheck,
  UploadCloud,
  X,
} from "lucide-react";
import { FileDropzone, matchesAccept } from "@/components/tools/file-dropzone";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { HelpText, Input, Label, Select } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import {
  ApiError,
  createConversion,
  downloadJobFile,
  fetchJob,
  fetchTools,
  rememberJob,
  type Job,
  type ToolsResponse,
} from "@/lib/api";
import { takePendingFile } from "@/lib/handoff";
import type { Tool, ToolSetting } from "@/lib/tools";
import { cn, formatBytes, formatRelative } from "@/lib/utils";

type Phase =
  | "idle"
  | "uploading"
  | "queued"
  | "processing"
  | "completed"
  | "failed";

type SettingValue = string | number | boolean;
type SettingsState = Record<string, SettingValue>;

function initialSettings(tool: Tool): SettingsState {
  const state: SettingsState = {
    output: tool.outputs[0]?.value ?? tool.to,
  };
  for (const setting of tool.settings ?? []) {
    state[setting.key] = setting.default;
  }
  return state;
}

function acceptedLabel(accept: string): string {
  return accept
    .split(",")
    .filter((entry) => entry.startsWith("."))
    .map((entry) => entry.slice(1).toUpperCase())
    .join(" · ");
}

export function ConversionInterface({ tool }: { tool: Tool }) {
  const [files, setFiles] = useState<File[]>([]);
  const [settings, setSettings] = useState<SettingsState>(() =>
    initialSettings(tool),
  );
  const [phase, setPhase] = useState<Phase>("idle");
  const [uploadProgress, setUploadProgress] = useState(0);
  const [job, setJob] = useState<Job | null>(null);
  const [jobError, setJobError] = useState<string | null>(null);
  const [errorCode, setErrorCode] = useState<string | null>(null);
  const [clientError, setClientError] = useState<string | null>(null);
  const [downloadError, setDownloadError] = useState<string | null>(null);
  const [downloading, setDownloading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [serverTool, setServerTool] = useState<ToolsResponse["tools"][number] | null>(
    null,
  );
  const [limits, setLimits] = useState<ToolsResponse["limits"] | null>(null);

  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const mountedRef = useRef(true);
  const topRef = useRef<HTMLDivElement>(null);

  const maxFiles = limits?.max_files ?? 10;
  const maxUploadMb = limits?.max_upload_mb ?? 50;
  const serverUnavailable = serverTool ? !serverTool.available : false;
  const busy = phase === "uploading" || phase === "queued" || phase === "processing";
  const progress =
    phase === "uploading"
      ? Math.round(uploadProgress * 0.2)
      : phase === "queued"
        ? 25
        : phase === "processing"
          ? Math.min(92, 25 + Math.round((job?.progress ?? 0) * 0.67))
          : phase === "completed"
            ? 100
            : 0;

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  useEffect(() => {
    const pending = takePendingFile();
    if (!pending) return;
    if (matchesAccept(pending, tool.accept)) {
      setFiles([pending]);
      setClientError(null);
    } else {
      setClientError(
        `“${pending.name}” is not a ${acceptedLabel(tool.accept) || "supported"} file. Choose a supported file for ${tool.name}.`,
      );
    }
  }, [tool.accept, tool.name]);

  useEffect(() => {
    let active = true;
    fetchTools()
      .then((response) => {
        if (!active) return;
        setLimits(response.limits);
        setServerTool(
          response.tools.find((entry) => entry.slug === tool.slug) ?? null,
        );
      })
      .catch(() => {
        // The conversion request will surface a clearer network error.
      });
    return () => {
      active = false;
    };
  }, [tool.slug]);

  function addFiles(incoming: File[]) {
    setClientError(null);
    setDownloadError(null);
    if (!tool.multiple) {
      setFiles(incoming.slice(-1));
      return;
    }
    setFiles((previous) => {
      const merged = [...previous];
      for (const file of incoming) {
        if (
          !merged.some(
            (entry) => entry.name === file.name && entry.size === file.size,
          )
        ) {
          merged.push(file);
        }
      }
      return merged.slice(0, maxFiles);
    });
  }

  function removeFile(index: number) {
    setFiles((previous) => previous.filter((_, position) => position !== index));
  }

  function resetAll() {
    if (timerRef.current) clearTimeout(timerRef.current);
    setFiles([]);
    setSettings(initialSettings(tool));
    setPhase("idle");
    setUploadProgress(0);
    setJob(null);
    setJobError(null);
    setErrorCode(null);
    setClientError(null);
    setDownloadError(null);
    setDownloading(false);
    setCopied(false);
    window.setTimeout(() => {
      topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 50);
  }

  function startPolling(jobId: string) {
    if (timerRef.current) clearTimeout(timerRef.current);
    let failures = 0;

    const tick = async () => {
      if (!mountedRef.current) return;
      try {
        const next = await fetchJob(jobId);
        if (!mountedRef.current) return;
        failures = 0;
        setJob(next);
        rememberJob(jobId, next, next.download_token);

        if (next.status === "completed") {
          if (!next.output) {
            setJobError(
              "The job finished but no output file was produced. Please try again.",
            );
            setErrorCode("missing_output");
            setPhase("failed");
            return;
          }
          setPhase("completed");
          return;
        }

        if (next.status === "failed" || next.status === "expired") {
          setJobError(
            next.error?.message ||
              (next.status === "expired"
                ? "This job expired before it completed. Please try again."
                : "The conversion failed."),
          );
          setErrorCode(next.error?.code ?? next.status);
          setPhase("failed");
          return;
        }

        setPhase(next.status === "queued" ? "queued" : "processing");
        timerRef.current = setTimeout(tick, 1200);
      } catch (caught) {
        if (!mountedRef.current) return;
        failures += 1;
        if (caught instanceof ApiError && caught.status === 404) {
          setJobError("The job could not be found. It may have expired.");
          setErrorCode("not_found");
          setPhase("failed");
          return;
        }
        if (failures >= 4) {
          setJobError(
            caught instanceof Error
              ? caught.message
              : "Could not check the conversion status.",
          );
          setErrorCode("status_unavailable");
          setPhase("failed");
          return;
        }
        timerRef.current = setTimeout(tick, 2000);
      }
    };

    timerRef.current = setTimeout(tick, 500);
  }

  async function startConversion() {
    if (!files.length) {
      setClientError("Choose at least one file to convert.");
      return;
    }
    if (serverUnavailable) {
      setClientError(
        "This conversion engine is not available on the current worker. Try another tool or contact the administrator.",
      );
      return;
    }

    if (timerRef.current) clearTimeout(timerRef.current);
    setClientError(null);
    setDownloadError(null);
    setJobError(null);
    setErrorCode(null);
    setJob(null);
    setUploadProgress(0);
    setPhase("uploading");

    try {
      const created = await createConversion({
        tool: tool.slug,
        files,
        settings,
        onProgress: (percent) => {
          if (mountedRef.current) setUploadProgress(percent);
        },
      });
      if (!mountedRef.current) return;
      setJob(created);
      rememberJob(created.id, created, created.download_token);
      if (created.status === "completed") {
        setPhase("completed");
        return;
      }
      if (created.status === "failed") {
        setJobError(created.error?.message ?? "The conversion failed.");
        setErrorCode(created.error?.code ?? "conversion_failed");
        setPhase("failed");
        return;
      }
      setPhase(created.status === "queued" ? "queued" : "processing");
      startPolling(created.id);
    } catch (caught) {
      if (!mountedRef.current) return;
      setPhase("failed");
      setJobError(
        caught instanceof Error
          ? caught.message
          : "The upload could not be completed.",
      );
      setErrorCode(caught instanceof ApiError ? caught.code : "network_error");
    }
  }

  function updateSetting(setting: ToolSetting, value: SettingValue) {
    setSettings((previous) => ({ ...previous, [setting.key]: value }));
  }

  async function handleDownload() {
    if (!job?.output) return;
    setDownloading(true);
    setDownloadError(null);
    try {
      await downloadJobFile(job);
    } catch (caught) {
      setDownloadError(
        caught instanceof Error ? caught.message : "The download failed.",
      );
    } finally {
      if (mountedRef.current) setDownloading(false);
    }
  }

  async function copyJobId() {
    if (!job) return;
    try {
      await navigator.clipboard.writeText(job.id);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div ref={topRef} className="scroll-mt-24">
      <div className="grid gap-6 lg:grid-cols-[1.35fr_0.65fr]">
        <div className="rounded-2xl border border-line bg-surface p-5 shadow-card sm:p-6">
          {phase === "completed" && job?.output ? (
            <div className="animate-fade">
              <div className="flex items-start gap-4">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-success-soft text-success">
                  <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <Badge tone="success">Conversion complete</Badge>
                  <h2 className="mt-2 font-display text-xl font-semibold text-foreground">
                    Your {job.output.filename.split(".").pop()?.toUpperCase()} is ready.
                  </h2>
                  <p className="mt-1 text-[12.5px] text-muted">
                    The output was generated and validated by the worker.
                  </p>
                </div>
              </div>

              <div className="mt-5 flex flex-col gap-3 rounded-xl border border-line bg-surface-2/60 p-4 sm:flex-row sm:items-center">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-surface text-secondary">
                  <FileText className="h-5 w-5" aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[13px] font-semibold text-foreground">
                    {job.output.filename}
                  </p>
                  <p className="mt-0.5 text-[11.5px] text-muted">
                    {formatBytes(job.output.size)} · {job.output.mime}
                  </p>
                </div>
                <Button
                  onClick={() => void handleDownload()}
                  disabled={downloading}
                  className="shrink-0"
                >
                  {downloading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Download className="h-4 w-4" />
                  )}
                  {downloading ? "Downloading…" : "Download"}
                </Button>
              </div>

              {downloadError && (
                <p
                  role="alert"
                  className="mt-3 rounded-lg border border-danger/25 bg-danger-soft px-3 py-2 text-[12px] text-danger"
                >
                  {downloadError}
                </p>
              )}

              <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-[11.5px] text-muted">
                <span className="inline-flex items-center gap-1.5">
                  <Clock3 className="h-3.5 w-3.5" />
                  Link expires {formatRelative(job.expires_at)}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="h-3.5 w-3.5 text-success" />
                  Auto-deleted after expiry
                </span>
              </div>

              <div className="mt-6 flex flex-wrap gap-2.5 border-t border-line pt-5">
                <Button variant="primary" onClick={resetAll}>
                  <RotateCcw className="h-4 w-4" />
                  Convert another file
                </Button>
                <Link
                  href="/history"
                  className="inline-flex h-11 items-center justify-center rounded-xl border border-line-strong bg-surface px-5 text-sm font-medium text-foreground hover:border-accent/50 hover:bg-surface-2"
                >
                  View conversion history
                </Link>
              </div>
            </div>
          ) : phase === "failed" ? (
            <div className="animate-fade">
              <div className="flex items-start gap-4">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-danger-soft text-danger">
                  <AlertTriangle className="h-6 w-6" aria-hidden="true" />
                </span>
                <div>
                  <Badge tone="danger">Conversion failed</Badge>
                  <h2 className="mt-2 font-display text-xl font-semibold text-foreground">
                    We couldn’t finish this conversion.
                  </h2>
                  <p className="mt-1.5 max-w-xl text-[13px] leading-relaxed text-muted">
                    {jobError || "The worker reported an error."}
                  </p>
                  {errorCode && (
                    <p className="mt-2 font-mono text-[10.5px] uppercase tracking-wider text-muted">
                      Error code · {errorCode}
                    </p>
                  )}
                </div>
              </div>

              {job && (
                <div className="mt-5 flex flex-wrap items-center gap-3 rounded-xl border border-line bg-surface-2/60 px-4 py-3 text-[11.5px] text-muted">
                  <span className="font-mono">Job {job.id.slice(0, 8)}</span>
                  <button
                    type="button"
                    onClick={() => void copyJobId()}
                    className="inline-flex items-center gap-1 text-accent-strong hover:underline"
                  >
                    {copied ? (
                      <Check className="h-3 w-3" />
                    ) : (
                      <Copy className="h-3 w-3" />
                    )}
                    {copied ? "Copied" : "Copy ID"}
                  </button>
                </div>
              )}

              <div className="mt-6 flex flex-wrap gap-2.5 border-t border-line pt-5">
                <Button
                  onClick={() => void startConversion()}
                  disabled={!files.length}
                >
                  <RotateCcw className="h-4 w-4" />
                  Try again
                </Button>
                <Button variant="outline" onClick={resetAll}>
                  Choose another file
                </Button>
              </div>
            </div>
          ) : busy ? (
            <div className="animate-fade">
              <div className="flex items-start gap-4">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-accent-soft text-accent-strong">
                  <Loader2 className="h-6 w-6 animate-spin" aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  <Badge tone="accent">
                    {phase === "uploading"
                      ? "Uploading"
                      : phase === "queued"
                        ? "Queued"
                        : "Processing"}
                  </Badge>
                  <h2 className="mt-2 font-display text-xl font-semibold text-foreground">
                    {phase === "uploading"
                      ? "Sending your file securely."
                      : phase === "queued"
                        ? "Waiting for a conversion worker."
                        : "Your file is being converted."}
                  </h2>
                  <p className="mt-1 text-[12.5px] text-muted">
                    {phase === "uploading"
                      ? `Upload progress ${uploadProgress}%.`
                      : job?.message ||
                        "This usually takes a few seconds. Keep this page open."}
                  </p>
                </div>
                <span className="font-mono text-sm font-semibold text-foreground">
                  {progress}%
                </span>
              </div>

              <Progress value={progress} className="mt-5 h-2.5" />

              <div className="mt-6 grid grid-cols-2 gap-2 sm:grid-cols-4">
                {[
                  {
                    label: "Upload",
                    done: phase !== "uploading",
                    active: phase === "uploading",
                  },
                  {
                    label: "Queue",
                    done: phase === "processing",
                    active: phase === "queued",
                  },
                  {
                    label: "Convert",
                    done: false,
                    active: phase === "processing",
                  },
                  { label: "Validate", done: false, active: false },
                ].map((step) => (
                  <div
                    key={step.label}
                    className={cn(
                      "rounded-lg border px-3 py-2.5",
                      step.done
                        ? "border-success/25 bg-success-soft/50"
                        : step.active
                          ? "border-accent/30 bg-accent-soft/60"
                          : "border-line bg-surface-2/40",
                    )}
                  >
                    <div className="flex items-center gap-1.5">
                      {step.done ? (
                        <Check className="h-3.5 w-3.5 text-success" />
                      ) : step.active ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin text-accent-strong" />
                      ) : (
                        <span className="h-1.5 w-1.5 rounded-full bg-line-strong" />
                      )}
                      <span className="text-[11.5px] font-medium text-foreground">
                        {step.label}
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              {job && (
                <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-line pt-4 text-[11px] text-muted">
                  <span className="font-mono">Job {job.id.slice(0, 8)}</span>
                  <button
                    type="button"
                    onClick={() => void copyJobId()}
                    className="inline-flex items-center gap-1 hover:text-foreground"
                  >
                    {copied ? (
                      <Check className="h-3 w-3" />
                    ) : (
                      <Copy className="h-3 w-3" />
                    )}
                    {copied ? "Copied" : "Copy ID"}
                  </button>
                  <span className="inline-flex items-center gap-1.5">
                    <ShieldCheck className="h-3 w-3 text-success" />
                    Encrypted transfer where HTTPS is enabled
                  </span>
                </div>
              )}
            </div>
          ) : (
            <form
              onSubmit={(event) => {
                event.preventDefault();
                void startConversion();
              }}
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
                    Step 1 · Source
                  </p>
                  <h2 className="mt-1 font-display text-lg font-semibold text-foreground">
                    Upload {tool.multiple ? "files" : "a file"}
                  </h2>
                </div>
                <Badge tone="outline">{acceptedLabel(tool.accept) || "Supported formats"}</Badge>
              </div>

              <div className="mt-4">
                <FileDropzone
                  accept={tool.accept}
                  multiple={tool.multiple}
                  maxFiles={maxFiles}
                  maxSizeMb={maxUploadMb}
                  onFiles={addFiles}
                  onError={setClientError}
                  title={
                    files.length
                      ? tool.multiple
                        ? "Add more files"
                        : "Drop a file to replace"
                      : undefined
                  }
                  subtitle={
                    tool.multiple
                      ? `JPG, PNG, WebP and HEIC are accepted · up to ${maxFiles} files · max ${maxUploadMb} MB each`
                      : `One ${acceptedLabel(tool.accept) || "supported"} file · max ${maxUploadMb} MB`
                  }
                />
              </div>

              {files.length > 0 && (
                <div className="mt-3 space-y-2">
                  {files.map((file, index) => (
                    <div
                      key={`${file.name}-${file.size}-${index}`}
                      className="flex items-center gap-3 rounded-xl border border-line bg-surface-2/50 px-3.5 py-2.5"
                    >
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-surface text-secondary">
                        <FileText className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[12.5px] font-medium text-foreground">
                          {file.name}
                        </p>
                        <p className="text-[10.5px] text-muted">
                          {formatBytes(file.size)}
                          {file.type ? ` · ${file.type}` : ""}
                        </p>
                      </div>
                      {tool.multiple && (
                        <span className="hidden font-mono text-[10px] text-muted sm:block">
                          {String(index + 1).padStart(2, "0")}
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => removeFile(index)}
                        aria-label={`Remove ${file.name}`}
                        className="rounded-md p-1.5 text-muted transition-colors hover:bg-surface hover:text-danger"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {files.length > 0 && (
                <p className="mt-2 text-right text-[10.5px] text-muted">
                  {files.length} {files.length === 1 ? "file" : "files"} ·{" "}
                  {formatBytes(files.reduce((total, file) => total + file.size, 0))} total
                </p>
              )}

              <div className="mt-6 border-t border-line pt-5">
                <div className="flex items-center gap-2">
                  <Settings2 className="h-4 w-4 text-muted" aria-hidden="true" />
                  <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
                    Step 2 · Output &amp; settings
                  </p>
                </div>

                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <div>
                    <Label htmlFor="output-format">Output format</Label>
                    <Select
                      id="output-format"
                      value={String(settings.output ?? tool.to)}
                      onChange={(event) =>
                        setSettings((previous) => ({
                          ...previous,
                          output: event.target.value,
                        }))
                      }
                    >
                      {tool.outputs.map((output) => (
                        <option key={output.value} value={output.value}>
                          {output.label}
                        </option>
                      ))}
                    </Select>
                  </div>

                  {(tool.settings ?? []).map((setting) => {
                    const value = settings[setting.key] ?? setting.default;
                    const id = `setting-${setting.key}`;
                    if (setting.type === "select") {
                      return (
                        <div key={setting.key}>
                          <Label htmlFor={id}>{setting.label}</Label>
                          <Select
                            id={id}
                            value={String(value)}
                            onChange={(event) =>
                              updateSetting(setting, event.target.value)
                            }
                          >
                            {setting.options.map((option) => (
                              <option key={option.value} value={option.value}>
                                {option.label}
                              </option>
                            ))}
                          </Select>
                          {setting.help && <HelpText>{setting.help}</HelpText>}
                        </div>
                      );
                    }
                    if (setting.type === "range") {
                      return (
                        <div key={setting.key}>
                          <div className="mb-1.5 flex items-center justify-between">
                            <Label htmlFor={id} className="mb-0">
                              {setting.label}
                            </Label>
                            <span className="font-mono text-[11px] text-muted">
                              {String(value)}
                              {setting.suffix ?? ""}
                            </span>
                          </div>
                          <input
                            id={id}
                            type="range"
                            min={setting.min}
                            max={setting.max}
                            step={setting.step}
                            value={Number(value)}
                            onChange={(event) =>
                              updateSetting(setting, Number(event.target.value))
                            }
                            className="h-9 w-full cursor-pointer"
                            style={{ accentColor: "var(--accent)" }}
                          />
                          {setting.help && <HelpText>{setting.help}</HelpText>}
                        </div>
                      );
                    }
                    if (setting.type === "toggle") {
                      return (
                        <div
                          key={setting.key}
                          className="flex items-center justify-between gap-3 rounded-xl border border-line bg-surface-2/50 px-3.5 py-2.5"
                        >
                          <div>
                            <p className="text-[13px] font-medium text-foreground">
                              {setting.label}
                            </p>
                            {setting.help && (
                              <p className="mt-0.5 text-[10.5px] text-muted">
                                {setting.help}
                              </p>
                            )}
                          </div>
                          <button
                            type="button"
                            role="switch"
                            aria-checked={Boolean(value)}
                            aria-label={setting.label}
                            onClick={() => updateSetting(setting, !value)}
                            className={cn(
                              "relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors",
                              value ? "bg-accent-strong" : "bg-line-strong",
                            )}
                          >
                            <span
                              className={cn(
                                "inline-block h-4.5 w-4.5 transform rounded-full bg-white shadow transition-transform",
                                value ? "translate-x-[22px]" : "translate-x-[3px]",
                              )}
                              style={{ height: 18, width: 18 }}
                            />
                          </button>
                        </div>
                      );
                    }
                    return (
                      <div key={setting.key}>
                        <Label htmlFor={id}>{setting.label}</Label>
                        <Input
                          id={id}
                          value={String(value)}
                          placeholder={setting.placeholder}
                          onChange={(event) =>
                            updateSetting(setting, event.target.value)
                          }
                        />
                        {setting.help && <HelpText>{setting.help}</HelpText>}
                      </div>
                    );
                  })}

                  {(!tool.settings || tool.settings.length === 0) && (
                    <div className="flex items-start gap-2.5 rounded-xl border border-line bg-surface-2/40 px-3.5 py-3 sm:col-span-1">
                      <Info className="mt-0.5 h-4 w-4 shrink-0 text-muted" />
                      <p className="text-[11.5px] leading-relaxed text-muted">
                        This tool uses high-fidelity defaults. No additional
                        settings are required.
                      </p>
                    </div>
                  )}
                </div>

                {tool.note && (
                  <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-warning/20 bg-warning-soft/60 px-3.5 py-3">
                    <Info className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
                    <p className="text-[11.5px] leading-relaxed text-warning">
                      {tool.note}
                    </p>
                  </div>
                )}

                {serverUnavailable && (
                  <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-warning/25 bg-warning-soft/70 px-3.5 py-3">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
                    <p className="text-[11.5px] leading-relaxed text-warning">
                      The engine required by this tool is not installed on the
                      current worker. Start the backend with the dependency
                      listed in the documentation, or choose a different tool.
                    </p>
                  </div>
                )}
              </div>

              <div className="mt-6 border-t border-line pt-5">
                {clientError && (
                  <p
                    role="alert"
                    className="mb-3 rounded-lg border border-danger/25 bg-danger-soft px-3 py-2 text-[12px] text-danger"
                  >
                    {clientError}
                  </p>
                )}
                <Button
                  type="submit"
                  size="lg"
                  className="w-full"
                  disabled={!files.length || serverUnavailable}
                >
                  <UploadCloud className="h-4 w-4" aria-hidden="true" />
                  Convert {files.length > 1 ? `${files.length} files` : "file"} to{" "}
                  {tool.to.toUpperCase()}
                </Button>
                <p className="mt-2.5 flex items-center justify-center gap-1.5 text-[10.5px] text-muted">
                  <Lock className="h-3 w-3" />
                  Files are deleted automatically after processing.
                </p>
              </div>
            </form>
          )}
        </div>

        <aside className="space-y-4">
          <div className="rounded-2xl border border-line bg-surface p-5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
              Conversion brief
            </p>
            <h2 className="mt-2 font-display text-[17px] font-semibold text-foreground">
              {tool.name}
            </h2>
            <p className="mt-2 text-[12.5px] leading-relaxed text-muted">
              {tool.description}
            </p>

            <dl className="mt-4 space-y-2.5 border-t border-line pt-4 text-[11.5px]">
              <div className="flex items-start justify-between gap-3">
                <dt className="text-muted">Engine</dt>
                <dd className="text-right font-medium text-foreground">{tool.engine}</dd>
              </div>
              <div className="flex items-start justify-between gap-3">
                <dt className="text-muted">Input</dt>
                <dd className="text-right font-mono text-[10.5px] font-medium uppercase text-foreground">
                  {tool.from.join(" · ")}
                </dd>
              </div>
              <div className="flex items-start justify-between gap-3">
                <dt className="text-muted">Output</dt>
                <dd className="text-right font-mono text-[10.5px] font-medium uppercase text-accent-strong">
                  {tool.outputs.map((output) => output.value).join(" / ")}
                </dd>
              </div>
              <div className="flex items-start justify-between gap-3">
                <dt className="text-muted">Max size</dt>
                <dd className="text-right font-medium text-foreground">
                  {maxUploadMb} MB
                </dd>
              </div>
              {tool.multiple && (
                <div className="flex items-start justify-between gap-3">
                  <dt className="text-muted">Batch limit</dt>
                  <dd className="text-right font-medium text-foreground">
                    {maxFiles} files
                  </dd>
                </div>
              )}
            </dl>
          </div>

          <div className="rounded-2xl border border-line bg-surface p-5">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-success" />
              <p className="text-[12px] font-semibold text-foreground">
                Handling &amp; retention
              </p>
            </div>
            <ul className="mt-3 space-y-2.5 text-[11.5px] leading-relaxed text-muted">
              <li className="flex gap-2">
                <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-accent" />
                File signatures are checked before a job enters the queue.
              </li>
              <li className="flex gap-2">
                <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-accent" />
                Uploads are never executed and are stored under random names.
              </li>
              <li className="flex gap-2">
                <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-accent" />
                Downloads use signed links tied to this job and an expiry.
              </li>
              <li className="flex gap-2">
                <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-accent" />
                Files are deleted automatically — no permanent retention.
              </li>
            </ul>
            <Link
              href="/privacy"
              className="mt-3 inline-flex text-[11.5px] font-semibold text-accent-strong hover:underline"
            >
              Read the privacy policy
            </Link>
          </div>

          <div className="rounded-2xl border border-line bg-surface-2/50 p-5">
            <div className="flex items-center gap-2">
              <Settings2 className="h-4 w-4 text-muted" />
              <p className="text-[12px] font-semibold text-foreground">
                Need a different format?
              </p>
            </div>
            <p className="mt-2 text-[11.5px] leading-relaxed text-muted">
              Browse related tools below the workspace, or open the full
              directory to compare every live conversion.
            </p>
            <Link
              href="/tools"
              className="mt-3 inline-flex text-[11.5px] font-semibold text-accent-strong hover:underline"
            >
              Browse all tools →
            </Link>
          </div>
        </aside>
      </div>
    </div>
  );
}
