
from datetime import datetime
from pathlib import Path

from sqlalchemy import (
    DateTime,
    Index,
    Integer,
    String,
    Text,
    create_engine,
    inspect,
    text,
)
from sqlalchemy.engine import make_url
from sqlalchemy.orm import (
    DeclarativeBase,
    Mapped,
    mapped_column,
    sessionmaker,
)

from app.core.config import DATABASE_URL


class Base(DeclarativeBase):
    pass


class SessionRecord(Base):
    __tablename__ = "sessions"

    id: Mapped[str] = mapped_column(String, primary_key=True)
    workflow_type: Mapped[str] = mapped_column(String, nullable=False)
    job_title: Mapped[str] = mapped_column(String, default="Untitled role")
    company: Mapped[str] = mapped_column(String, default="")
    resume_count: Mapped[int] = mapped_column(Integer, default=0)
    status: Mapped[str] = mapped_column(String, default="completed")
    summary: Mapped[str] = mapped_column(Text, default="")
    result_json: Mapped[str] = mapped_column(Text, default="{}")
    created_at: Mapped[datetime] = mapped_column(
        DateTime, default=datetime.utcnow
    )

    # Nullable so existing records remain unassigned.
    owner_type: Mapped[str | None] = mapped_column(String, nullable=True)
    owner_id: Mapped[str | None] = mapped_column(String, nullable=True)


class GuestSession(Base):
    __tablename__ = "guest_sessions"

    # Store only the SHA-256 hash, never the raw guest token.
    token_hash: Mapped[str] = mapped_column(String(64), primary_key=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime, default=datetime.utcnow
    )


database_url = make_url(DATABASE_URL)

connect_args = {}
if database_url.get_backend_name() == "sqlite":
    connect_args["check_same_thread"] = False

    if database_url.database and database_url.database != ":memory:":
        Path(database_url.database).expanduser().parent.mkdir(
            parents=True, exist_ok=True
        )

engine = create_engine(DATABASE_URL, connect_args=connect_args)

SessionLocal = sessionmaker(
    bind=engine,
    autoflush=False,
    autocommit=False,
)

# Create new tables without dropping existing ones.
Base.metadata.create_all(engine)

# Safely add missing columns to an existing sessions table.
existing_columns = {
    column["name"] for column in inspect(engine).get_columns("sessions")
}

with engine.begin() as connection:
    if "owner_type" not in existing_columns:
        connection.execute(
            text("ALTER TABLE sessions ADD COLUMN owner_type VARCHAR")
        )

    if "owner_id" not in existing_columns:
        connection.execute(
            text("ALTER TABLE sessions ADD COLUMN owner_id VARCHAR")
        )

Index(
    "ix_sessions_owner_created",
    SessionRecord.owner_type,
    SessionRecord.owner_id,
    SessionRecord.created_at,
).create(engine, checkfirst=True)
