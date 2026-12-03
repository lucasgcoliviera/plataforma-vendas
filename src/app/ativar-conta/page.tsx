import { redirect } from "next/navigation";
import { ProducerForm } from "../cadastro/produtor/producer-form";
import { requireUser } from "@/lib/auth";

export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const user = await requireUser();
  if (user.producer) redirect("/painel");
  const { next } = await searchParams;
  return (
    <div className="mx-auto max-w-2xl rounded-xl border bg-white p-6">
      <h1 className="mb-1 text-2xl font-bold">Ative sua conta de recebimento</h1>
      <p className="mb-6 text-gray-600">
        Para vender ou ganhar comissões como afiliado, criamos uma conta Asaas no seu nome. As comissões caem direto nela.
      </p>
      <ProducerForm mode="activate" next={next} />
    </div>
  );
}
