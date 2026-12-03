import { ResetRequestForm } from "./form";

export default function Page() {
  return (
    <div className="mx-auto max-w-sm rounded-xl border bg-white p-6">
      <h1 className="mb-2 text-2xl font-bold">Esqueci minha senha</h1>
      <p className="mb-6 text-sm text-gray-600">Comprou sem criar senha? Use esta página também.</p>
      <ResetRequestForm />
    </div>
  );
}
