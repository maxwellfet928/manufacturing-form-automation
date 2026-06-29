import FormWizard from "@/components/FormWizard";

export default function Home() {
  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-slate-900">
          Manufacturing Declaration of Conformity
        </h1>
        <p className="mt-1 text-slate-600">
          Fill in the dynamic form below. Sections, the line-item table and legal clauses
          adapt to the product type and your selections, then a compliance-ready PDF is
          generated and stored.
        </p>
      </div>
      <FormWizard />
    </div>
  );
}
