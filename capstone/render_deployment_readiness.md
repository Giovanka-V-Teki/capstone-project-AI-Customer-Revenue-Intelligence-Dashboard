# V-TEKI Render Deployment Readiness

**Status: prepared, not deployed.** No Render service was created, no
database was created or imported, and no database or secret was uploaded.

## Changes prepared

- `BACKEND/config.py` reads `DATABASE_PATH` from the environment. If it is
  unset, local development resolves to the existing repository-root
  `hasil.duckdb`. `validate_database_path()` requires an existing file; it
  never creates one.
- `BACKEND/database.py` opens DuckDB using that validated configuration path
  and preserves read-only connections for API queries. Query paths are based
  on the backend module location, not the current drive or working directory.
  The CSV tools also use a Linux-compatible project-relative data directory;
  they were not run.
- `GET /health` checks that the configured database can be opened read-only
  and queried. It returns only `{"status":"ok"}` or
  `{"status":"unavailable"}` and does not expose paths or SQL details.
- Running `python main.py` binds Uvicorn to `0.0.0.0` and uses `PORT` (default
  `8000`). The Render start command below uses Render's `PORT` directly.
- The existing 37 API operations, JWT authentication, role authorization,
  Demo JWT behavior, private-customer restrictions, SQL, and frontend remain
  unchanged. OpenAPI now reports 38 operations including `/health`.

## Test and portability verification

Run from `BACKEND`:

```sh
python -m unittest discover -s tests -v
```

**Result: 28 tests passed.** The suite checks the API contracts, authorization
and Demo JWT behavior, the existing operation count, readiness success/failure,
and database-path validation. A separate runtime check set `DATABASE_PATH`,
opened the existing database read-only, loaded `sales.sql`, and imported
`services.sales_service` successfully.

## Render configuration (when deployment is approved)

Use the repository root as the Render service's **Root Directory**:

```sh
# Build
pip install -r BACKEND/requirements.txt

# Start
cd BACKEND && uvicorn main:app --host 0.0.0.0 --port $PORT
```

Attach persistent storage and transfer the already-reviewed DuckDB file to it
through an approved private process. Configure `DATABASE_PATH` to the exact
mounted file path, for example `/var/data/hasil.duckdb`; startup intentionally
fails if the file is absent. Do not commit the database, put it in the build
context, or run `import_csv.py`.

Set these Render environment variables before starting the service:

| Variable | Production value / action |
|---|---|
| `DATABASE_PATH` | Absolute path to the existing database on the persistent disk (for example `/var/data/hasil.duckdb`). |
| `VTEKI_CORS_ORIGINS` | Exact Vercel Production origin, e.g. `https://<your-production-domain>`; add other origins only when explicitly trusted. No wildcard, path, or trailing slash. |
| `VTEKI_AUTH_SECRET` | Generate a private random secret of at least 32 bytes in Render's secret settings. Never commit it or put it in this report. |
| `VTEKI_ENVIRONMENT` | `production` |
| `VTEKI_DEMO_LOGIN` | `false` |
| `VTEKI_AUTH_DB_PATH` | Persistent location such as `/var/data/auth_users.sqlite3` if registered accounts and session invalidation must survive restarts. |
| `VTEKI_AUTH_COOKIE_SECURE` | `true` |
| `VTEKI_AUTH_COOKIE_SAMESITE` | `none` is needed for cross-site Vercel/Render cookies; retain `Secure=true` and validate browser behavior. Same-site custom domains or a proxy may be preferable. |
| `PORT` | Supplied by Render; do not hardcode a production port. |

Set the Render health-check path to `/health`. Set the frontend's
`VITE_API_BASE_URL` in Vercel to the deployed Render API URL; no frontend
configuration or source was changed here.

## Before deployment

1. Replace the Vercel-domain placeholder with the verified Production origin
   and confirm the cookie/domain strategy in supported browsers.
2. Provision persistent storage, privately transfer the existing database,
   and verify its checksum and `DATABASE_PATH` before starting the service.
3. Configure the Render secrets and persistent auth-store path. Keep Demo Login
   disabled in production; its existing safeguards restrict it to local
   development/demo origins, while private customer records remain role-gated.
4. Confirm Render health, CORS preflight, login/session/logout, role denials,
   persistence across restart, and all 37 existing API operations after
   deployment approval.

Deployment has not been performed.
