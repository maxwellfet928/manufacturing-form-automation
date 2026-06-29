"use client";

import { useMemo, useState } from "react";
import Link from "next/link";

import {
  CONDITIONAL_FIELDS,
  DIRECTIVES,
  PRODUCT_TYPES,
  STEPS,
  productType,
} from "@/lib/formConfig";
import { validate, visibleFields } from "@/lib/rulesEngine";
import { createSubmission, previewPdf, submissionPdfUrl, type ApiError } from "@/lib/api";
import type { FormState, ProductRow, ProductTypeKey } from "@/lib/types";

import Stepper from "./Stepper";
import Field from "./Field";
import DynamicField from "./DynamicField";
import ProductTable from "./ProductTable";
import SignaturePad from "./SignaturePad";

// A realistic seed so the demo is instantly fillable in front of a client.
const SEED: FormState = {
  manufacturer_name: "Acme Manufacturing Ltd",
  manufacturer_address: "12 Industrial Way, Sheffield, S1 2AB, United Kingdom",
  authorized_rep: "Acme EU GmbH, Friedrichstr. 10, 10117 Berlin, Germany",
  product_type: "machinery",
  product_name: "Hydraulic Press HP-2000",
  products: [
    { model: "HP-2000", serial_no: "SN-0001", year: "2026", quantity: "3" },
  ],
  directives: ["machinery_dir", "emc"],
  standards: "EN ISO 12100:2010, EN 60204-1:2018",
  values: {
    technical_file_person: "Jane Doe, Compliance Manager",
    has_wireless: true,
    red_standards: "EN 300 328 V2.2.2",
  },
  place_of_issue: "Sheffield",
  signatory_name: "John Smith",
  signatory_title: "Managing Director",
  signature_png: "",
};

function emptyRowFor(typeKey: ProductTypeKey): ProductRow {
  return Object.fromEntries(productType(typeKey).columns.map((c) => [c.key, ""]));
}

export default function FormWizard() {
  const [step, setStep] = useState(0);
  const [state, setState] = useState<FormState>(SEED);
  const [errors, setErrors] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ id: number; reference: string } | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const columns = productType(state.product_type).columns;
  const visibleConditional = useMemo(
    () => visibleFields(CONDITIONAL_FIELDS, state),
    [state]
  );

  function set<K extends keyof FormState>(key: K, value: FormState[K]) {
    setState((s) => ({ ...s, [key]: value }));
  }

  function setValue(name: keyof FormState["values"], value: string | boolean) {
    setState((s) => ({ ...s, values: { ...s.values, [name]: value } }));
  }

  function changeProductType(typeKey: ProductTypeKey) {
    // Columns differ per type, so reset the table to one empty row.
    setState((s) => ({
      ...s,
      product_type: typeKey,
      products: [emptyRowFor(typeKey)],
    }));
  }

  function toggleDirective(value: string) {
    setState((s) => ({
      ...s,
      directives: s.directives.includes(value)
        ? s.directives.filter((d) => d !== value)
        : [...s.directives, value],
    }));
  }

  const isLast = step === STEPS.length - 1;

  function next() {
    setErrors([]);
    setStep((s) => Math.min(s + 1, STEPS.length - 1));
  }
  function back() {
    setErrors([]);
    setStep((s) => Math.max(s - 1, 0));
  }

  async function handlePreview() {
    setErrors([]);
    const errs = validate(state, visibleConditional);
    if (errs.length) {
      setErrors(errs);
      return;
    }
    setBusy(true);
    try {
      const url = await previewPdf(state);
      setPreviewUrl(url);
      window.open(url, "_blank");
    } catch (e) {
      setErrors((e as ApiError).errors ?? ["Preview failed."]);
    } finally {
      setBusy(false);
    }
  }

  async function handleGenerate() {
    setErrors([]);
    const errs = validate(state, visibleConditional);
    if (errs.length) {
      setErrors(errs);
      return;
    }
    setBusy(true);
    try {
      const summary = await createSubmission(state);
      setResult({ id: summary.id, reference: summary.reference });
    } catch (e) {
      setErrors((e as ApiError).errors ?? ["Submission failed."]);
    } finally {
      setBusy(false);
    }
  }

  // ---- success screen ----------------------------------------------------- //
  if (result) {
    return (
      <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-8 text-center">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-emerald-500 text-2xl text-white">
          ✓
        </div>
        <h2 className="text-xl font-semibold text-emerald-900">
          Declaration issued
        </h2>
        <p className="mt-1 text-emerald-800">
          Reference <span className="font-mono font-semibold">{result.reference}</span> has
          been stored.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <a
            href={submissionPdfUrl(result.id)}
            target="_blank"
            rel="noreferrer"
            className="rounded-md bg-sky-600 px-4 py-2 font-medium text-white hover:bg-sky-700"
          >
            Open signed PDF
          </a>
          <Link
            href="/submissions"
            className="rounded-md border border-slate-300 bg-white px-4 py-2 font-medium text-slate-700 hover:bg-slate-50"
          >
            View audit trail
          </Link>
          <button
            onClick={() => {
              setResult(null);
              setStep(0);
              setState({ ...SEED, signature_png: "" });
            }}
            className="rounded-md border border-slate-300 bg-white px-4 py-2 font-medium text-slate-700 hover:bg-slate-50"
          >
            New declaration
          </button>
        </div>
      </div>
    );
  }

  return (
    <div>
      <Stepper current={step} />

      {errors.length > 0 && (
        <div className="mb-6 rounded-md border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <p className="mb-1 font-semibold">Please fix the following:</p>
          <ul className="list-inside list-disc space-y-0.5">
            {errors.map((e, i) => (
              <li key={i}>{e}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        {/* Step 0 — Manufacturer */}
        {step === 0 && (
          <div className="space-y-4">
            <h2 className="text-lg font-semibold text-slate-900">Manufacturer details</h2>
            <Field
              label="Manufacturer / company name"
              required
              value={state.manufacturer_name}
              onChange={(v) => set("manufacturer_name", v)}
            />
            <Field
              label="Registered address"
              required
              textarea
              value={state.manufacturer_address}
              onChange={(v) => set("manufacturer_address", v)}
            />
            <Field
              label="Authorised representative (optional)"
              value={state.authorized_rep}
              onChange={(v) => set("authorized_rep", v)}
              hint="EU-based representative, if applicable."
            />
          </div>
        )}

        {/* Step 1 — Product & items */}
        {step === 1 && (
          <div className="space-y-4">
            <h2 className="text-lg font-semibold text-slate-900">Product &amp; line items</h2>
            <div className="space-y-1">
              <label className="block text-sm font-medium text-slate-700">
                Product type <span className="text-red-500">*</span>
              </label>
              <select
                value={state.product_type}
                onChange={(e) => changeProductType(e.target.value as ProductTypeKey)}
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-sky-500 focus:outline-none"
              >
                {PRODUCT_TYPES.map((p) => (
                  <option key={p.key} value={p.key}>
                    {p.label}
                  </option>
                ))}
              </select>
              <p className="text-xs text-slate-500">
                Changing the type updates the line-item table columns and the legal clauses.
              </p>
            </div>
            <Field
              label="Product name / family"
              required
              value={state.product_name}
              onChange={(v) => set("product_name", v)}
            />
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">
                Line items
              </label>
              <ProductTable
                columns={columns}
                rows={state.products}
                onChange={(rows) => set("products", rows)}
              />
            </div>
          </div>
        )}

        {/* Step 2 — Declarations */}
        {step === 2 && (
          <div className="space-y-5">
            <h2 className="text-lg font-semibold text-slate-900">Declarations</h2>
            <div>
              <p className="mb-2 text-sm font-medium text-slate-700">
                Applicable directives / regulations <span className="text-red-500">*</span>
              </p>
              <div className="grid gap-2 sm:grid-cols-2">
                {DIRECTIVES.map((d) => (
                  <label
                    key={d.value}
                    className="flex items-start gap-2 rounded-md border border-slate-200 p-2 text-sm hover:bg-slate-50"
                  >
                    <input
                      type="checkbox"
                      checked={state.directives.includes(d.value)}
                      onChange={() => toggleDirective(d.value)}
                      className="mt-0.5 h-4 w-4"
                    />
                    <span>{d.label}</span>
                  </label>
                ))}
              </div>
            </div>

            <Field
              label="Harmonised standards applied (optional)"
              textarea
              value={state.standards}
              onChange={(v) => set("standards", v)}
              placeholder="e.g. EN ISO 12100:2010, EN 60204-1:2018"
            />

            <div className="space-y-3">
              <p className="text-sm font-medium text-slate-700">
                Conditional declarations
                <span className="ml-2 text-xs font-normal text-slate-400">
                  (shown based on product type &amp; selections)
                </span>
              </p>
              {visibleConditional.map((f) => (
                <DynamicField
                  key={f.name}
                  field={f}
                  value={state.values[f.name]}
                  onChange={setValue}
                />
              ))}
            </div>
          </div>
        )}

        {/* Step 3 — Sign */}
        {step === 3 && (
          <div className="space-y-4">
            <h2 className="text-lg font-semibold text-slate-900">Signatory &amp; signature</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field
                label="Place of issue"
                required
                value={state.place_of_issue}
                onChange={(v) => set("place_of_issue", v)}
              />
              <Field
                label="Date"
                value={new Date().toLocaleDateString()}
                onChange={() => {}}
                hint="Auto-stamped by the system on generation."
              />
              <Field
                label="Signatory name"
                required
                value={state.signatory_name}
                onChange={(v) => set("signatory_name", v)}
              />
              <Field
                label="Signatory function"
                required
                value={state.signatory_title}
                onChange={(v) => set("signatory_title", v)}
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">
                Electronic signature <span className="text-red-500">*</span>
              </label>
              <SignaturePad
                value={state.signature_png}
                onChange={(d) => set("signature_png", d)}
              />
            </div>
          </div>
        )}

        {/* Step 4 — Review */}
        {step === 4 && (
          <div className="space-y-4">
            <h2 className="text-lg font-semibold text-slate-900">Review &amp; generate</h2>
            <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
              <Row k="Manufacturer" v={state.manufacturer_name} />
              <Row k="Product type" v={productType(state.product_type).label} />
              <Row k="Product" v={state.product_name} />
              <Row k="Line items" v={`${state.products.length}`} />
              <Row
                k="Directives"
                v={`${state.directives.length} selected`}
              />
              <Row k="Signatory" v={`${state.signatory_name} — ${state.signatory_title}`} />
              <Row k="Signature" v={state.signature_png ? "Captured ✓" : "Missing"} />
            </dl>
            <div className="flex flex-wrap gap-3 pt-2">
              <button
                type="button"
                disabled={busy}
                onClick={handlePreview}
                className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
              >
                {busy ? "Working…" : "Preview PDF"}
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={handleGenerate}
                className="rounded-md bg-sky-600 px-4 py-2 text-sm font-medium text-white hover:bg-sky-700 disabled:opacity-50"
              >
                {busy ? "Generating…" : "Generate & store declaration"}
              </button>
            </div>
            {previewUrl && (
              <p className="text-xs text-slate-500">
                Preview opened in a new tab. The generated document is not stored until you
                click “Generate &amp; store”.
              </p>
            )}
          </div>
        )}
      </div>

      {/* nav */}
      <div className="mt-6 flex justify-between">
        <button
          type="button"
          onClick={back}
          disabled={step === 0}
          className="rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
        >
          ← Back
        </button>
        {!isLast && (
          <button
            type="button"
            onClick={next}
            className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
          >
            Next →
          </button>
        )}
      </div>
    </div>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex justify-between border-b border-slate-100 py-1">
      <dt className="text-slate-500">{k}</dt>
      <dd className="font-medium text-slate-800">{v}</dd>
    </div>
  );
}
