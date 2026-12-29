
import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.database.database import GuestSession, SessionLocal, SessionRecord
from app.services.guest_auth import hash_token

client = TestClient(app)


@pytest.fixture
def guest_headers():
    response = client.post("/api/guest/session")
    assert response.status_code == 200

    token = response.json()["token"]
    token_hash = hash_token(token)

    yield {"Authorization": f"Bearer {token}"}

    # Clean up records created by this test guest.
    db = SessionLocal()
    try:
        db.query(SessionRecord).filter(
            SessionRecord.owner_type == "guest",
            SessionRecord.owner_id == token_hash,
        ).delete(synchronize_session=False)

        db.query(GuestSession).filter(
            GuestSession.token_hash == token_hash
        ).delete(synchronize_session=False)

        db.commit()
    finally:
        db.close()


def test_health():
    response = client.get("/api/health")
    assert response.status_code == 200
    assert response.json()["status"] == "ok"


def test_guest_session_creation():
    first = client.post("/api/guest/session")
    second = client.post("/api/guest/session")

    assert first.status_code == 200
    assert second.status_code == 200

    first_token = first.json()["token"]
    second_token = second.json()["token"]

    assert first_token
    assert first.json()["token_type"] == "bearer"
    assert first_token != second_token

    db = SessionLocal()
    try:
        stored = db.query(GuestSession).filter(
            GuestSession.token_hash == hash_token(first_token)
        ).first()

        assert stored is not None
        assert stored.token_hash != first_token
    finally:
        db.query(GuestSession).filter(
            GuestSession.token_hash.in_([
                hash_token(first_token),
                hash_token(second_token),
            ])
        ).delete(synchronize_session=False)
        db.commit()
        db.close()


def test_individual_analysis_requires_authentication():
    response = client.post("/api/analyze/individual", json={
        "resume_text": "Jordan Lee. Python developer with SQL experience.",
        "job_text": "Python developer required. Python and SQL.",
    })

    assert response.status_code == 401


def test_individual_analysis_api(guest_headers):
    response = client.post(
        "/api/analyze/individual",
        headers=guest_headers,
        json={
            "resume_text": "Jordan Lee. Python developer with SQL and Docker experience. Bachelor degree.",
            "job_text": "Python developer required. Python, SQL, Docker, FastAPI.",
            "job_title": "Python Developer",
            "company": "Example Co",
        },
    )

    assert response.status_code == 200

    body = response.json()
    assert "session_id" in body
    assert "overall_score" in body["result"]


def test_individual_analysis_api_returns_concise_requirement_evidence(
    guest_headers,
):
    resume = """Jordan Lee

Projects
Built an NLP-powered question-answering assistant that converts study notes into searchable semantic representations.

Experience
Managed a customer support team and improved response workflows.
"""

    response = client.post(
        "/api/analyze/individual",
        headers=guest_headers,
        json={
            "resume_text": resume,
            "job_text": "Required: Python, NLP, FastAPI.",
            "job_title": "Applied AI Developer",
        },
    )

    assert response.status_code == 200

    result = response.json()["result"]
    evidence = {
        item["requirement"]: item
        for item in result["evidence"]
    }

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


def test_history_requires_authentication():
    response = client.get("/api/history")
    assert response.status_code == 401


def test_history_and_delete(guest_headers):
    created = client.post(
        "/api/analyze/individual",
        headers=guest_headers,
        json={
            "resume_text": "Test candidate. Python and SQL.",
            "job_text": "Python and SQL role.",
            "job_title": "Test Role",
        },
    )

    assert created.status_code == 200
    session_id = created.json()["session_id"]

    listing = client.get(
        "/api/history",
        headers=guest_headers,
    )

    assert listing.status_code == 200
    assert any(
        item["id"] == session_id
        for item in listing.json()
    )

    detail = client.get(
        f"/api/history/{session_id}",
        headers=guest_headers,
    )

    assert detail.status_code == 200

    deleted = client.delete(
        f"/api/history/{session_id}",
        headers=guest_headers,
    )

    assert deleted.status_code == 200
    assert deleted.json()["deleted"] is True


def test_guest_cannot_access_another_guests_history(
    guest_headers,
):
    second_response = client.post("/api/guest/session")
    assert second_response.status_code == 200

    second_token = second_response.json()["token"]
    second_hash = hash_token(second_token)
    second_headers = {
        "Authorization": f"Bearer {second_token}"
    }

    try:
        created = client.post(
            "/api/analyze/individual",
            headers=guest_headers,
            json={
                "resume_text": "Test candidate. Python and SQL.",
                "job_text": "Python and SQL role.",
                "job_title": "Private Test Role",
            },
        )

        assert created.status_code == 200
        session_id = created.json()["session_id"]

        # Guest B must not see Guest A's session.
        listing = client.get(
            "/api/history",
            headers=second_headers,
        )

        assert listing.status_code == 200
        assert all(
            item["id"] != session_id
            for item in listing.json()
        )

        # Guest B must not open Guest A's session.
        detail = client.get(
            f"/api/history/{session_id}",
            headers=second_headers,
        )

        assert detail.status_code == 404

        # Guest B must not delete Guest A's session.
        deleted = client.delete(
            f"/api/history/{session_id}",
            headers=second_headers,
        )

        assert deleted.status_code == 404

        # Guest A must still have access.
        owner_detail = client.get(
            f"/api/history/{session_id}",
            headers=guest_headers,
        )

        assert owner_detail.status_code == 200

    finally:
        db = SessionLocal()
        try:
            db.query(GuestSession).filter(
                GuestSession.token_hash == second_hash
            ).delete(synchronize_session=False)
            db.commit()
        finally:
            db.close()
