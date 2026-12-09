import { getClientId } from "@/lib/client-id";

export const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000"
).replace(/\/$/, "");

export type JobStatus =
  | "queued"
  | "processing"
  | "completed"
  | "failed"
  | "expired";

export interface JobFile {
  name: string;
  size: number;
  type: string;
}

export interface JobOutput {
  filename: string;
  size: number;
  mime: string;
  download_url: string;
  expires_at?: string;
}

export interface Job {
  id: string;
  tool: string;
  status: JobStatus;
  progress: number;
  message: string;
  input_files: JobFile[];
  output: JobOutput | null;
  error: { code: string; message: string } | null;
  settings: Record<string, unknown>;
  created_at: string;
  updated_at: string;
  expires_at: string;
  download_token?: string;
  is_owner?: boolean;
}

export interface ToolInfo {
  slug: string;
  name: string;
  category: string;
  from: string[];
  to: string;
  outputs: { value: string; label: string }[];
  available: boolean;
  engine: string;
  max_upload_mb: number;
  max_files: number;
}

export interface ToolsResponse {
  tools: ToolInfo[];
  categories: { slug: string; name: string }[];
  limits: {
    max_upload_mb: number;
    max_files: number;
    file_ttl_seconds: number;
    conversion_timeout_seconds: number;
  };
  engines: Record<string, boolean>;
}

export interface AdminStats {
  total_jobs: number;
  by_status: Record<string, number>;
  completed_today: number;
  failed_today: number;
  storage_bytes: number;
  average_processing_seconds: number | null;
  top_tools: { tool: string; count: number }[];
  workers: {
    queue_mode: string;
    active: number;
    libreoffice: boolean;
    tesseract: boolean;
    disk_free_bytes: number | null;
  };
}

export class ApiError extends Error {
  status: number;
  code: string;

  constructor(message: string, status = 0, code = "request_failed") {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
  }
}

export function resolveApiUrl(path: string): string {
  if (/^https?:\/\//i.test(path)) return path;
  return `${API_URL}${path.startsWith("/") ? "" : "/"}${path}`;
}

async function authHeaders(): Promise<Record<string, string>> {
  return {
    "X-Client-ID": getClientId(),
  };
}

async function parseResponse<T>(response: Response): Promise<T> {
  const contentType = response.headers.get("content-type") ?? "";
  const payload = contentType.includes("application/json")
    ? await response.json().catch(() => null)
    : null;

  if (!response.ok) {
    const detail = payload?.detail ?? payload?.error ?? payload?.message;
    const message =
      typeof detail === "string"
        ? detail
        : detail?.message ||
          payload?.message ||
          `Request failed with status ${response.status}`;
    const code =
      typeof detail === "object" && detail?.code
        ? detail.code
        : payload?.code || "request_failed";
    throw new ApiError(message, response.status, code);
  }

  return payload as T;
}

export async function fetchTools(): Promise<ToolsResponse> {
  const response = await fetch(`${API_URL}/api/tools`, {
    cache: "no-store",
  });
  return parseResponse<ToolsResponse>(response);
}

export async function fetchJob(jobId: string): Promise<Job> {
  const response = await fetch(`${API_URL}/api/jobs/${jobId}`, {
    headers: await authHeaders(),
    cache: "no-store",
  });
  return parseResponse<Job>(response);
}

export async function fetchJobs(limit = 50): Promise<Job[]> {
  const response = await fetch(`${API_URL}/api/jobs?limit=${limit}`, {
    headers: await authHeaders(),
    cache: "no-store",
  });
  const payload = await parseResponse<{ jobs: Job[] }>(response);
  return payload.jobs;
}

export interface UploadOptions {
  tool: string;
  files: File[];
  settings: Record<string, unknown>;
  onProgress?: (percent: number) => void;
  signal?: AbortSignal;
}

export async function createConversion({
  tool,
  files,
  settings,
  onProgress,
  signal,
}: UploadOptions): Promise<Job> {
  const form = new FormData();
  form.append("tool", tool);
  form.append("settings", JSON.stringify(settings));
  for (const file of files) {
    form.append("files", file, file.name);
  }

  const headers = await authHeaders();

  return new Promise<Job>((resolve, reject) => {
    const request = new XMLHttpRequest();
    request.open("POST", `${API_URL}/api/convert`);
    request.responseType = "json";
    request.timeout = 10 * 60 * 1000;

    for (const [key, value] of Object.entries(headers)) {
      request.setRequestHeader(key, value);
    }

    request.upload.onprogress = (event) => {
      if (event.lengthComputable && onProgress) {
        onProgress(Math.round((event.loaded / event.total) * 100));
      }
    };

    request.onerror = () =>
      reject(
        new ApiError(
          "Could not reach the conversion service. Check that the backend is running.",
          0,
          "network_error",
        ),
      );
    request.ontimeout = () =>
      reject(
        new ApiError(
          "The upload timed out. Try a smaller file or a stable connection.",
          0,
          "timeout",
        ),
      );
    request.onabort = () =>
      reject(new ApiError("Upload cancelled.", 0, "aborted"));

    request.onload = () => {
      const payload = request.response;
      if (request.status >= 200 && request.status < 300 && payload) {
        resolve(payload as Job);
        return;
      }
      const detail = payload?.detail;
      const message =
        typeof detail === "string"
          ? detail
          : detail?.message ||
            payload?.message ||
            `Upload failed with status ${request.status}`;
      const code =
        typeof detail === "object" && detail?.code
          ? detail.code
          : payload?.code || "upload_failed";
      reject(new ApiError(message, request.status, code));
    };

    if (signal) {
      signal.addEventListener("abort", () => request.abort(), { once: true });
    }

    request.send(form);
  });
}

export async function deleteJob(jobId: string): Promise<void> {
  const token = getDownloadToken(jobId);
  const query = token ? `?token=${encodeURIComponent(token)}` : "";
  const response = await fetch(`${API_URL}/api/jobs/${jobId}${query}`, {
    method: "DELETE",
    headers: await authHeaders(),
  });
  if (!response.ok && response.status !== 404) {
    await parseResponse(response);
  }
  rememberJob(jobId, null);
}

export async function downloadJobFile(job: Job): Promise<void> {
  if (!job.output) return;
  const response = await fetch(resolveApiUrl(job.output.download_url), {
    headers: await authHeaders(),
  });
  if (!response.ok) {
    const error = await parseResponse<{ detail?: string }>(response).catch(
      () => null,
    );
    throw new ApiError(
      error?.detail || "The download link has expired or is invalid.",
      response.status,
      "download_failed",
    );
  }
  const blob = await response.blob();
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = job.output.filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

const RECENT_KEY = "cube-nexus-recent-jobs";
const TOKEN_KEY = "cube-nexus-job-tokens";

interface RecentJob {
  id: string;
  tool: string;
  created_at: string;
  status: JobStatus;
}

function readJson<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    return JSON.parse(window.localStorage.getItem(key) || "") as T;
  } catch {
    return fallback;
  }
}

export function rememberJob(
  jobId: string,
  job: Job | null,
  downloadToken?: string,
): void {
  if (typeof window === "undefined") return;
  const recent = readJson<RecentJob[]>(RECENT_KEY, []).filter(
    (entry) => entry.id !== jobId,
  );
  if (job) {
    recent.unshift({
      id: job.id,
      tool: job.tool,
      created_at: job.created_at,
      status: job.status,
    });
  }
  window.localStorage.setItem(
    RECENT_KEY,
    JSON.stringify(recent.slice(0, 50)),
  );

  if (downloadToken) {
    const tokens = readJson<Record<string, string>>(TOKEN_KEY, {});
    tokens[jobId] = downloadToken;
    window.localStorage.setItem(TOKEN_KEY, JSON.stringify(tokens));
  }
}

export function getRecentJobs(): RecentJob[] {
  return readJson<RecentJob[]>(RECENT_KEY, []);
}

export function getDownloadToken(jobId: string): string | null {
  const tokens = readJson<Record<string, string>>(TOKEN_KEY, {});
  return tokens[jobId] ?? null;
}

export async function fetchAdminStats(key: string): Promise<AdminStats> {
  const response = await fetch(`${API_URL}/api/admin/stats`, {
    headers: { "X-Admin-Key": key },
    cache: "no-store",
  });
  return parseResponse<AdminStats>(response);
}

export async function fetchAdminJobs(
  key: string,
  limit = 100,
): Promise<Job[]> {
  const response = await fetch(`${API_URL}/api/admin/jobs?limit=${limit}`, {
    headers: { "X-Admin-Key": key },
    cache: "no-store",
  });
  const payload = await parseResponse<{ jobs: Job[] }>(response);
  return payload.jobs;
}
