# Rizzume

Rizzume is a local resume intelligence application for HerMuserra. It provides an individual Resume Analyzer and recruiter Resume Screener powered by one FastAPI evidence-based scoring engine.

## Features

- PDF, DOCX, and TXT resume/document parsing
- Individual resume-to-job analysis
- Recruiter multi-resume screening
- Configurable weighted scoring
- Evidence extraction and ranking
- SQLite session history
- PDF, CSV, and JSON exports
- Local-only processing without paid APIs

## Stack

- React, TypeScript, Vite, Tailwind CSS
- FastAPI, Pydantic, SQLAlchemy
- PyMuPDF, python-docx
- scikit-learn TF-IDF/cosine similarity
- SQLite and ReportLab

## Start the backend

```powershell
cd backend
$port = if ($env:PORT) { $env:PORT } else { "8000" }
.venv\Scripts\python.exe -m uvicorn app.main:app --reload --host 0.0.0.0 --port $port
```

The backend reads `CORS_ORIGINS` (comma-separated), `DATABASE_URL`, `UPLOAD_DIR`, and `REPORT_DIR` from the environment. Unset variables retain the local CORS, SQLite, and storage defaults. See [.env.example](.env.example).

## Start the frontend

```powershell
cd frontend
npm run dev
```

Open the Vite URL, normally `http://localhost:5173`.

## Deploy the backend to Render

The root [render.yaml](render.yaml) deploys the FastAPI service from `backend/`, starts Uvicorn on Render's assigned `PORT`, and mounts a 1 GB persistent disk at `/var/data`. Set `CORS_ORIGINS` in Render to the exact frontend origin(s), separated by commas (for example, `https://your-frontend.example.com`).

SQLite, uploaded documents, and generated reports are configured to live on that disk. Keep `DATABASE_URL`, `UPLOAD_DIR`, and `REPORT_DIR` pointed inside `/var/data`; files stored outside the mounted disk can be lost when an instance is replaced or redeployed. The included persistent disk requires a paid Render web-service plan and disk charges. SQLite and a single disk are intended for one service instance; use a managed database and shared object storage if you later need multiple instances.

## Tests

```powershell
cd backend
.venv\Scripts\python.exe -m pytest -q
```

```powershell
cd frontend
npm run build
```

## Scoring

Recruiter defaults are 35% required skills, 15% preferred skills, 25% experience, 10% education, and 15% job relevance. Individual analysis uses the same engine and default methodology. Results indicate alignment with a document, not hiring probability.

## Privacy and limitations

Rizzume does not send documents to external AI services by default. It does not infer or use protected characteristics. Parsing and keyword/context matching have limitations, especially with unusual layouts or abbreviations. Human review is required.
