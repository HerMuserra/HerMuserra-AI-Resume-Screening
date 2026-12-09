import os
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parents[3]

_DEFAULT_CORS_ORIGINS = ["http://localhost:5173", "http://127.0.0.1:5173"]
_cors_origins = os.environ.get("CORS_ORIGINS")
CORS_ORIGINS = (
    [origin.strip() for origin in _cors_origins.split(",") if origin.strip()]
    if _cors_origins is not None
    else _DEFAULT_CORS_ORIGINS
)

DATABASE_URL = os.environ.get("DATABASE_URL", f"sqlite:///{BASE_DIR / 'rizzume.db'}")
UPLOAD_DIR = Path(os.environ.get("UPLOAD_DIR", str(BASE_DIR / "storage" / "uploads"))).expanduser()
REPORT_DIR = Path(os.environ.get("REPORT_DIR", str(BASE_DIR / "storage" / "reports"))).expanduser()
MAX_UPLOAD_BYTES = 10 * 1024 * 1024

UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
REPORT_DIR.mkdir(parents=True, exist_ok=True)
