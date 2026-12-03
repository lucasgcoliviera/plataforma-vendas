import { requireUser } from "@/lib/auth";
import { brl } from "@/lib/format";
import { db } from "@/lib/db";
import { retryProvision, setProducerStatus } from "../actions/admin";

export default async function Page() {
  await requireUser(["ADMIN"]);
  const producers = await db.producerProfile.findMany({ include: { user: true }, orderBy: { createdAt: "desc" } });
  const startMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
  const [all, month, refunds, recent] = await Promise.all([
    db.order.aggregate({ where: { status: "PAID" }, _sum: { amountCents: true, platformFeeCents: true }, _count: true }),
    db.order.aggregate({ where: { status: "PAID", paidAt: { gte: startMonth } }, _sum: { amountCents: true, platformFeeCents: true }, _count: true }),
    db.order.count({ where: { status: { in: ["REFUNDED", "CHARGEBACK"] } } }),
    db.order.findMany({ include: { product: true, buyer: true }, orderBy: { createdAt: "desc" }, take: 15 }),
  ]);
  const stats = [
    ["Vendido no mês", brl(month._sum.amountCents ?? 0), `${month._count} pedidos`],
    ["Receita da plataforma no mês", brl(month._sum.platformFeeCents ?? 0), ""],
    ["Vendido no total", brl(all._sum.amountCents ?? 0), `${all._count} pedidos`],
    ["Reembolsos e contestações", String(refunds), ""],
  ];

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Administração</h1>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map(([label, value, sub]) => (
          <div key={label} className="rounded-xl border bg-white p-4">
            <p className="text-sm text-gray-500">{label}</p>
            <p className="mt-1 text-2xl font-bold">{value}</p>
            {sub && <p className="text-xs text-gray-500">{sub}</p>}
          </div>
        ))}
      </div>
      <h2 className="text-xl font-bold">Últimos pedidos</h2>
      <div className="divide-y rounded-xl border bg-white text-sm">
        {recent.map((o) => (
          <div key={o.id} className="flex justify-between px-4 py-2">
            <span>{o.createdAt.toLocaleString("pt-BR")} · {o.product.title} · {o.buyer.email}</span>
            <span>{brl(o.amountCents)} · {o.status}</span>
          </div>
        ))}
        {recent.length === 0 && <p className="px-4 py-4 text-gray-500">Nenhum pedido.</p>}
      </div>
      <h2 className="text-xl font-bold">Produtores</h2>
      <div className="overflow-x-auto rounded-xl border bg-white">
        <table className="w-full text-left text-sm">
          <thead className="bg-gray-50 text-gray-500">
            <tr>
              <th className="px-4 py-2">Produtor</th>
              <th className="px-4 py-2">Documento</th>
              <th className="px-4 py-2">Status</th>
              <th className="px-4 py-2">Asaas</th>
              <th className="px-4 py-2"></th>
            </tr>
          </thead>
          <tbody>
            {producers.map((p) => (
              <tr key={p.id} className="border-t align-top">
                <td className="px-4 py-3">
                  <p className="font-medium">{p.displayName}</p>
                  <p className="text-gray-500">{p.user.email}</p>
                </td>
                <td className="px-4 py-3">{p.user.cpfCnpj}</td>
                <td className="px-4 py-3">{p.status}</td>
                <td className="px-4 py-3">
                  {p.asaasWalletId ? (
                    <span className="text-emerald-700">Subconta criada</span>
                  ) : (
                    <span className="text-red-600">{p.asaasError ?? "Não criada"}</span>
                  )}
                </td>
                <td className="space-x-2 whitespace-nowrap px-4 py-3">
                  {!p.asaasWalletId && (
                    <form action={retryProvision.bind(null, p.id)} className="inline">
                      <button className="rounded border px-2 py-1">Tentar de novo</button>
                    </form>
                  )}
                  {p.status !== "REJECTED" && (
                    <form action={setProducerStatus.bind(null, p.id, "REJECTED")} className="inline">
                      <button className="rounded border px-2 py-1 text-red-600">Recusar</button>
                    </form>
                  )}
                  {p.status === "REJECTED" && p.asaasWalletId && (
                    <form action={setProducerStatus.bind(null, p.id, "APPROVED")} className="inline">
                      <button className="rounded border px-2 py-1">Aprovar</button>
                    </form>
                  )}
                </td>
              </tr>
            ))}
            {producers.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-6 text-center text-gray-500">Nenhum produtor ainda.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
