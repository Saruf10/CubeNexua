# Security model

This document describes how CUBE Nexus handles untrusted files, jobs and
downloads, and what an operator must configure before exposing a deployment.

## Threat model

The service assumes that uploaded files are hostile. It does not assume that a
client tells the truth about a file's name, extension, MIME type or size, and it
does not trust client-provided ownership claims without verification.

Out of scope for the application layer: host compromise, kernel or hypervisor
escapes, physical access, and a malicious operator.

## Upload validation

1. **Per-file size** is enforced while reading the stream, not after buffering
   the whole body, so an oversized upload is rejected early. `MAX_UPLOAD_MB`
   controls the limit.
2. **Batch size** is limited by `MAX_FILES` and by the tool's own maximum.
3. **Content signatures** are checked:
   - PDF `%PDF-`
   - JPEG `FF D8 FF`
   - PNG, WebP, GIF, TIFF, HEIC/HEIF brands
   - ZIP containers are opened and classified as DOCX/XLSX/PPTX/ODT
   - OLE2 containers are accepted only for `xls`, `doc` and `ppt` tools
   - SVG and RTF are recognised from their textual headers
   - text formats must decode as text and contain no NUL bytes
4. A declared `.pdf` containing arbitrary bytes is rejected with
   `unsupported_type`/`wrong_file_type`.
5. **PDF checks**: encrypted or password-protected PDFs are rejected with
   `password_protected`; the page count is capped by `MAX_PDF_PAGES`.
6. **Archive checks**: Office and ODF containers are rejected when they exceed
   the entry limit, exceed the uncompressed-size ceiling, have an extreme
   compression ratio, or contain absolute or traversal paths.

## Storage

- Files are written under `STORAGE_DIR/<job-id>/<random-name>.<ext>`.
- `STORAGE_DIR` is not mounted into the frontend and must not be served by a web
  server.
- Original names are stored only as display metadata in the database and in the
  `Content-Disposition` header of a completed download.
- Output files are validated before the job is marked complete. A converter that
  produces an empty, corrupt or wrong-format file causes the job to fail rather
  than offering a broken download.

## Downloads

Download URLs are generated per request:

```
/api/download/<job-id>?token=<job-id>:<expiry-epoch>:<hmac>
```

The HMAC uses `DOWNLOAD_SECRET` over `<job-id>:<expiry-epoch>` and is compared
with `hmac.compare_digest`. A download is allowed when:

- the token is valid and unexpired, **or**
- the request carries the owning Supabase identity, **or**
- the request carries the owning anonymous client ID.

Expired jobs have their files removed and return `410`.

`DOWNLOAD_SECRET` must be a long random value. Rotating it invalidates all
outstanding download links; that is the intended effect.

## Ownership and privacy

- Authenticated jobs are scoped to the Supabase user ID (`sub` claim).
- Anonymous jobs are scoped to a random client ID generated in the browser and
  sent in `X-Client-ID`. It is not derived from hardware and is not used for
  advertising.
- Unknown jobs return `404` to prevent enumeration.
- Admin endpoints require `X-Admin-Key`, compared in constant time.

## Abuse controls

- `RATE_LIMIT_PER_MINUTE` limits uploads per client address. The limiter is
  in-process; with multiple API replicas each replica enforces its own window.
  Put a shared rate limiter at the edge if you need a global limit.
- `CONVERSION_TIMEOUT_SECONDS` bounds each engine call. LibreOffice additionally
  has its own subprocess timeout.
- Uploaded files are never executed.
- LibreOffice runs headless with an isolated user profile and no restore
  prompts.

## Secrets

Required:

- `DOWNLOAD_SECRET` — long random string.
- `ADMIN_API_KEY` — long random string.

Optional, server only:

- `SUPABASE_SERVICE_ROLE_KEY` — not used by the current storage backend; keep it
  server-side if you add Supabase Storage.
- `SUPABASE_JWT_SECRET` — legacy HS256 verification.

Never place service-role keys in `NEXT_PUBLIC_*` variables.

## Operational hardening

- Terminate TLS at a trusted reverse proxy and forward only to the API.
- Set `TRUST_PROXY=true` only when the proxy overwrites `X-Forwarded-For`.
- Restrict admin endpoints at the network layer as well as by key.
- Keep LibreOffice, Tesseract, PyMuPDF and Pillow updated; they parse untrusted
  documents.
- Run the worker as an unprivileged user with a read/write volume limited to
  `STORAGE_DIR`.
- Monitor disk space; expiry sweeps need free space to function.
- Back up the database if job metadata matters to you. File data is intentionally
  ephemeral.

## Reporting

Report a vulnerability to the operator of the deployment you use. The software
does not publish an institutional contact address on the operator's behalf.
