import { ProducerForm } from "./producer-form";

export default function Page() {
  return (
    <div className="mx-auto max-w-2xl rounded-xl border bg-white p-6">
      <h1 className="mb-1 text-2xl font-bold">Comece a vender</h1>
      <p className="mb-6 text-gray-600">Cadastre-se como produtor para vender cursos, e-books e produtos físicos.</p>
      <ProducerForm />
    </div>
  );
}
