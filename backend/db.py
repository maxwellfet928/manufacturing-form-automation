"""SQLite engine + session helpers for the demo.

Light persistence so the demo can show an audit trail of submissions.
Swapping SQLite for Postgres later is a one-line URL change.
"""
from pathlib import Path

from sqlmodel import SQLModel, Session, create_engine

STORAGE_DIR = Path(__file__).parent / "storage"
PDF_DIR = STORAGE_DIR / "pdfs"
STORAGE_DIR.mkdir(exist_ok=True)
PDF_DIR.mkdir(exist_ok=True)

DB_PATH = STORAGE_DIR / "app.db"
engine = create_engine(
    f"sqlite:///{DB_PATH}",
    connect_args={"check_same_thread": False},
)


def init_db() -> None:
    """Create tables on startup."""
    # Import models so SQLModel registers the tables before create_all.
    import models  # noqa: F401

    SQLModel.metadata.create_all(engine)


def get_session():
    with Session(engine) as session:
        yield session
