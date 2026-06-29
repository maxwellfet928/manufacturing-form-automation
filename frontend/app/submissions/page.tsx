"use client";

import { useEffect, useState } from "react";
import {
  listSubmissions,
  submissionPdfUrl,
  type ApiError,
} from "@/lib/api";
import type { SubmissionSummary } from "@/lib/types";

const TYPE_LABELS: Record<string, string> = {
  electrical: "Electrical Equipment",
  machinery: "Machinery",
  medical_device: "Medical Device",
};

export default function SubmissionsPage() {
  const [rows, setRows] = useState<SubmissionSummary[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    listSubmissions()
      .then(setRows)
      .catch((e: ApiError) =>
        setError(e.errors?.[0] ?? "Could not load submissions. Is the backend running?")
      );
  }, []);

  return (
    <div>
      <h1 className="mb-1 text-2xl font-bold text-slate-900">Audit trail</h1>
      <p className="mb-6 text-slate-600">
        Every generated declaration is stored with a reference, timestamp and a cached PDF.
      </p>

      {error && (
        <div className="rounded-md border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {!error && rows === null && <p className="text-slate-500">Loading…</p>}

      {rows && rows.length === 0 && (
        <div className="rounded-lg border border-dashed border-slate-300 p-10 text-center text-slate-400">
          No declarations yet. Create one from the form.
        </div>
      )}

      {rows && rows.length > 0 && (
        <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-left text-slate-600">
              <tr>
                <th className="px-4 py-2 font-medium">Reference</th>
                <th className="px-4 py-2 font-medium">Manufacturer</th>
                <th className="px-4 py-2 font-medium">Type</th>
                <th className="px-4 py-2 font-medium">Product</th>
                <th className="px-4 py-2 font-medium">Signed by</th>
                <th className="px-4 py-2 font-medium">Created</th>
                <th className="px-4 py-2" />
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className="border-t border-slate-100">
                  <td className="px-4 py-2 font-mono text-xs">{r.reference}</td>
                  <td className="px-4 py-2">{r.manufacturer_name}</td>
                  <td className="px-4 py-2">{TYPE_LABELS[r.product_type] ?? r.product_type}</td>
                  <td className="px-4 py-2">{r.product_name}</td>
                  <td className="px-4 py-2">{r.signatory_name}</td>
                  <td className="px-4 py-2 text-slate-500">
                    {new Date(r.created_at).toLocaleString()}
                  </td>
                  <td className="px-4 py-2 text-right">
                    <a
                      href={submissionPdfUrl(r.id)}
                      target="_blank"
                      rel="noreferrer"
                      className="rounded border border-sky-300 bg-sky-50 px-2 py-1 text-xs font-medium text-sky-700 hover:bg-sky-100"
                    >
                      PDF
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
