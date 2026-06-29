"use client";

import { STEPS } from "@/lib/formConfig";

export default function Stepper({ current }: { current: number }) {
  return (
    <ol className="mb-8 flex flex-wrap items-center gap-2 text-sm">
      {STEPS.map((step, i) => {
        const done = i < current;
        const active = i === current;
        return (
          <li key={step.id} className="flex items-center gap-2">
            <span
              className={[
                "flex h-7 w-7 items-center justify-center rounded-full border text-xs font-semibold",
                active
                  ? "border-sky-600 bg-sky-600 text-white"
                  : done
                    ? "border-emerald-500 bg-emerald-500 text-white"
                    : "border-slate-300 bg-white text-slate-400",
              ].join(" ")}
            >
              {done ? "✓" : i + 1}
            </span>
            <span
              className={
                active ? "font-semibold text-slate-900" : "text-slate-500"
              }
            >
              {step.title}
            </span>
            {i < STEPS.length - 1 && <span className="mx-1 text-slate-300">›</span>}
          </li>
        );
      })}
    </ol>
  );
}
