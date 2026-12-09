# Implementation checklist

A status record for the CUBE Nexus first release. Verified items were run in the
build environment on Windows with Node 24, Python 3.10 and npm 11.

## Platform

- [x] Next.js 16 App Router frontend with TypeScript and Tailwind CSS 4
- [x] FastAPI backend with validated uploads and durable jobs
- [x] Reusable conversion workspace (drag-drop, batches, settings, polling)
- [x] Light and dark themes, responsive layout, skip link
- [x] Logo set and favicon assets
- [x] Optional Supabase authentication; anonymous use works without it
- [x] 21 page types (home, tools index, 12 categories, tool pages, about,
      dashboard, history, settings, auth pages, privacy, terms, admin, 404)

## Conversions

Every tool listed below has a real handler, a generated-fixture test that opens
the output, and a format-aware validity check (`check_output`).

### PDF (12)
- [x] PDF → Word
- [x] Word → PDF
- [x] PDF → JPG
- [x] JPG → PDF
- [x] PDF → PNG
- [x] PNG → PDF
- [x] PDF → Excel
- [x] Excel → PDF
- [x] PDF → PowerPoint
- [x] PowerPoint → PDF
- [x] PDF → TXT
- [x] PDF OCR

### Images (11)
- [x] JPG → PNG
- [x] PNG → JPG
- [x] JPG → WebP
- [x] PNG → WebP
- [x] WebP → JPG
- [x] WebP → PNG
- [x] HEIC → JPG
- [x] HEIC → PNG
- [x] SVG → PNG
- [x] PNG → SVG (raster-embedded, documented)
- [x] Image → PDF

### Documents (8)
- [x] DOCX → PDF
- [x] PDF → DOCX
- [x] DOCX → TXT
- [x] TXT → PDF
- [x] DOCX → HTML
- [x] HTML → DOCX
- [x] ODT → DOCX
- [x] RTF → PDF

### Spreadsheets (7)
- [x] XLSX → PDF
- [x] PDF → XLSX
- [x] XLSX → CSV
- [x] CSV → XLSX
- [x] XLS → XLSX
- [x] CSV → PDF
- [x] XLSX → HTML

### Presentations (5)
- [x] PPTX → PDF
- [x] PDF → PPTX
- [x] PPTX → JPG
- [x] PPTX → PNG
- [x] PPT → PPTX

Planned tools (video, audio, ebook, web, design, CAD, archive) are catalogue
entries only. Their pages do not accept uploads and the API rejects them with
`unknown_tool`.

## Security

- [x] Magic-byte type detection (extensions are not trusted)
- [x] ZIP/Office archive-bomb and path-traversal checks
- [x] PDF page limit and password-protected PDF rejection
- [x] Per-file and batch size limits
- [x] Private storage with random file names
- [x] HMAC-signed expiring download tokens
- [x] Ownership scoping by Supabase `sub` or anonymous client ID
- [x] Per-IP upload rate limiting
- [x] Conversion timeout around engine calls
- [x] Automatic deletion after the retention window
- [x] Admin API protected by constant-time key comparison
- [x] `404` for foreign job IDs to prevent enumeration
- [x] Security headers on the frontend

## Verification

- [x] `npm run typecheck` — clean
- [x] `npm run build` — 141 routes generated
- [x] `python -m pytest` — **60 passed** on the verified machine, covering all
      43 tools (including the LibreOffice-dependent conversions)
- [x] End-to-end API test: upload → queue → convert → poll → signed download
- [x] Live conversion through the running server: DOCX → PDF by LibreOffice
      returned a valid 28 KB PDF
- [x] Tampered download token and foreign client ID rejected
- [x] Spoofed PDF and password-protected PDF rejected
- [x] All engines detected: LibreOffice, Tesseract, pillow-heif, svglib,
      odfpy, xlrd, striprtf, pdfplumber

## Documentation

- [x] `README.md` — capabilities, architecture, quick start, API, limits
- [x] `docs/SECURITY.md` — threat model and hardening
- [x] `docs/DEPLOYMENT.md` — production topology and checklist
- [x] `backend/.env.example` and `frontend/.env.example`
- [x] `IMPLEMENTATION_PLAN.md` — original scope and decisions
- [x] `deploy/` Dockerfiles and compose file (starting point, not executed here)

## Known limitations

- PNG → SVG embeds raster data rather than tracing vectors.
- PDF → Office reconstructs editable content; complex layouts can change.
- High-fidelity Office conversion needs LibreOffice on the worker host.
- The rate limiter is per process, not global across replicas.
- Backend storage is local-only in this release; `STORAGE_BACKEND` values other
  than `local` are not implemented.
