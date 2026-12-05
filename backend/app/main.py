from __future__ import annotations

import hashlib
import json
import uuid
from pathlib import Path
from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.core.config import MAX_UPLOAD_BYTES, REPORT_DIR, UPLOAD_DIR
from app.database.database import SessionLocal, SessionRecord
from app.services.intelligence import analyze_job, evaluate_resume, parse_document
from app.services.reports import create_comparison_csv, create_pdf

app = FastAPI(title="Rizzume Resume Intelligence API", version="1.0.0")
app.add_middleware(CORSMiddleware, allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"], allow_credentials=True, allow_methods=["*"], allow_headers=["*"])

ALLOWED = {".pdf", ".docx", ".txt"}


class JobInput(BaseModel):
    text: str
    job_title: str = "Untitled role"
    company: str = ""


class AnalyzeInput(BaseModel):
    resume_text: str
    job_text: str
    job_title: str = "Untitled role"
    company: str = ""


class ScreenInput(BaseModel):
    job_text: str
    job_title: str = "Untitled role"
    company: str = ""
    weights: dict[str, float] | None = None


def save_upload(upload: UploadFile) -> tuple[Path, str]:
    suffix = Path(upload.filename or "").suffix.lower()
    if suffix not in ALLOWED:
        raise HTTPException(400, "Only PDF, DOCX, and TXT files are accepted.")
    content = upload.file.read(MAX_UPLOAD_BYTES + 1)
    if not content:
        raise HTTPException(400, "Uploaded file is empty.")
    if len(content) > MAX_UPLOAD_BYTES:
        raise HTTPException(413, "File exceeds the 10 MB upload limit.")
    digest = hashlib.sha256(content).hexdigest()[:12]
    safe_name = f"{digest}_{uuid.uuid4().hex[:8]}{suffix}"
    path = UPLOAD_DIR / safe_name
    path.write_bytes(content)
    return path, hashlib.sha256(content).hexdigest()


def read_db() -> Session:
    return SessionLocal()


@app.get("/api/health")
def health():
    return {"status": "ok"}


@app.post("/api/upload/resume")
def upload_resume(file: UploadFile = File(...)):
    path, digest = save_upload(file)
    text = parse_document(path)
    if not text.strip():
        raise HTTPException(422, "No readable text was found in this resume.")
    return {"filename": file.filename, "text": text, "digest": digest}


@app.post("/api/upload/job")
def upload_job(file: UploadFile = File(...), job_title: str = Form("Untitled role"), company: str = Form("")):
    path, _ = save_upload(file)
    text = parse_document(path)
    if not text.strip():
        raise HTTPException(422, "No readable text was found in this job description.")
    analysis = analyze_job(text)
    return {"filename": file.filename, "text": text, "analysis": analysis, "job_title": job_title, "company": company}


@app.post("/api/job/analyze")
def job_analyze(payload: JobInput):
    if not payload.text.strip():
        raise HTTPException(422, "Job description text is required.")
    return analyze_job(payload.text)


@app.post("/api/analyze/individual")
def analyze_individual(payload: AnalyzeInput):
    if not payload.resume_text.strip() or not payload.job_text.strip():
        raise HTTPException(422, "A resume and job description are required.")
    job = analyze_job(payload.job_text)
    result = evaluate_resume(payload.resume_text, payload.job_text, job)
    session_id = str(uuid.uuid4())
    db = read_db()
    db.add(SessionRecord(
        id=session_id,
        workflow_type="individual",
        job_title=payload.job_title,
        company=payload.company,
        resume_count=1,
        summary=f"{result['overall_score']}% match - {result['match_category']}",
        result_json=json.dumps({"job": job, "result": result}),
    ))
    db.commit()
    db.close()
    return {"session_id": session_id, "job": job, "result": result}


@app.post("/api/screen")
async def screen_resumes(
    job_text: str = Form(...),
    job_title: str = Form("Untitled role"),
    company: str = Form(""),
    weights_json: str = Form("{}"),
    files: list[UploadFile] = File(...),
):
    if not job_text.strip():
        raise HTTPException(422, "A job description is required.")
    try:
        weights = json.loads(weights_json)
    except json.JSONDecodeError:
        raise HTTPException(400, "Weights must be valid JSON.")
    if weights:
        if abs(sum(float(value) for value in weights.values()) - 100) > 0.01:
            raise HTTPException(422, "Screening weights must total 100.")
    job = analyze_job(job_text)
    results = []
    seen_digests = set()
    duplicate_count = 0
    for upload in files:
        path, digest = save_upload(upload)
        if digest in seen_digests:
            duplicate_count += 1
            path.unlink(missing_ok=True)
            continue
        seen_digests.add(digest)
        text = parse_document(path)
        if not text.strip():
            continue
        result = evaluate_resume(text, job_text, job, weights or None)
        result["candidate"]["name"] = upload.filename or result["candidate"]["name"]
        results.append(result)
    results.sort(key=lambda item: item["overall_score"], reverse=True)
    for index, result in enumerate(results, start=1):
        result["rank"] = index
    session_id = str(uuid.uuid4())
    payload = {"job": job, "candidates": results, "duplicate_count": duplicate_count}
    db = read_db()
    db.add(SessionRecord(
        id=session_id,
        workflow_type="recruiter",
        job_title=job_title,
        company=company,
        resume_count=len(results),
        summary=f"{len(results)} candidates screened",
        result_json=json.dumps(payload),
    ))
    db.commit()
    db.close()
    return {"session_id": session_id, **payload}


@app.get("/api/history")
def history():
    db = read_db()
    records = db.query(SessionRecord).order_by(SessionRecord.created_at.desc()).all()
    output = [{
        "id": r.id,
        "workflow_type": r.workflow_type,
        "job_title": r.job_title,
        "company": r.company,
        "resume_count": r.resume_count,
        "status": r.status,
        "summary": r.summary,
        "created_at": r.created_at.isoformat(),
    } for r in records]
    db.close()
    return output


@app.get("/api/history/{session_id}")
def get_history(session_id: str):
    db = read_db()
    record = db.query(SessionRecord).filter(SessionRecord.id == session_id).first()
    if not record:
        db.close()
        raise HTTPException(404, "Session not found.")
    output = json.loads(record.result_json)
    db.close()
    return {"session_id": session_id, "workflow_type": record.workflow_type, "job_title": record.job_title, "company": record.company, **output}


@app.delete("/api/history/{session_id}")
def delete_history(session_id: str):
    db = read_db()
    record = db.query(SessionRecord).filter(SessionRecord.id == session_id).first()
    if not record:
        db.close()
        raise HTTPException(404, "Session not found.")
    db.delete(record)
    db.commit()
    db.close()
    return {"deleted": True}


@app.post("/api/report/pdf")
def pdf_report(payload: dict):
    output = REPORT_DIR / f"rizzume-{uuid.uuid4().hex}.pdf"
    create_pdf(payload.get("result") or payload, output)
    return FileResponse(output, media_type="application/pdf", filename="rizzume-report.pdf")


@app.post("/api/report/csv")
def csv_report(payload: dict):
    output = REPORT_DIR / f"rizzume-{uuid.uuid4().hex}.csv"
    create_comparison_csv(payload.get("candidates", []), output)
    return FileResponse(output, media_type="text/csv", filename="rizzume-comparison.csv")


@app.post("/api/report/json")
def json_report(payload: dict):
    output = REPORT_DIR / f"rizzume-{uuid.uuid4().hex}.json"
    output.write_text(json.dumps(payload, indent=2), encoding="utf-8")
    return FileResponse(output, media_type="application/json", filename="rizzume-report.json")
