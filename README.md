# Declaration Studio — Dynamic Manufacturing Declaration (MVP demo)

Converts static Manufacturing Declaration Forms into a **dynamic web form that
generates a compliance-ready PDF**. Built to demonstrate the *Hybrid Web Form →
PDF Generator* architecture for a client pitch.

A single JSON-style config drives the form UI, the conditional logic, validation,
and the PDF template — so new product types or legal clauses are **configuration
changes, not rewrites**.

## What the demo shows

- **Multi-step wizard**: Manufacturer → Product & items → Declarations → Sign → Review.
- **Variable product tables**: the line-item table columns change with the product
  type (Electrical / Machinery / Medical Device).
- **Conditional legal clauses**: e.g. Machinery reveals a *technical-file* field and
  clause; a *wireless module* toggle reveals a Radio Equipment declaration; Medical
  Device requires a Notified Body number.
- **Draw-to-sign** electronic signature embedded into the PDF.
- **Auto-stamped** date / document reference / generation timestamp.
- **Audit trail**: every submission is stored (SQLite) with a cached PDF.

## Sample output

A generated example is included in [`samples/`](samples/):
[`sample-declaration.pdf`](samples/sample-declaration.pdf) (machinery with a wireless
module — note the variable product table and the two conditional legal clauses).

![Sample declaration PDF](samples/sample-declaration.png)

## Architecture

```
Next.js form (config-driven)  →  conditional-logic engine
        →  POST submission (JSON + signature PNG)
              →  FastAPI: Pydantic validation + rules check
                    →  store in SQLite
                    →  Jinja2 legal template + data  →  headless Chromium (Playwright)  →  PDF
              →  PDF returned + persisted
```

| Layer | Tech |
|-------|------|
| Frontend | Next.js 16 (App Router) · React 19 · TypeScript · Tailwind v4 |
| Backend | FastAPI · Pydantic · SQLModel (SQLite) |
| PDF | Jinja2 template → Playwright (Chromium) HTML→PDF — same engine as Puppeteer |

## Prerequisites

- **Node.js** 18+ (built with v24)
- **Python** 3.11+ (built with 3.14; deps install as prebuilt wheels — no compiler needed)

## Run it

### 1. Backend (port 8000)

```bash
cd backend
py -m venv .venv                       # Windows; use python3 on macOS/Linux
.venv\Scripts\python -m pip install -r requirements.txt
.venv\Scripts\python -m playwright install chromium
.venv\Scripts\python -m uvicorn main:app --reload --port 8000
```

API docs at http://localhost:8000/docs

### 2. Frontend (port 3000)

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:3000. The form is pre-seeded with a realistic example so it is
instantly fillable in front of a client. Set `NEXT_PUBLIC_API_BASE` if the backend is
not on `http://localhost:8000`.

## Try the flow

1. Step through the wizard (it is pre-filled). On **Product**, switch the *product type*
   and watch the line-item table columns change.
2. On **Declarations**, toggle *wireless module* and see the RED clause field appear/disappear.
3. On **Sign**, draw a signature.
4. On **Review**, click **Preview PDF** (not stored) or **Generate & store** (persisted).
5. Visit **Audit trail** to see stored declarations and re-open their PDFs.

## Swapping in the real form

The demo uses a generic EU Declaration of Conformity. To use the client's real document:

- **Legal text & layout** → `backend/pdf/templates/declaration.html.j2` (+ `styles.css`).
  Conditional clauses use `{% if flags.* %}`; the product table loops `columns` × `products`.
- **Fields, product types, table columns, directives, conditional rules** →
  `frontend/lib/formConfig.ts`. Keep the keys in sync with `backend/rules.py`
  (`PRODUCT_COLUMNS`) and `backend/pdf/renderer.py` (`DIRECTIVE_LABELS`).
- **Server-side validation / required-when rules** → `backend/rules.py`.

## Project structure

```
backend/
  main.py                 FastAPI routes (submissions + PDF)
  models.py               Pydantic request models + SQLModel table
  rules.py                product columns, conditional requirements, template flags
  db.py                   SQLite engine
  pdf/renderer.py         Jinja2 + Playwright → PDF
  pdf/templates/          declaration.html.j2 + styles.css
frontend/
  app/                    page (wizard) + submissions (audit) + layout
  components/             FormWizard, ProductTable, DynamicField, SignaturePad, …
  lib/formConfig.ts       the config that drives the form
  lib/rulesEngine.ts      conditional logic + client validation
  lib/api.ts              backend client
```

## Notes / production next steps (out of scope for the demo)

- Real eSignature provider (DocuSign / Adobe Sign) instead of draw-to-sign.
- Postgres instead of SQLite; auth + multi-tenant; approval workflow states.
- A visual form-builder so non-developers can edit `formConfig` and the template.
