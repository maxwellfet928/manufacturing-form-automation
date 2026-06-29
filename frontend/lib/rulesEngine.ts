// Conditional-logic engine. Mirrors backend/rules.py so the UI shows/hides the
// same fields and clauses the backend will enforce. Given a condition and the
// current form state, decide whether a field/section is visible.

import type { Condition, ConditionalFieldDef } from "./formConfig";
import type { FormState } from "./types";

function resolve(field: string, state: FormState): unknown {
  if (field === "product_type") return state.product_type;
  return state.values[field as keyof FormState["values"]];
}

export function evalCondition(cond: Condition | undefined, state: FormState): boolean {
  if (!cond) return true;
  const actual = resolve(cond.field, state);
  switch (cond.op) {
    case "eq":
      return actual === cond.value;
    case "truthy":
      return Boolean(actual);
    default:
      return true;
  }
}

export function visibleFields(
  fields: ConditionalFieldDef[],
  state: FormState
): ConditionalFieldDef[] {
  return fields.filter((f) => evalCondition(f.visibleWhen, state));
}

// Lightweight client-side validation that mirrors the backend's required-field
// rules. Returns a list of human-readable errors (empty == ok).
export function validate(state: FormState, visible: ConditionalFieldDef[]): string[] {
  const errors: string[] = [];
  if (!state.manufacturer_name.trim()) errors.push("Manufacturer name is required.");
  if (!state.manufacturer_address.trim()) errors.push("Manufacturer address is required.");
  if (!state.product_name.trim()) errors.push("Product name is required.");

  if (state.products.length === 0) errors.push("Add at least one product line item.");
  state.products.forEach((row, i) => {
    const empty = Object.values(row).some((v) => !String(v ?? "").trim());
    if (empty) errors.push(`Product row ${i + 1} has empty cells.`);
  });

  if (state.directives.length === 0) errors.push("Select at least one directive/regulation.");

  for (const f of visible) {
    if (f.required && !String(state.values[f.name] ?? "").trim()) {
      errors.push(`${f.label} is required.`);
    }
  }

  if (!state.place_of_issue.trim()) errors.push("Place of issue is required.");
  if (!state.signatory_name.trim()) errors.push("Signatory name is required.");
  if (!state.signatory_title.trim()) errors.push("Signatory function is required.");
  if (!state.signature_png) errors.push("A signature is required.");

  return errors;
}
