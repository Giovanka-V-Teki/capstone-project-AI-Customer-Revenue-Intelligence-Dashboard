# V-TEKI frontend

## Public demo

The account-backed dashboard and login are enabled by default. To preview a
stand-alone public demo dashboard with illustrative figures, set
`VITE_PUBLIC_DEMO_MODE=true`. The public demo is read-only and does not call
the protected analytics API.

## Local development

Run the API from `BACKEND` in one PowerShell window:

```powershell
cd .\BACKEND
$env:VTEKI_ENVIRONMENT = "development"
$env:VTEKI_DEMO_LOGIN = "true"
$env:VTEKI_CORS_ORIGINS = "http://127.0.0.1:5174,http://localhost:5174"
$env:VTEKI_AUTH_SECRET = (python -c "import secrets; print(secrets.token_urlsafe(48))")
python -m uvicorn main:app --host 127.0.0.1 --port 8000 --reload
```

Keep the generated secret private and unchanged while a login session is in use.
DuckDB is read from the project-root `hasil.duckdb`; registered accounts are
stored separately in `%LOCALAPPDATA%\VTEKI\auth_users.sqlite3` by default.
Create accounts explicitly with `python manage_users.py create --email <email> --role <marketing|crm|sales|product>`.
Existing accounts are not recreated or changed during startup, login, or refresh.

Run the frontend from `FRONT` in another PowerShell window:

```powershell
cd .\FRONT
npm install
npm run dev
```

Open `http://127.0.0.1:5174`. Development requests use
`http://127.0.0.1:8000` and include the HttpOnly authentication cookie. The
backend validates the cookie through `/api/auth/me` on each app load. Demo
authentication is enabled only by the local development command above; it
remains disabled by default outside local development. Demo sessions do not
alter registered accounts or DuckDB customer data.
