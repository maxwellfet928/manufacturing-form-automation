// Thin client for the FastAPI backend.

import type { FormState, SubmissionSummary } from "./types";

export const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE ?? "http://localhost:8000";

export interface ApiError {
  errors: string[];
}

async function parseError(res: Response): Promise<string[]> {
  try {
    const body = await res.json();
    // FastAPI HTTPException(detail={"errors":[...]}) or validation error shape.
    if (body?.detail?.errors) return body.detail.errors as string[];
    if (Array.isArray(body?.detail))
      return body.detail.map((d: { msg?: string }) => d.msg ?? JSON.stringify(d));
    return [body?.detail ?? `Request failed (${res.status})`];
  } catch {
    return [`Request failed (${res.status})`];
  }
}

export async function createSubmission(state: FormState): Promise<SubmissionSummary> {
  const res = await fetch(`${API_BASE}/api/submissions`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(state),
  });
  if (!res.ok) throw { errors: await parseError(res) } as ApiError;
  return res.json();
}

export async function listSubmissions(): Promise<SubmissionSummary[]> {
  const res = await fetch(`${API_BASE}/api/submissions`, { cache: "no-store" });
  if (!res.ok) throw { errors: await parseError(res) } as ApiError;
  return res.json();
}

export function submissionPdfUrl(id: number): string {
  return `${API_BASE}/api/submissions/${id}/pdf`;
}

// Generate a draft PDF from the current (unsaved) form state. Returns a blob URL.
export async function previewPdf(state: FormState): Promise<string> {
  const res = await fetch(`${API_BASE}/api/preview-pdf`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(state),
  });
  if (!res.ok) throw { errors: await parseError(res) } as ApiError;
  const blob = await res.blob();
  return URL.createObjectURL(blob);
}
