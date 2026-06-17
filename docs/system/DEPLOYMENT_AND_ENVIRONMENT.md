# Deployment And Environment

## Backend Environment

Create `backend/.env`:

```text
SECRET_KEY=...
DEBUG=True
DATABASE_URL=sqlite:///db.sqlite3
GEMINI_API_KEY=...
GEMINI_MODEL=gemini-2.5-flash
```

If `DATABASE_URL` is absent, settings default to local SQLite at `backend/db.sqlite3`.

## Backend Commands

```powershell
cd backend
venv\Scripts\python.exe manage.py migrate
venv\Scripts\python.exe manage.py runserver
venv\Scripts\python.exe manage.py test
venv\Scripts\python.exe manage.py makemigrations --check --dry-run
```

## Frontend Environment

Optional `frontend/.env`:

```text
VITE_API_URL=http://127.0.0.1:8000
```

If absent, the frontend defaults to `http://127.0.0.1:8000`.

## Frontend Commands

```powershell
cd frontend
npm install
npm run dev
npm run build
npm run lint
```

## Production Notes

- Configure `SECRET_KEY`, `DEBUG=False`, `ALLOWED_HOSTS`, CORS origins, and a real database.
- Serve static/media files appropriately.
- Consider moving Gemini calls to async background jobs for reliability.
- Add production logging configuration; current logging is partly implicit.
