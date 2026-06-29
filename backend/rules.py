"""Server-side conditional/required rules.

This mirrors the frontend rules engine (lib/rulesEngine.ts) so the backend is
the source of truth: even if the UI is bypassed, conditional requirements are
enforced here before a PDF is issued. It also derives the boolean flags the
Jinja template uses to switch legal clauses on/off.
"""
from typing import Any

# Columns that make up the repeating product table, per product type.
# Keys must match the column `key`s used in the frontend formConfig.ts.
PRODUCT_COLUMNS: dict[str, list[dict[str, str]]] = {
    "electrical": [
        {"key": "model", "label": "Model / Type"},
        {"key": "rated_voltage", "label": "Rated Voltage"},
        {"key": "rated_power", "label": "Rated Power"},
        {"key": "quantity", "label": "Qty"},
    ],
    "machinery": [
        {"key": "model", "label": "Model / Type"},
        {"key": "serial_no", "label": "Serial No."},
        {"key": "year", "label": "Year of Construction"},
        {"key": "quantity", "label": "Qty"},
    ],
    "medical_device": [
        {"key": "model", "label": "Model / Type"},
        {"key": "udi_di", "label": "UDI-DI"},
        {"key": "risk_class", "label": "Risk Class"},
        {"key": "quantity", "label": "Qty"},
    ],
}

PRODUCT_TYPE_LABELS = {
    "electrical": "Electrical Equipment",
    "machinery": "Machinery",
    "medical_device": "Medical Device",
}


def columns_for(product_type: str) -> list[dict[str, str]]:
    return PRODUCT_COLUMNS.get(product_type, PRODUCT_COLUMNS["electrical"])


def validate(payload: dict[str, Any]) -> list[str]:
    """Return a list of human-readable validation errors (empty == valid)."""
    errors: list[str] = []
    product_type = payload.get("product_type")
    values = payload.get("values") or {}
    products = payload.get("products") or []

    if product_type not in PRODUCT_COLUMNS:
        errors.append(f"Unknown product type: {product_type!r}")
        return errors

    if not products:
        errors.append("At least one product line item is required.")

    required_keys = {c["key"] for c in columns_for(product_type)}
    for i, row in enumerate(products, start=1):
        missing = [k for k in required_keys if not str(row.get(k, "")).strip()]
        if missing:
            errors.append(f"Product row {i} is missing: {', '.join(sorted(missing))}.")

    if not payload.get("directives"):
        errors.append("Select at least one applicable directive/regulation.")

    # Conditional requirements -------------------------------------------------
    if product_type == "medical_device" and not str(values.get("notified_body", "")).strip():
        errors.append(
            "Medical devices require a Notified Body identification number."
        )
    if product_type == "machinery" and not str(values.get("technical_file_person", "")).strip():
        errors.append(
            "Machinery requires the person authorised to compile the technical file."
        )
    if values.get("has_wireless") and not str(values.get("red_standards", "")).strip():
        errors.append(
            "Products with a wireless module require the applied RED standards."
        )

    return errors


def derive_flags(payload: dict[str, Any]) -> dict[str, bool]:
    """Boolean flags consumed by declaration.html.j2 to toggle legal clauses."""
    product_type = payload.get("product_type")
    values = payload.get("values") or {}
    return {
        "is_medical": product_type == "medical_device",
        "is_machinery": product_type == "machinery",
        "is_electrical": product_type == "electrical",
        "has_wireless": bool(values.get("has_wireless")),
    }
