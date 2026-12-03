import Link from "next/link";
import { BuyerForm } from "./buyer-form";

export default function Page() {
  return (
    <div className="mx-auto max-w-sm rounded-xl border bg-card p-6">
      <h1 className="mb-6 text-2xl font-bold">Criar conta</h1>
      <BuyerForm />
      <p className="mt-4 text-center text-sm text-gray-600">
        Quer vender? <Link href="/cadastro/produtor" className="text-blue-400">Cadastro de produtor</Link>
      </p>
    </div>
  );
}
