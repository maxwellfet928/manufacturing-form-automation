"""FastAPI app: accept submissions, validate + store, generate the PDF.

Routes
  POST /api/submissions            -> validate, persist, return summary + reference
  GET  /api/submissions            -> audit-trail list
  GET  /api/submissions/{id}       -> single record (payload)
  GET  /api/submissions/{id}/pdf   -> (re)generate and stream the PDF
  POST /api/preview-pdf            -> generate a PDF from a payload without storing
"""
import asyncio
from datetime import datetime, timezone

from fastapi import Depends, FastAPI, HTTPException, Response
from fastapi.middleware.cors import CORSMiddleware
from sqlmodel import Session, select

import rules
from db import PDF_DIR, get_session, init_db
from models import Submission, SubmissionCreate, SubmissionSummary
from pdf.renderer import render_pdf

app = FastAPI(title="Manufacturing Declaration — Demo API", version="0.1.0")

# Next.js dev server runs on :3000.
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
def _startup() -> None:
    init_db()


def _make_reference(session: Session) -> str:
    year = datetime.now(timezone.utc).year
    count = len(session.exec(select(Submission.id)).all()) + 1
    return f"DOC-{year}-{count:04d}"


def _validate_or_400(payload: dict) -> None:
    errors = rules.validate(payload)
    if errors:
        raise HTTPException(status_code=422, detail={"errors": errors})


@app.post("/api/submissions", response_model=SubmissionSummary)
def create_submission(
    body: SubmissionCreate, session: Session = Depends(get_session)
) -> Submission:
    payload = body.model_dump()
    _validate_or_400(payload)

    reference = _make_reference(session)
    record = Submission(
        reference=reference,
        manufacturer_name=body.manufacturer_name,
        product_type=body.product_type,
        product_name=body.product_name,
        signatory_name=body.signatory_name,
        payload=payload,
    )
    session.add(record)
    session.commit()
    session.refresh(record)
    return record


@app.get("/api/submissions", response_model=list[SubmissionSummary])
def list_submissions(session: Session = Depends(get_session)) -> list[Submission]:
    return session.exec(select(Submission).order_by(Submission.id.desc())).all()


@app.get("/api/submissions/{submission_id}")
def get_submission(
    submission_id: int, session: Session = Depends(get_session)
) -> dict:
    record = session.get(Submission, submission_id)
    if not record:
        raise HTTPException(status_code=404, detail="Submission not found")
    return {
        "id": record.id,
        "reference": record.reference,
        "created_at": record.created_at,
        "payload": record.payload,
    }


@app.get("/api/submissions/{submission_id}/pdf")
async def get_submission_pdf(
    submission_id: int, session: Session = Depends(get_session)
) -> Response:
    record = session.get(Submission, submission_id)
    if not record:
        raise HTTPException(status_code=404, detail="Submission not found")

    pdf_bytes = await asyncio.to_thread(render_pdf, record.payload, record.reference)

    # Cache the rendered file alongside the record (audit copy).
    out_path = PDF_DIR / f"{record.reference}.pdf"
    out_path.write_bytes(pdf_bytes)
    record.pdf_path = str(out_path)
    session.add(record)
    session.commit()

    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={
            "Content-Disposition": f'inline; filename="{record.reference}.pdf"'
        },
    )


@app.post("/api/preview-pdf")
async def preview_pdf(body: SubmissionCreate) -> Response:
    """Generate a PDF from a payload without persisting (live preview / download)."""
    payload = body.model_dump()
    _validate_or_400(payload)
    reference = "DRAFT-PREVIEW"
    pdf_bytes = await asyncio.to_thread(render_pdf, payload, reference)
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": 'inline; filename="declaration-preview.pdf"'},
    )
