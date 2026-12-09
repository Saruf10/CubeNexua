# CUBE Nexus — Implementation Plan

> One Platform. Every Format. Seamless Transformation.

## 1. Workspace findings

- The working directory supplied in the original session (`...\later (6)`) contains an unrelated **Recover** Android project.
- The requested build path, `C:\Users\saraf\Documents\CUBENexus`, was empty.
- All CUBE Nexus work is therefore isolated in the requested directory. No existing code was modified.

## 2. Architecture

```
Browser (Next.js 16 / React 19 / TypeScript)
        │  multipart upload, polling, signed download
        ▼
FastAPI REST API  ──────────────►  SQLite (dev) / Supabase Postgres (prod)
        │  enqueue job                    ▲
        ▼                                 │ job state / progress
DB-backed job queue                       │
        │                                 │
        ▼                                 │
Conversion worker (embedded thread pool or standalone process)
        │
        ├─ PyMuPDF / pypdf / pdfplumber  → PDF render, text, tables, OCR prep
        ├─ Pillow / pillow-heif         → raster image conversion
        ├─ LibreOffice headless         → Office → PDF, legacy Office → OOXML
        ├─ python-docx / mammoth        → DOCX reconstruction and HTML
        ├─ openpyxl / pandas / xlrd     → spreadsheets
        ├─ python-pptx                  → presentations
        ├─ ReportLab                    → deterministic PDF fallbacks
        └─ Tesseract                    → OCR
        │
        ▼
Temporary private storage (local volume or Supabase Storage adapter)
        │  HMAC-signed, expiring download URL
        ▼
Browser download, then automatic deletion after TTL
```

### Why a DB-backed queue instead of Celery/Redis by default

The brief allows "Celery or equivalent". A database-backed queue gives a real
separate worker process, durable job state and at-least-once processing without
requiring Redis to run locally. The worker can be scaled horizontally; on
Postgres the claim query uses `FOR UPDATE SKIP LOCKED`. `QUEUE_MODE=embedded`
runs the same worker loop inside the API for single-machine development, while
`QUEUE_MODE=external` (production) runs `python -m app.worker` as its own
service. A Redis/Celery adapter can be added without changing the API contract.

## 3. Design system

| Token | Light | Dark |
|---|---|---|
| Primary navy | `#102D46` | `#0B1B2A` |
| Secondary blue | `#245A78` | `#3D7EA3` |
| Accent teal | `#18A6A0` | `#2BC4BD` |
| Background | `#F6F8FA` | `#101C28` |
| Surface | `#FFFFFF` | `#162534` |
| Text primary | `#172B3A` | `#EDF3F7` |
| Text secondary | `#667785` | `#93A6B4` |

- Type: **Sora** for display, **Inter** for UI/body, tabular numerals for sizes.
- Geometry: 12 px radius controls, 16–20 px cards, 1 px hairline borders,
  restrained shadows. No decorative gradients; a single faint blueprint grid is
  used behind the hero.
- Motion: 180–420 ms ease-out, reduced-motion respected, no looping animation.
- Accessibility: visible focus rings, 44 px touch targets, semantic landmarks,
  AA contrast, keyboard-operable upload and accordion.
- Brand mark: an isometric cube whose front face folds like a document, with
  nexus nodes at three vertices. Delivered as mark, light/dark lockups, favicon.

## 4. Page inventory

| Route | Purpose |
|---|---|
| `/` | Homepage: hero upload, popular conversions, 12 categories, how it works, why, capabilities, security, FAQ |
| `/tools` | All Tools directory with search, category and availability filters |
| `/tools/[category]` | 12 category pages (PDF, Image, Video, Audio, Documents, Sheets, PowerPoint, Ebook, Web, Design, CAD, Archive) |
| `/tools/[category]/[tool]` | Reusable conversion workspace for every tool |
| `/about` | Product, organisation context, principles, limitations |
| `/dashboard` | Usage overview and recent jobs |
| `/history` | Conversion history, statuses, downloads, deletion |
| `/settings` | Theme, profile, data controls |
| `/login`, `/signup`, `/forgot-password` | Supabase authentication (graceful setup state when unconfigured) |
| `/admin` | Admin console: stats, jobs, failures, worker health, tool availability |
| `/privacy`, `/terms` | Legal and data-retention information |

## 5. First-release conversion matrix (43 tools)

**PDF (12):** PDF→Word, Word→PDF, PDF→JPG, JPG→PDF, PDF→PNG, PNG→PDF,
PDF→Excel, Excel→PDF, PDF→PowerPoint, PowerPoint→PDF, PDF→TXT, PDF OCR.

**Image (11):** JPG→PNG, PNG→JPG, JPG→WebP, PNG→WebP, WebP→JPG, WebP→PNG,
HEIC→JPG, HEIC→PNG, SVG→PNG, PNG→SVG (raster-embedded), Image→PDF.

**Documents (8):** DOCX→PDF, PDF→DOCX, DOCX→TXT, TXT→PDF, DOCX→HTML,
HTML→DOCX, ODT→DOCX, RTF→PDF.

**Spreadsheets (7):** XLSX→PDF, PDF→XLSX, XLSX→CSV, CSV→XLSX, XLS→XLSX,
CSV→PDF, XLSX→HTML.

**Presentations (5):** PPTX→PDF, PDF→PPTX, PPTX→JPG, PPTX→PNG, PPT→PPTX.

A tool is only marked **Available** in the catalog after its converter passes an
automated output-validity test. Video, audio, ebook, web, design, CAD and
archive tools are catalogued as **Planned** and cannot accept uploads.

## 6. API contract

```
GET    /api/health
GET    /api/tools
GET    /api/config
POST   /api/convert                 multipart: tool, files[], settings JSON
GET    /api/jobs/{job_id}
GET    /api/jobs?limit=50           scoped by Bearer JWT or X-Client-ID
GET    /api/download/{job_id}?token=
DELETE /api/jobs/{job_id}?token=
GET    /api/admin/stats             X-Admin-Key
GET    /api/admin/jobs              X-Admin-Key
GET    /api/admin/health            X-Admin-Key
```

Job states: `queued → processing → completed | failed | expired`.

## 7. Security controls

- Extension allow-list per tool plus magic-byte signature verification.
- 50 MB default upload limit (configurable), 10-file batch limit.
- ZIP/OOXML bomb guard: uncompressed-size and compression-ratio caps.
- Password-protected and corrupted files rejected with actionable errors.
- Uploads stored under random UUID names, never executed, never served statically.
- HMAC-SHA256 signed download tokens bound to job + expiry.
- Per-IP sliding-window rate limit; optional Redis backend documented.
- Conversion timeout enforced by the worker; output must exist and be non-empty.
- Automatic deletion after 1 hour (configurable), startup and periodic sweeps.
- Supabase service keys stay server-side only; frontend uses the anon key.
- Admin endpoints require a server-side key or Supabase `admin` role.

## 8. Phases and checkpoints

| Phase | Deliverable | Verification |
|---|---|---|
| 1 | Architecture, plan, design tokens, logo set | Files present, type-check |
| 2 | Homepage, navigation, category pages, All Tools, conversion workspace, auth/dashboard shells | `npm run build`, responsive browser pass |
| 3 | FastAPI, validation, queue, workers, storage, signed downloads | `pytest` API tests |
| 4 | 43 converters | Per-converter output validation tests |
| 5 | Supabase auth + history + dashboard + settings | Build + graceful unconfigured state |
| 6 | Rate limits, bomb guard, TTL sweep, admin RBAC | Security tests |
| 7 | Full test suite, end-to-end browser conversion | `pytest`, `npm run build`, manual E2E |
| 8 | Docker, deployment docs, env examples | Compose config validation |

## 9. Known constraints and honest limitations

- **PDF→Word / PDF→DOCX** reconstructs editable text, images and basic tables
  from the PDF's content stream. Complex multi-column layouts and scanned pages
  require OCR and will not be pixel-identical.
- **PDF→PowerPoint** creates editable text boxes and images positioned from the
  PDF layout; complex vector art may be rasterised per page.
- **PNG→SVG** embeds the raster image in a valid SVG container. It does not
  vector-trace artwork; the UI labels this explicitly.
- **LibreOffice** is required for high-fidelity Office→PDF and legacy format
  upgrades. Deterministic ReportLab fallbacks exist for DOCX/TXT/RTF/XLSX/CSV→PDF
  but do not reproduce exact page layout. PPTX→PDF and PPT→PPTX require
  LibreOffice and are reported unavailable if the binary is missing.
- **OCR** requires the Tesseract binary and the requested language pack.
- Video/audio/ebook/design/CAD/archive conversions are outside release one and
  are clearly marked Planned.

## 10. Environment variables

Frontend (`.env.local`): `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_SUPABASE_URL`,
`NEXT_PUBLIC_SUPABASE_ANON_KEY`.

Backend (`.env`): `DATABASE_URL`, `STORAGE_DIR`, `DOWNLOAD_SECRET`,
`SUPABASE_URL`, `SUPABASE_JWT_SECRET` / JWKS, `SUPABASE_SERVICE_ROLE_KEY`,
`ADMIN_API_KEY`, `MAX_UPLOAD_MB`, `FILE_TTL_SECONDS`, `QUEUE_MODE`,
`WORKER_COUNT`, `CONVERSION_TIMEOUT_SECONDS`, `CORS_ORIGINS`,
`RATE_LIMIT_PER_MINUTE`, `LIBREOFFICE_PATH`, `TESSERACT_PATH`.

No credentials are invented. `.env.example` documents every value.
