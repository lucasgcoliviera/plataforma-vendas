import { requireUser } from "@/lib/auth";

const statusLabel = {
  PENDING: { text: "Conta de recebimento pendente", cls: "bg-amber-50 text-amber-800" },
  APPROVED: { text: "Conta de recebimento ativa", cls: "bg-emerald-50 text-emerald-800" },
  REJECTED: { text: "Cadastro recusado", cls: "bg-red-50 text-red-800" },
} as const;

export default async function Page() {
  const user = await requireUser(["PRODUCER", "ADMIN"]);
  const p = user.producer;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Olá, {p?.displayName ?? user.name}</h1>
      {p && (
        <div className={`rounded-xl px-4 py-3 ${statusLabel[p.status].cls}`}>
          <p className="font-medium">{statusLabel[p.status].text}</p>
          {p.status === "PENDING" && (
            <p className="text-sm">
              Estamos criando sua conta no Asaas. Você já pode montar seus produtos; as vendas são liberadas quando a
              conta estiver ativa.
            </p>
          )}
        </div>
      )}
      <div className="grid gap-4 sm:grid-cols-3">
        {[
          ["Vendas hoje", "R$ 0,00"],
          ["Vendas no mês", "R$ 0,00"],
          ["Produtos", "0"],
        ].map(([label, value]) => (
          <div key={label} className="rounded-xl border bg-white p-4">
            <p className="text-sm text-gray-500">{label}</p>
            <p className="mt-1 text-2xl font-bold">{value}</p>
          </div>
        ))}
      </div>
      <p className="text-gray-500">Cadastro de produtos chega na próxima etapa.</p>
    </div>
  );
}
