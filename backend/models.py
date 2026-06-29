"""Request models (Pydantic) and the persisted Submission table (SQLModel).

The form is config-driven, so the payload mixes a few strongly-typed core
fields (needed by the legal template and for listing) with flexible bags
(`products`, `values`) that vary by product type and conditional logic.
"""
from datetime import datetime, timezone
from typing import Any, Optional

from pydantic import BaseModel, Field, field_validator
from sqlalchemy import Column, JSON
from sqlmodel import Field as SQLField
from sqlmodel import SQLModel


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


# --------------------------------------------------------------------------- #
# Incoming payload                                                            #
# --------------------------------------------------------------------------- #
class SubmissionCreate(BaseModel):
    # Manufacturer block
    manufacturer_name: str = Field(min_length=1)
    manufacturer_address: str = Field(min_length=1)
    authorized_rep: Optional[str] = None

    # Product block
    product_type: str = Field(min_length=1)
    product_name: str = Field(min_length=1)
    # Repeating line items; columns vary by product_type (validated by rules.py).
    products: list[dict[str, Any]] = Field(default_factory=list)

    # Declarations block
    directives: list[str] = Field(default_factory=list)
    standards: Optional[str] = None
    # Conditional / extra fields keyed by field name (e.g. notified_body).
    values: dict[str, Any] = Field(default_factory=dict)

    # Signature block
    place_of_issue: str = Field(min_length=1)
    signatory_name: str = Field(min_length=1)
    signatory_title: str = Field(min_length=1)
    signature_png: str = Field(min_length=1, description="data:image/png;base64,...")

    @field_validator("signature_png")
    @classmethod
    def _must_be_png_data_url(cls, v: str) -> str:
        if not v.startswith("data:image/"):
            raise ValueError("signature_png must be a data: image URL")
        return v


# --------------------------------------------------------------------------- #
# Persisted record                                                            #
# --------------------------------------------------------------------------- #
class Submission(SQLModel, table=True):
    id: Optional[int] = SQLField(default=None, primary_key=True)
    reference: str = SQLField(index=True)  # human-friendly doc ref, e.g. DOC-2026-0007
    manufacturer_name: str
    product_type: str
    product_name: str
    signatory_name: str
    payload: dict = SQLField(sa_column=Column(JSON))  # full SubmissionCreate dump
    created_at: datetime = SQLField(default_factory=utcnow)
    pdf_path: Optional[str] = None


# --------------------------------------------------------------------------- #
# Outgoing summary (for the audit-trail list)                                 #
# --------------------------------------------------------------------------- #
class SubmissionSummary(BaseModel):
    id: int
    reference: str
    manufacturer_name: str
    product_type: str
    product_name: str
    signatory_name: str
    created_at: datetime
