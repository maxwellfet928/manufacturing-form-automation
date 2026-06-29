"use client";

import type { ConditionalFieldDef } from "@/lib/formConfig";
import type { FormValues } from "@/lib/types";

interface Props {
  field: ConditionalFieldDef;
  value: FormValues[keyof FormValues];
  onChange: (name: ConditionalFieldDef["name"], value: string | boolean) => void;
}

// Renders one conditional field (text or checkbox) from config. The set of
// fields shown is decided by the rules engine, not here.
export default function DynamicField({ field, value, onChange }: Props) {
  if (field.type === "checkbox") {
    return (
      <label className="flex items-start gap-3 rounded-md border border-slate-200 bg-white p-3 text-sm">
        <input
          type="checkbox"
          checked={Boolean(value)}
          onChange={(e) => onChange(field.name, e.target.checked)}
          className="mt-0.5 h-4 w-4"
        />
        <span>
          <span className="font-medium text-slate-800">{field.label}</span>
          {field.helpText && (
            <span className="block text-xs text-slate-500">{field.helpText}</span>
          )}
        </span>
      </label>
    );
  }

  return (
    <div className="space-y-1">
      <label className="block text-sm font-medium text-slate-700">
        {field.label}
        {field.required && <span className="text-red-500"> *</span>}
      </label>
      <input
        value={(value as string) ?? ""}
        placeholder={field.placeholder}
        onChange={(e) => onChange(field.name, e.target.value)}
        className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:border-sky-500 focus:outline-none focus:ring-1 focus:ring-sky-500"
      />
      {field.helpText && <p className="text-xs text-slate-500">{field.helpText}</p>}
    </div>
  );
}
