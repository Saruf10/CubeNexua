# Deployment guide

This guide describes a production deployment of the CUBE Nexus frontend, API,
worker, database and storage. The locally verified workflow is pip + npm; the
Docker definitions under `deploy/` are a starting point to adapt.

## Topology

| Component | Recommended |
| --- | --- |
| Frontend | Node server (`next start`) or a Node-capable host |
| API | Uvicorn/Gunicorn behind HTTPS |
| Worker | Separate process/container, same database and storage volume |
| Database | Postgres 15+ (Supabase or managed Postgres) |
| Storage | Private persistent volume mounted at `STORAGE_DIR` |

The API and worker must share the same `DATABASE_URL` and `STORAGE_DIR` (or an
equivalent shared volume). Download responses are served by the API, so the
volume must be mounted there too.

## 1. Database

Create a Postgres database and set:

```
DATABASE_URL=postgresql+psycopg://USER:PASSWORD@HOST:5432/cube_nexus
```

Tables are created automatically on first start (`Base.metadata.create_all`).
For managed environments, run the API once to initialise the schema before
scaling replicas, or run a migration step in your pipeline.

The queue claim uses `SELECT … FOR UPDATE SKIP LOCKED`, so multiple workers can
safely share one database.

## 2. Secrets

Generate and store as environment secrets:

```bash
python -c "import secrets; print(secrets.token_urlsafe(48))"   # DOWNLOAD_SECRET
python -c "import secrets; print(secrets.token_urlsafe(40))"   # ADMIN_API_KEY
```

## 3. API

```bash
pip install -r backend/requirements.txt
export QUEUE_MODE=external
export ENVIRONMENT=production
uvicorn app.main:app --host 0.0.0.0 --port 8000 --workers 2
```

Notes:

- Do not run embedded workers in more than one API replica unless that is
  intentional; every replica would poll the same queue, which is safe but harder
  to reason about.
- Set `CORS_ORIGINS` to the exact frontend origin(s).
- Set `TRUST_PROXY=true` only behind a proxy that overwrites `X-Forwarded-For`.

## 4. Worker

```bash
export QUEUE_MODE=external
python -m app.worker
```

The worker service also runs the maintenance loop: it expires old jobs, deletes
their files and requeues jobs abandoned by a crashed worker.

Scale by starting more worker processes/containers. Each process uses
`WORKER_COUNT` threads internally.

The worker host must have:

- LibreOffice (`soffice`) for Office fidelity and slide rendering.
- Tesseract plus any OCR language packs you advertise.
- A writable `STORAGE_DIR` shared with the API.

Engine availability is reported by `/api/health` and by the admin console.

## 5. Frontend

```bash
cd frontend
npm ci
npm run build
NEXT_PUBLIC_API_URL=https://api.example.org NEXT_PUBLIC_SITE_URL=https://nexus.example.org npm start
```

Set the public variables at build time (Next.js inlines `NEXT_PUBLIC_*`).

## 6. Reverse proxy

Requirements:

- TLS termination.
- `client_max_body_size` at least `MAX_UPLOAD_MB` plus multipart overhead.
- Long enough read timeouts for uploads and job polling (polling requests are
  short; the upload itself may take time on slow links).
- Forward `Authorization`, `X-Client-ID` and `X-Admin-Key`.

Example Nginx fragment:

```nginx
server {
    listen 443 ssl;
    server_name api.example.org;
    client_max_body_size 60m;

    location / {
        proxy_pass http://127.0.0.1:8000;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_read_timeout 600s;
    }
}
```

## 7. Supabase authentication (optional)

1. Create a Supabase project.
2. Frontend: set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
3. Backend: set `SUPABASE_URL`. The API verifies asymmetric tokens through
   `<SUPABASE_URL>/auth/v1/.well-known/jwks.json`.
4. For legacy projects that still use a shared JWT secret, set
   `SUPABASE_JWT_SECRET`.
5. Add the deployed frontend URL to Supabase Auth redirect allow-lists so
   confirmation and recovery emails return to `/login` and `/reset-password`.

Anonymous conversions work without any Supabase configuration.

## 8. Retention and disk

- `FILE_TTL_SECONDS` controls retention. Shorter windows mean less disk use.
- Size requests so `MAX_UPLOAD_MB × MAX_FILES × concurrent jobs × 2` fits
  comfortably on the volume.
- Alert on low free space. The admin statistics endpoint reports free bytes.

## 9. Health checks

- API: `GET /api/health`
- Expected: `{"status": "ok", ...}` with engine flags.
- Add a readiness check that fails if the storage directory is not writable.

## 10. Upgrade checklist

1. Back up the database.
2. Deploy the backend and worker together; the schema is additive.
3. Run `python -m pytest` in CI before deployment.
4. Run `npm run typecheck && npm run build` for the frontend.
5. Confirm `/api/health` reports the expected engines on every worker host.
6. Test one conversion of each engine family after deployment.

## Docker (optional)

`deploy/backend.Dockerfile`, `deploy/frontend.Dockerfile` and
`deploy/docker-compose.yml` are provided as a starting point. They expect
LibreOffice and Tesseract to be installed in the backend image and a persistent
volume for storage and the database. These files were not executed in the
environment where this release was built; validate them in your own pipeline
before relying on them.
