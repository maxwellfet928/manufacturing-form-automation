// The single source of truth that drives the dynamic form: product types,
// their variable table columns, the directives catalog, and the conditional
// declaration fields. Keys here MUST match the backend (backend/rules.py and
// backend/pdf/renderer.py) so validation and PDF rendering line up.

import type { ProductTypeKey } from "./types";

export interface ColumnDef {
  key: string;
  label: string;
  placeholder?: string;
}

export interface ProductTypeDef {
  key: ProductTypeKey;
  label: string;
  columns: ColumnDef[];
}

export const PRODUCT_TYPES: ProductTypeDef[] = [
  {
    key: "electrical",
    label: "Electrical Equipment",
    columns: [
      { key: "model", label: "Model / Type", placeholder: "PSU-450" },
      { key: "rated_voltage", label: "Rated Voltage", placeholder: "230 V" },
      { key: "rated_power", label: "Rated Power", placeholder: "450 W" },
      { key: "quantity", label: "Qty", placeholder: "1" },
    ],
  },
  {
    key: "machinery",
    label: "Machinery",
    columns: [
      { key: "model", label: "Model / Type", placeholder: "HP-2000" },
      { key: "serial_no", label: "Serial No.", placeholder: "SN-0001" },
      { key: "year", label: "Year of Construction", placeholder: "2026" },
      { key: "quantity", label: "Qty", placeholder: "1" },
    ],
  },
  {
    key: "medical_device",
    label: "Medical Device",
    columns: [
      { key: "model", label: "Model / Type", placeholder: "MD-310" },
      { key: "udi_di", label: "UDI-DI", placeholder: "0461234567890" },
      { key: "risk_class", label: "Risk Class", placeholder: "IIa" },
      { key: "quantity", label: "Qty", placeholder: "1" },
    ],
  },
];

export function productType(key: ProductTypeKey): ProductTypeDef {
  return PRODUCT_TYPES.find((p) => p.key === key) ?? PRODUCT_TYPES[0];
}

export interface DirectiveDef {
  value: string;
  label: string;
}

export const DIRECTIVES: DirectiveDef[] = [
  { value: "lvd", label: "Low Voltage Directive 2014/35/EU" },
  { value: "emc", label: "Electromagnetic Compatibility Directive 2014/30/EU" },
  { value: "rohs", label: "RoHS Directive 2011/65/EU" },
  { value: "red", label: "Radio Equipment Directive 2014/53/EU" },
  { value: "machinery_dir", label: "Machinery Directive 2006/42/EC" },
  { value: "mdr", label: "Medical Device Regulation (EU) 2017/745" },
  { value: "ped", label: "Pressure Equipment Directive 2014/68/EU" },
];

// ---- Conditional declaration fields (rendered by DynamicField) ----------- //
export type FieldType = "text" | "checkbox";

export interface Condition {
  field: string; // "product_type" or a key under values.*
  op: "eq" | "truthy";
  value?: string;
}

export interface ConditionalFieldDef {
  // `name` keys into FormState.values
  name: "notified_body" | "technical_file_person" | "has_wireless" | "red_standards";
  label: string;
  type: FieldType;
  required?: boolean;
  helpText?: string;
  placeholder?: string;
  visibleWhen?: Condition;
}

export const CONDITIONAL_FIELDS: ConditionalFieldDef[] = [
  {
    name: "notified_body",
    label: "Notified Body identification number",
    type: "text",
    required: true,
    placeholder: "e.g. 0123",
    helpText: "Required for medical devices under EU 2017/745.",
    visibleWhen: { field: "product_type", op: "eq", value: "medical_device" },
  },
  {
    name: "technical_file_person",
    label: "Person authorised to compile the technical file",
    type: "text",
    required: true,
    placeholder: "Full name, role",
    helpText: "Required for machinery under Directive 2006/42/EC (Annex VII).",
    visibleWhen: { field: "product_type", op: "eq", value: "machinery" },
  },
  {
    name: "has_wireless",
    label: "Product incorporates a wireless / radio module",
    type: "checkbox",
    helpText: "Toggles an additional Radio Equipment Directive declaration.",
  },
  {
    name: "red_standards",
    label: "Applied RED standards",
    type: "text",
    required: true,
    placeholder: "e.g. EN 300 328 V2.2.2",
    visibleWhen: { field: "has_wireless", op: "truthy" },
  },
];

export const STEPS = [
  { id: "manufacturer", title: "Manufacturer" },
  { id: "product", title: "Product & Items" },
  { id: "declarations", title: "Declarations" },
  { id: "sign", title: "Sign" },
  { id: "review", title: "Review & Generate" },
] as const;
