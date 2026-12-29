
from __future__ import annotations

import hashlib
import json
import uuid
from pathlib import Path

from fastapi import (
    Depends,
    FastAPI,
    File,
    Form,
    HTTPException,
    UploadFile,
)
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.core.config import (
    CORS_ORIGINS,
    MAX_UPLOAD_BYTES,
    REPORT_DIR,
    UPLOAD_DIR,
)
from app.database.database import SessionLocal, SessionRecord
from app.services.guest_auth import (
    create_guest_session,
    get_guest_identity,
)
from app.services.intelligence import (
    analyze_job,
    evaluate_resume,
    parse_document,
)
from app.services.reports import (
    create_comparison_csv,
    create_pdf,
    create_recruiter_pdf,
)


app = FastAPI(
    title="Rizzume Resume Intelligence API",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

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
        raise HTTPException(
            400,
            "Only PDF, DOCX, and TXT files are accepted.",
        )

    content = upload.file.read(MAX_UPLOAD_BYTES + 1)

    if not content:
        raise HTTPException(400, "Uploaded file is empty.")

    if len(content) > MAX_UPLOAD_BYTES:
        raise HTTPException(
            413,
            "File exceeds the 10 MB upload limit.",
        )

    full_digest = hashlib.sha256(content).hexdigest()
    safe_name = f"{full_digest[:12]}_{uuid.uuid4().hex[:8]}{suffix}"

    path = UPLOAD_DIR / safe_name
    path.write_bytes(content)

    return path, full_digest


def read_db() -> Session:
    return SessionLocal()


def add_guest_ownership(
    record: SessionRecord,
    guest_id: str,
) -> None:
    record.owner_type = "guest"
    record.owner_id = guest_id


def owned_session_query(
    db: Session,
    session_id: str,
    guest_id: str,
):
    return db.query(SessionRecord).filter(
        SessionRecord.id == session_id,
        SessionRecord.owner_type == "guest",
        SessionRecord.owner_id == guest_id,
    )


def get_owned_report_record(
    session_id: str,
    guest_id: str,
) -> tuple[str, dict, dict]:
    if not isinstance(session_id, str) or not session_id.strip():
        raise HTTPException(
            422,
            "A valid session ID is required.",
        )

    db = read_db()

    try:
        record = (
            owned_session_query(db, session_id, guest_id)
            .first()
        )

        if not record:
            raise HTTPException(
                404,
                "Session not found.",
            )

        try:
            stored_data = json.loads(record.result_json)
        except (json.JSONDecodeError, TypeError):
            raise HTTPException(
                500,
                "The saved session data could not be read.",
            )

        if not isinstance(stored_data, dict):
            raise HTTPException(
                500,
                "The saved session data is invalid.",
            )

        metadata = {
            "job_title": record.job_title,
            "company": record.company,
            "created_at": (
                record.created_at.isoformat()
                if record.created_at
                else None
            ),
        }

        return (
            record.workflow_type,
            stored_data,
            metadata,
        )

    finally:
        db.close()


@app.get("/api/health")
def health():
    return {"status": "ok"}


# Guest authentication

@app.post("/api/guest/session")
def create_guest():
    token = create_guest_session()

    return {
        "token": token,
        "token_type": "bearer",
    }


# Upload endpoints

@app.post("/api/upload/resume")
def upload_resume(
    file: UploadFile = File(...),
    guest_id: str = Depends(get_guest_identity),
):
    path = None

    try:
        path, digest = save_upload(file)
        text = parse_document(path)

        if not text.strip():
            raise HTTPException(
                422,
                "No readable text was found in this resume.",
            )

        return {
            "filename": file.filename,
            "text": text,
            "digest": digest,
        }

    finally:
        if path:
            path.unlink(missing_ok=True)

        file.file.close()


@app.post("/api/upload/job")
def upload_job(
    file: UploadFile = File(...),
    job_title: str = Form("Untitled role"),
    company: str = Form(""),
    guest_id: str = Depends(get_guest_identity),
):
    path = None

    try:
        path, _ = save_upload(file)
        text = parse_document(path)

        if not text.strip():
            raise HTTPException(
                422,
                "No readable text was found in this job description.",
            )

        analysis = analyze_job(text)

        return {
            "filename": file.filename,
            "text": text,
            "analysis": analysis,
            "job_title": job_title,
            "company": company,
        }

    finally:
        if path:
            path.unlink(missing_ok=True)

        file.file.close()


# Job analysis

@app.post("/api/job/analyze")
def job_analyze(payload: JobInput):
    if not payload.text.strip():
        raise HTTPException(
            422,
            "Job description text is required.",
        )

    return analyze_job(payload.text)


# Individual resume analysis

@app.post("/api/analyze/individual")
def analyze_individual(
    payload: AnalyzeInput,
    guest_id: str = Depends(get_guest_identity),
):
    if not payload.resume_text.strip() or not payload.job_text.strip():
        raise HTTPException(
            422,
            "A resume and job description are required.",
        )

    job = analyze_job(payload.job_text)

    result = evaluate_resume(
        payload.resume_text,
        payload.job_text,
        job,
    )

    session_id = str(uuid.uuid4())

    db = read_db()

    try:
        record = SessionRecord(
            id=session_id,
            workflow_type="individual",
            job_title=payload.job_title,
            company=payload.company,
            resume_count=1,
            summary=(
                f"{result['overall_score']}% match - "
                f"{result['match_category']}"
            ),
            result_json=json.dumps({
                "job": job,
                "result": result,
            }),
        )

        add_guest_ownership(record, guest_id)

        db.add(record)
        db.commit()

    finally:
        db.close()

    return {
        "session_id": session_id,
        "job": job,
        "result": result,
    }


# Recruiter screening

@app.post("/api/screen")
async def screen_resumes(
    job_text: str = Form(...),
    job_title: str = Form("Untitled role"),
    company: str = Form(""),
    weights_json: str = Form("{}"),
    files: list[UploadFile] = File(...),
    guest_id: str = Depends(get_guest_identity),
):
    if not job_text.strip():
        raise HTTPException(
            422,
            "A job description is required.",
        )

    try:
        weights = json.loads(weights_json)

    except json.JSONDecodeError:
        raise HTTPException(
            400,
            "Weights must be valid JSON.",
        )

    if not isinstance(weights, dict):
        raise HTTPException(
            400,
            "Weights must be a JSON object.",
        )

    try:
        if weights and abs(
            sum(float(value) for value in weights.values()) - 100
        ) > 0.01:
            raise HTTPException(
                422,
                "Screening weights must total 100.",
            )

    except (TypeError, ValueError):
        raise HTTPException(
            422,
            "Screening weights must contain valid numbers.",
        )

    job = analyze_job(job_text)

    results = []
    seen_digests = set()
    duplicate_count = 0

    for upload in files:
        path = None

        try:
            path, digest = save_upload(upload)

            if digest in seen_digests:
                duplicate_count += 1
                continue

            seen_digests.add(digest)

            text = parse_document(path)

            if not text.strip():
                continue

            result = evaluate_resume(
                text,
                job_text,
                job,
                weights or None,
            )

            result["candidate"]["name"] = (
                upload.filename or result["candidate"]["name"]
            )

            results.append(result)

        finally:
            if path:
                path.unlink(missing_ok=True)

            upload.file.close()

    results.sort(
        key=lambda item: item["overall_score"],
        reverse=True,
    )

    for index, result in enumerate(results, start=1):
        result["rank"] = index

    session_id = str(uuid.uuid4())

    payload = {
        "job": job,
        "candidates": results,
        "duplicate_count": duplicate_count,
    }

    db = read_db()

    try:
        record = SessionRecord(
            id=session_id,
            workflow_type="recruiter",
            job_title=job_title,
            company=company,
            resume_count=len(results),
            summary=f"{len(results)} candidates screened",
            result_json=json.dumps(payload),
        )

        add_guest_ownership(record, guest_id)

        db.add(record)
        db.commit()

    finally:
        db.close()

    return {
        "session_id": session_id,
        **payload,
    }


# Private history endpoints

@app.get("/api/history")
def history(
    guest_id: str = Depends(get_guest_identity),
):
    db = read_db()

    try:
        records = (
            db.query(SessionRecord)
            .filter(
                SessionRecord.owner_type == "guest",
                SessionRecord.owner_id == guest_id,
            )
            .order_by(SessionRecord.created_at.desc())
            .all()
        )

        return [
            {
                "id": record.id,
                "workflow_type": record.workflow_type,
                "job_title": record.job_title,
                "company": record.company,
                "resume_count": record.resume_count,
                "status": record.status,
                "summary": record.summary,
                "created_at": record.created_at.isoformat(),
            }
            for record in records
        ]

    finally:
        db.close()


@app.get("/api/history/{session_id}")
def get_history(
    session_id: str,
    guest_id: str = Depends(get_guest_identity),
):
    db = read_db()

    try:
        record = (
            owned_session_query(db, session_id, guest_id)
            .first()
        )

        if not record:
            raise HTTPException(
                404,
                "Session not found.",
            )

        output = json.loads(record.result_json)

        return {
            "session_id": session_id,
            "workflow_type": record.workflow_type,
            "job_title": record.job_title,
            "company": record.company,
            **output,
        }

    finally:
        db.close()


@app.delete("/api/history/{session_id}")
def delete_history(
    session_id: str,
    guest_id: str = Depends(get_guest_identity),
):
    db = read_db()

    try:
        record = (
            owned_session_query(db, session_id, guest_id)
            .first()
        )

        if not record:
            raise HTTPException(
                404,
                "Session not found.",
            )

        db.delete(record)
        db.commit()

        return {"deleted": True}

    finally:
        db.close()


# Protected report generation endpoints

@app.post("/api/report/pdf")
def pdf_report(
    payload: dict,
    guest_id: str = Depends(get_guest_identity),
):
    session_id = payload.get("session_id")

    workflow_type, stored_data, metadata = get_owned_report_record(
        session_id,
        guest_id,
    )

    output = REPORT_DIR / f"rizzume-{uuid.uuid4().hex}.pdf"

    if workflow_type == "individual":
        report_data = stored_data.get("result") or stored_data

        create_pdf(
            report_data,
            output,
            metadata=metadata,
        )

        filename = "rizzume-individual-report.pdf"

    elif workflow_type == "recruiter":
        candidates = stored_data.get("candidates", [])

        if not isinstance(candidates, list):
            raise HTTPException(
                500,
                "The saved candidate results are invalid.",
            )

        create_recruiter_pdf(
            candidates,
            output,
            metadata=metadata,
        )

        filename = "rizzume-recruiter-report.pdf"

    else:
        raise HTTPException(
            400,
            "Unsupported report type.",
        )

    return FileResponse(
        output,
        media_type="application/pdf",
        filename=filename,
    )


@app.post("/api/report/csv")
def csv_report(
    payload: dict,
    guest_id: str = Depends(get_guest_identity),
):
    session_id = payload.get("session_id")

    workflow_type, stored_data, _ = get_owned_report_record(
        session_id,
        guest_id,
    )

    if workflow_type != "recruiter":
        raise HTTPException(
            400,
            "CSV comparison reports require a recruiter screening session.",
        )

    output = REPORT_DIR / f"rizzume-{uuid.uuid4().hex}.csv"

    create_comparison_csv(
        stored_data.get("candidates", []),
        output,
    )

    return FileResponse(
        output,
        media_type="text/csv",
        filename="rizzume-comparison.csv",
    )


@app.post("/api/report/json")
def json_report(
    payload: dict,
    guest_id: str = Depends(get_guest_identity),
):
    session_id = payload.get("session_id")

    _, stored_data, _ = get_owned_report_record(
        session_id,
        guest_id,
    )

    output = REPORT_DIR / f"rizzume-{uuid.uuid4().hex}.json"

    output.write_text(
        json.dumps(stored_data, indent=2),
        encoding="utf-8",
    )

    return FileResponse(
        output,
        media_type="application/json",
        filename="rizzume-report.json",
    )
