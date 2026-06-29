// Shared types for the declaration form. The payload shape mirrors the
// backend SubmissionCreate model (backend/models.py).

export type ProductTypeKey = "electrical" | "machinery" | "medical_device";

export interface ProductRow {
  [columnKey: string]: string;
}

export interface FormValues {
  // extra / conditional fields, keyed by field name
  notified_body?: string;
  technical_file_person?: string;
  has_wireless?: boolean;
  red_standards?: string;
}

export interface FormState {
  manufacturer_name: string;
  manufacturer_address: string;
  authorized_rep: string;

  product_type: ProductTypeKey;
  product_name: string;
  products: ProductRow[];

  directives: string[];
  standards: string;
  values: FormValues;

  place_of_issue: string;
  signatory_name: string;
  signatory_title: string;
  signature_png: string; // data URL
}

export interface SubmissionSummary {
  id: number;
  reference: string;
  manufacturer_name: string;
  product_type: string;
  product_name: string;
  signatory_name: string;
  created_at: string;
}
