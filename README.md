# CUBE Nexus

**One Platform. Every Format. Seamless Transformation.**

CUBE Nexus is a universal file conversion and document-processing platform
developed for the Centre for Urbanization, Buildings & Environment (CUBE),
IIT Madras. It pairs a Next.js interface with a real FastAPI conversion service:
uploads are validated, queued durably, converted by genuine processing engines,
checked for output validity, and delivered through expiring signed links.

This repository is a working implementation, not a mock. Every tool marked
available in the catalogue has a corresponding handler in the backend and is
covered by an automated test that opens the generated file.

---

## Contents

- [What is implemented](#what-is-implemented)
- [Architecture](#architecture)
- [Requirements](#requirements)
- [Quick start](#quick-start)
- [Configuration](#configuration)
- [API reference](#api-reference)
- [Security model](#security-model)
- [Retention and deletion](#retention-and-deletion)
- [Limitations](#limitations)
- [Tests](#tests)
- [Production notes](#production-notes)
- [Repository layout](#repository-layout)

---

## What is implemented

### Frontend

- Next.js 16 App Router, React 19, TypeScript, Tailwind CSS 4, Lucide icons and
  Framer Motion.
- 21 page types: homepage, All Tools, 12 category pages, 43 tool pages, About,
  login, signup, forgot password, reset password, dashboard, history, settings,
  privacy, terms and an admin console.
- A reusable conversion workspace with drag-and-drop, multi-file batches, output
  format selection, tool-specific settings, upload progress, live job polling,
  success and failure states, download, retry, reset and related tools.
- Light and dark themes, responsive layouts, keyboard-accessible controls and a
  skip link.
- Optional Supabase authentication with anonymous conversions remaining fully
  functional when authentication is not configured.

### Backend

- FastAPI service with durable, database-backed job records and a worker loop.
- Signature-based upload validation (magic numbers, not file extensions).
- ZIP/Office archive-bomb and path-traversal protection.
- PDF page limits and password-protected PDF detection.
- HMAC-signed, expiring download links and immediate deletion.
- Per-IP rate limiting, conversion timeouts and automatic cleanup.
- Admin API for job monitoring, storage statistics and engine health.
- Optional Postgres: the queue claim uses `FOR UPDATE SKIP LOCKED` there, and
  SQLite is used for local development.

### Conversion engines

| Engine | Used for |
| --- | --- |
| PyMuPDF | PDF rendering, text extraction, searchable-PDF OCR overlay |
| pdfplumber | PDF table detection |
| python-docx / python-pptx | Editable DOCX and PPTX reconstruction |
| Pillow / pillow-heif | Image conversion, PDF assembly, HEIC support |
| svglib + ReportLab + PyMuPDF | SVG rasterisation (vector-accurate via PDF) |
| LibreOffice headless | High-fidelity Office → PDF/PPTX and slide rendering |
| ReportLab | Deterministic PDF fallbacks and typesetting |
| Tesseract | OCR |
| openpyxl / xlrd / pandas | Workbook conversion and table export |
| Mammoth | DOCX → semantic HTML |
| BeautifulSoup | HTML → DOCX |
| odfpy / striprtf | ODT and RTF fallbacks |

### The 43 available conversions

**PDF (12):** PDF → Word, Word → PDF, PDF → JPG, JPG → PDF, PDF → PNG,
PNG → PDF, PDF → Excel, Excel → PDF, PDF → PowerPoint, PowerPoint → PDF,
PDF → TXT, PDF OCR.

**Images (11):** JPG → PNG, PNG → JPG, JPG → WebP, PNG → WebP, WebP → JPG,
WebP → PNG, HEIC → JPG, HEIC → PNG, SVG → PNG, PNG → SVG, Image → PDF.

**Documents (8):** DOCX → PDF, PDF → DOCX, DOCX → TXT, TXT → PDF,
DOCX → HTML, HTML → DOCX, ODT → DOCX, RTF → PDF.

**Spreadsheets (7):** XLSX → PDF, PDF → XLSX, XLSX → CSV, CSV → XLSX,
XLS → XLSX, CSV → PDF, XLSX → HTML.

**Presentations (5):** PPTX → PDF, PDF → PPTX, PPTX → JPG, PPTX → PNG,
PPT → PPTX.

Tools in video, audio, ebook, web, design, CAD and archive categories are listed
as **Planned** and their pages do not accept uploads. They become available only
after a handler and a passing test exist.

> PNG → SVG embeds the raster image in an SVG container. It does not
> vector-trace artwork. PDF → Office reconstructs editable content and may
> simplify complex layouts. These limits are stated in the UI and in
> [Limitations](#limitations).

---

## Architecture

```
┌──────────────────────┐      HTTPS/JSON       ┌──────────────────────────┐
│  Next.js frontend    │ ────────────────────► │  FastAPI service         │
│  (app router)        │ ◄──────────────────── │  validation · jobs · auth│
│  upload · poll · UI  │   signed download     │  rate limits · cleanup   │
└──────────────────────┘                       └───────────┬──────────────┘
                                                          │ durable queue
                                                          ▼
                                               ┌──────────────────────────┐
                                               │  Worker loop             │
                                               │  LibreOffice · PyMuPDF    │
                                               │  Pillow · Tesseract …    │
                                               └───────────┬──────────────┘
                                                          │
                                        ┌─────────────────┴───────────────┐
                                        │ Private temporary storage       │
                                        │ (random names, auto-delete)     │
                                        └─────────────────────────────────┘
```

Job states: `queued → processing → completed | failed`, then `expired` after the
retention window. Jobs are persisted in SQLite (development) or Postgres
(production), so a restart does not lose queued work.

In `QUEUE_MODE=embedded` the API starts worker threads in-process. In
production, run `python -m app.worker` as a separate service and set
`QUEUE_MODE=external`.

---

## Requirements

- **Node.js** 20+ and npm.
- **Python** 3.10–3.12.
- **LibreOffice** for high-fidelity Office conversions and slide rendering.
  Without it, Word/Excel/RTF/ODT → PDF fall back to documented text
  reconstruction, and PPTX → JPG/PNG and PPT → PPTX are reported as
  unavailable.
- **Tesseract OCR** for PDF OCR. Install additional language packs if you select
  a non-English OCR language.

The backend auto-detects LibreOffice and Tesseract from common Windows, macOS
and Linux locations. Set `LIBREOFFICE_PATH` or `TESSERACT_PATH` to override.

---

## Quick start

### 1. Backend

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1          # Windows PowerShell
# source .venv/bin/activate            # macOS / Linux
pip install -r requirements-dev.txt
Copy-Item .env.example .env
```

Edit `.env` and set `DOWNLOAD_SECRET` and `ADMIN_API_KEY`. Generate values with:

```powershell
python -c "import secrets; print(secrets.token_urlsafe(48))"
```

Then start the API:

```powershell
python -m uvicorn app.main:app --reload --port 8000
```

### 2. Frontend

```powershell
cd frontend
npm install
Copy-Item .env.example .env.local
npm run dev
```

Open <http://localhost:3000>. The frontend defaults to
`NEXT_PUBLIC_API_URL=http://localhost:8000`.

### 3. Verify

```powershell
curl http://localhost:8000/api/health
curl http://localhost:8000/api/tools
```

The health response reports which engines are installed.

---

## Configuration

Backend variables (see `backend/.env.example`):

| Variable | Default | Purpose |
| --- | --- | --- |
| `ENVIRONMENT` | `development` | Environment name |
| `CORS_ORIGINS` | `http://localhost:3000` | Comma-separated allowed origins |
| `DATABASE_URL` | SQLite file | SQLAlchemy URL; use Postgres in production |
| `STORAGE_DIR` | `backend/data/storage` | Private upload/output volume |
| `MAX_UPLOAD_MB` | `50` | Per-file size limit |
| `MAX_FILES` | `10` | Batch limit for multi-file tools |
| `MAX_PDF_PAGES` | `300` | PDF page ceiling |
| `FILE_TTL_SECONDS` | `3600` | Retention window |
| `CONVERSION_TIMEOUT_SECONDS` | `300` | Per-job timeout |
| `CLEANUP_INTERVAL_SECONDS` | `300` | Maintenance sweep interval |
| `QUEUE_MODE` | `embedded` | `embedded` or `external` |
| `WORKER_COUNT` | `2` | Worker threads/processes |
| `DOWNLOAD_SECRET` | required | HMAC key for download tokens |
| `ADMIN_API_KEY` | required | Admin API key |
| `RATE_LIMIT_PER_MINUTE` | `60` | Upload rate limit per client |
| `TRUST_PROXY` | `false` | Trust `X-Forwarded-For` |
| `SUPABASE_URL` | empty | Optional Supabase project URL |
| `SUPABASE_JWT_SECRET` | empty | Legacy HS256 verification |
| `LIBREOFFICE_PATH` | auto | LibreOffice binary override |
| `TESSERACT_PATH` | auto | Tesseract binary override |

Frontend variables (see `frontend/.env.example`):

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_API_URL` | Backend base URL |
| `NEXT_PUBLIC_SITE_URL` | Canonical site URL for metadata/sitemap |
| `NEXT_PUBLIC_SUPABASE_URL` | Optional Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Optional Supabase anon key |

Never expose the Supabase service-role key to the frontend.

---

## API reference

| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/api/health` | Status, version, queue mode, engine availability |
| `GET` | `/api/config` | Public limits, engine flags and auth mode |
| `GET` | `/api/tools` | Available tools, categories and limits |
| `POST` | `/api/convert` | Multipart upload: `tool`, `settings`, `files[]` |
| `GET` | `/api/jobs` | List jobs for the authenticated user or client ID |
| `GET` | `/api/jobs/{id}` | Job status and signed download URL |
| `DELETE` | `/api/jobs/{id}?token=…` | Delete a job and its files immediately |
| `GET` | `/api/download/{id}?token=…` | Download the generated file |
| `GET` | `/api/admin/health` | Queue depth, engine and disk status (requires `X-Admin-Key`) |
| `GET` | `/api/admin/stats` | Admin statistics (requires `X-Admin-Key`) |
| `GET` | `/api/admin/jobs` | Recent jobs (requires `X-Admin-Key`) |
| `POST` | `/api/admin/jobs/{id}/expire` | Force-delete a job (requires `X-Admin-Key`) |

Example:

```powershell
curl -X POST http://localhost:8000/api/convert `
  -H "X-Client-ID: my-browser-client" `
  -F "tool=txt-to-pdf" `
  -F "settings={}" `
  -F "files=@notes.txt"
```

Then poll `/api/jobs/{id}` until `status` is `completed` and download
`output.download_url`.

---

## Security model

- **Signature validation.** The declared extension is not trusted. PDF, image,
  Office, ODF, RTF and SVG inputs are identified from their bytes.
- **Archive protection.** Office/ODF containers are checked for entry count,
  total uncompressed size, compression ratio and unsafe paths.
- **PDF checks.** Encrypted PDFs are rejected explicitly; page count is capped.
- **Private storage.** Files live outside any public static directory under
  random names.
- **Signed downloads.** Download URLs carry an HMAC token bound to the job and
  an expiry timestamp. The token is verified in constant time.
- **Ownership.** Jobs are scoped to a Supabase user ID (when a JWT can be
  verified) or to a random browser client ID. Unknown IDs return `404`, not
  `403`, to prevent enumeration.
- **Rate limiting and timeouts.** Uploads are rate-limited; conversions run with
  a hard timeout around the engine call.
- **No execution.** Uploaded files are never executed. LibreOffice runs headless
  with a private user profile.

See `docs/SECURITY.md` for the threat model and operational recommendations.

---

## Retention and deletion

Uploads and outputs are deleted **60 minutes after job creation** by default.
The maintenance sweep removes files from disk and marks the job `expired`.
Deleting a job from the history page removes its files immediately.

Job metadata (tool, status, timestamps, sizes) may remain in the database for
operational history after the files are gone. The retention window is
configurable by the operator.

---

## Limitations

- **PDF → DOCX/PPTX** rebuilds editable text, images and simple tables. Complex
  multi-column layouts, footnotes and exact typography may be simplified.
- **PDF → XLSX** uses heuristic table detection; scanned tables require OCR
  first.
- **PNG → SVG** produces a raster-embedded SVG, not vector paths.
- **HEIC** support depends on `pillow-heif`, which is bundled with the backend
  requirements.
- **OCR accuracy** depends on scan quality, resolution and installed Tesseract
  language data.
- **Office → PDF fidelity** without LibreOffice uses a text/table
  reconstruction fallback. High fidelity requires LibreOffice.
- **Estimated job progress** advances through meaningful stages rather than
  reporting per-page engine internals.
- Video, audio, ebook, web, design, CAD and archive conversions are planned and
  disabled.

---

## Tests

```powershell
cd backend
.\.venv\Scripts\python.exe -m pytest
```

The suite:

- runs every available conversion against generated sample files and validates
  the output with a format-aware checker;
- checks semantic content for representative conversions;
- exercises the API end to end: upload, queue, conversion, polling, signed
  download, ownership enforcement, deletion, rejection of spoofed and
  password-protected files, and admin authorization.

Tests that require LibreOffice are skipped only when it is not installed.

Frontend checks:

```powershell
cd frontend
npm run typecheck
npm run build
```

---

## Production notes

1. Use Postgres (`DATABASE_URL=postgresql+psycopg://…`) so queue claiming uses
   `FOR UPDATE SKIP LOCKED`.
2. Set `QUEUE_MODE=external` and run the worker as its own process:
   `python -m app.worker`. Scale workers horizontally against the same database.
3. Put the API behind HTTPS. Set `TRUST_PROXY=true` only behind a trusted
   reverse proxy that overwrites `X-Forwarded-For`.
4. Persist `STORAGE_DIR` on a private volume; do not serve it with a web server.
5. Replace the development secrets with long random values.
6. Configure Supabase auth if you want cross-device history. With
   `SUPABASE_URL` set, the API verifies asymmetric Supabase JWTs via the project
   JWKS endpoint. `SUPABASE_JWT_SECRET` is supported for legacy HS256 projects.
7. Run the maintenance process (included in the worker service) so expiry and
   abandoned-job requeueing continue.
8. Back up the database and monitor disk space. The admin statistics endpoint
   reports free space and storage usage.

`docs/DEPLOYMENT.md` contains a fuller checklist. Docker definitions are included
under `deploy/` as a starting point; the workflow verified in this build is the
local pip + npm path described above.

---

## Repository layout

```
CUBENexus/
├─ frontend/                 Next.js application
│  ├─ app/                   Routes (home, tools, dashboard, auth, legal, admin)
│  ├─ components/            UI, conversion workspace, jobs, layout
│  ├─ lib/                   Tool catalogue, API client, Supabase, utilities
│  └─ public/                Logo and icon assets
├─ backend/
│  ├─ app/
│  │  ├─ main.py             FastAPI routes
│  │  ├─ registry.py         Implemented tool catalogue
│  │  ├─ validation.py       Upload and output validation
│  │  ├─ jobs.py             Job lifecycle and ownership
│  │  ├─ pipeline.py         Conversion execution
│  │  ├─ worker.py           Worker and maintenance loops
│  │  ├─ security.py         Tokens, auth, rate limiting
│  │  └─ converters/         PDF, image, document, sheet, slide handlers
│  └─ tests/                 Conversion and API tests
├─ docs/                     Security and deployment documentation
├─ IMPLEMENTATION_PLAN.md    Original scope, decisions and phase plan
└─ README.md
```

---

## Ownership

CUBE Nexus is a product developed for CUBE, IIT Madras. The product name,
interface and original logo assets are project assets. They do not reproduce the
official institutional logo lockup. Deployments are operated by the organisation
that hosts them.
