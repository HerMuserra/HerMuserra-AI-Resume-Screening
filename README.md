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
.venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000
```

## Start the frontend

```powershell
cd frontend
npm run dev
```

Open the Vite URL, normally `http://localhost:5173`.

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
