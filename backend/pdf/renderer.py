"""Render a submission into a compliance-style PDF.

Pipeline: Jinja2 (legal template + data) -> HTML string -> headless Chromium
(Playwright) -> A4 PDF bytes. Chromium gives the same rendering fidelity as
Puppeteer; we use Playwright's *sync* API and call it off the event loop
(asyncio.to_thread) so it is robust against the Windows event-loop policy.
"""
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

from jinja2 import Environment, FileSystemLoader, select_autoescape
from playwright.sync_api import sync_playwright

import rules

TEMPLATES_DIR = Path(__file__).parent / "templates"

_env = Environment(
    loader=FileSystemLoader(str(TEMPLATES_DIR)),
    autoescape=select_autoescape(["html", "xml", "j2"]),
)

# Maps the directive value (from the form) to its full legal title for the PDF.
DIRECTIVE_LABELS: dict[str, str] = {
    "lvd": "Low Voltage Directive 2014/35/EU",
    "emc": "Electromagnetic Compatibility Directive 2014/30/EU",
    "rohs": "RoHS Directive 2011/65/EU",
    "red": "Radio Equipment Directive 2014/53/EU",
    "machinery_dir": "Machinery Directive 2006/42/EC",
    "mdr": "Medical Device Regulation (EU) 2017/745",
    "ped": "Pressure Equipment Directive 2014/68/EU",
}


def build_context(payload: dict[str, Any], reference: str) -> dict[str, Any]:
    product_type = payload.get("product_type", "")
    now_utc = datetime.now(timezone.utc)
    selected = payload.get("directives") or []
    return {
        "p": payload,
        # Exposed separately: `p.values` would collide with dict.values() in Jinja.
        "vals": payload.get("values") or {},
        "reference": reference,
        "flags": rules.derive_flags(payload),
        "columns": rules.columns_for(product_type),
        "product_type_label": rules.PRODUCT_TYPE_LABELS.get(product_type, product_type),
        "directives": [
            DIRECTIVE_LABELS.get(d, d) for d in selected
        ],
        "issue_date": now_utc.strftime("%d %B %Y"),
        "generated_at": now_utc.strftime("%Y-%m-%d %H:%M UTC"),
    }


def render_html(payload: dict[str, Any], reference: str) -> str:
    context = build_context(payload, reference)
    context["css"] = (TEMPLATES_DIR / "styles.css").read_text(encoding="utf-8")
    return _env.get_template("declaration.html.j2").render(**context)


def render_pdf(payload: dict[str, Any], reference: str) -> bytes:
    """Synchronous: render the submission to PDF bytes. Call via to_thread()."""
    html = render_html(payload, reference)
    with sync_playwright() as pw:
        browser = pw.chromium.launch(args=["--no-sandbox"])
        try:
            page = browser.new_page()
            page.set_content(html, wait_until="networkidle")
            pdf_bytes = page.pdf(
                format="A4",
                print_background=True,
                margin={"top": "18mm", "bottom": "20mm", "left": "16mm", "right": "16mm"},
                display_header_footer=True,
                header_template="<span></span>",
                footer_template=(
                    "<div style='font-size:8px;color:#888;width:100%;padding:0 16mm;"
                    "display:flex;justify-content:space-between;'>"
                    f"<span>{reference}</span>"
                    "<span>Page <span class='pageNumber'></span> of "
                    "<span class='totalPages'></span></span></div>"
                ),
            )
        finally:
            browser.close()
    return pdf_bytes
