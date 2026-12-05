from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)


def test_health():
    response = client.get("/api/health")
    assert response.status_code == 200
    assert response.json()["status"] == "ok"


def test_individual_analysis_api():
    response = client.post("/api/analyze/individual", json={
        "resume_text": "Jordan Lee. Python developer with SQL and Docker experience. Bachelor degree.",
        "job_text": "Python developer required. Python, SQL, Docker, FastAPI.",
        "job_title": "Python Developer",
        "company": "Example Co",
    })
    assert response.status_code == 200
    body = response.json()
    assert "session_id" in body
    assert "overall_score" in body["result"]


def test_individual_analysis_api_returns_concise_requirement_evidence():
    resume = """Jordan Lee

Projects
Built an NLP-powered question-answering assistant that converts study notes into searchable semantic representations.

Experience
Managed a customer support team and improved response workflows.
"""
    response = client.post("/api/analyze/individual", json={
        "resume_text": resume,
        "job_text": "Required: Python, NLP, FastAPI.",
        "job_title": "Applied AI Developer",
    })

    assert response.status_code == 200
    result = response.json()["result"]
    evidence = {item["requirement"]: item for item in result["evidence"]}
    assert evidence["python"]["resume_evidence"] == []
    assert evidence["python"]["status"] == "Not demonstrated"
    assert evidence["nlp"]["evidence_details"] == [{
        "text": "Built an NLP-powered question-answering assistant that converts study notes into searchable semantic representations.",
        "section": "Projects",
    }]
    assert evidence["fastapi"]["resume_evidence"] == []
    assert all(
        len(excerpt) <= 250
        for item in evidence.values()
        for excerpt in item["resume_evidence"]
    )


def test_history_and_delete():
    created = client.post("/api/analyze/individual", json={
        "resume_text": "Test candidate. Python and SQL.",
        "job_text": "Python and SQL role.",
        "job_title": "Test Role",
    })
    session_id = created.json()["session_id"]
    listing = client.get("/api/history")
    assert listing.status_code == 200
    assert any(item["id"] == session_id for item in listing.json())
    deleted = client.delete(f"/api/history/{session_id}")
    assert deleted.status_code == 200
    assert deleted.json()["deleted"] is True
