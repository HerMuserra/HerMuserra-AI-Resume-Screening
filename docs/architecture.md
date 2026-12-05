# Rizzume Architecture

Rizzume uses a React/TypeScript frontend and a FastAPI backend. Both the individual analyzer and recruiter screener call one shared resume intelligence module in `backend/app/services/intelligence.py`.

## Backend modules

- Document parsing: PDF, DOCX, and TXT
- Job description analysis
- Skill and synonym extraction
- TF-IDF cosine similarity
- Evidence extraction
- Weighted scoring and candidate ranking
- SQLite session history
- PDF, CSV, and JSON report generation

## Privacy

Files are stored locally in controlled upload directories. The application uses no paid API or external AI service. Sensitive characteristics are not used in scoring.
