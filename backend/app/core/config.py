from pathlib import Path

BASE_DIR = Path(__file__).resolve().parents[3]
UPLOAD_DIR = BASE_DIR / "storage" / "uploads"
REPORT_DIR = BASE_DIR / "storage" / "reports"
DATABASE_URL = f"sqlite:///{BASE_DIR / 'rizzume.db'}"
MAX_UPLOAD_BYTES = 10 * 1024 * 1024

UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
REPORT_DIR.mkdir(parents=True, exist_ok=True)
