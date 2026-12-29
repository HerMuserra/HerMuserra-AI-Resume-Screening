
import hashlib
import secrets

from fastapi import Header, HTTPException
from sqlalchemy.orm import Session

from app.database.database import GuestSession, SessionLocal


def hash_token(token: str) -> str:
    return hashlib.sha256(token.encode("utf-8")).hexdigest()


def create_guest_session() -> str:
    token = secrets.token_urlsafe(32)

    db: Session = SessionLocal()
    try:
        db.add(GuestSession(token_hash=hash_token(token)))
        db.commit()
    finally:
        db.close()

    return token


def get_guest_identity(
    authorization: str | None = Header(default=None),
) -> str:
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(
            status_code=401,
            detail="Guest authentication required.",
        )

    token = authorization.removeprefix("Bearer ").strip()

    if not token:
        raise HTTPException(
            status_code=401,
            detail="Invalid guest token.",
        )

    db: Session = SessionLocal()
    try:
        guest = db.query(GuestSession).filter(
            GuestSession.token_hash == hash_token(token)
        ).first()

        if not guest:
            raise HTTPException(
                status_code=401,
                detail="Invalid or expired guest session.",
            )

        return guest.token_hash
    finally:
        db.close()
